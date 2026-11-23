import Link from "next/link";
import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { isLocale, t2, tr } from "@/lib/i18n";
import ProjectCard from "@/components/ProjectCard";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Projects" };
const PAGE = 12;

export default async function Projects({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const d = tr(locale);
  const page = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.ProjectWhereInput = { status: "PUBLISHED" };
  if (sp.q) where.OR = [{ titleEn: { contains: sp.q } }, { titleAr: { contains: sp.q } }, { locationEn: { contains: sp.q } }];
  const country = sp.country === "KW" || sp.country === "SA" ? sp.country : undefined;
  if (country) where.country = country;
  const divisions = await db.division.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }], include: { categories: { orderBy: [{ sort: "asc" }, { nameEn: "asc" }] } } });
  const loose = await db.category.findMany({ where: { divisionId: null }, orderBy: { sort: "asc" } });
  // a category link without a division (old links) still works: it selects that category's division
  const division = divisions.find((x) => x.slug === sp.division) ?? divisions.find((x) => x.categories.some((c) => c.slug === sp.category));
  if (sp.category) where.category = { slug: sp.category };
  else if (division) where.category = { division: { slug: division.slug } };
  if (sp.status === "COMPLETED" || sp.status === "ONGOING") where.projectStatus = sp.status;

  const [items, total] = await Promise.all([
    db.project.findMany({ where, include: { category: true }, orderBy: [{ featured: "desc" }, { sort: "asc" }, { titleEn: "asc" }], skip: (page - 1) * PAGE, take: PAGE }),
    db.project.count({ where }),
  ]);
  const cats = division ? division.categories : divisions.length === 0 ? loose : [];
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...o })) if (v) u.set(k, v);
    const s = u.toString();
    return `/${locale}/projects${s ? `?${s}` : ""}`;
  };

  return (
    <div className="container-x pt-32 pb-8">
      <Reveal variant="down"><p className="eyebrow">{d.nav.projects}</p></Reveal>
      <Reveal delay={80}><h1 className="font-display mt-3 text-4xl sm:text-6xl">{d.nav.projects}{country && <span className="text-brand"> · {country === "KW" ? d.nav.kuwait : d.nav.ksa}</span>}</h1></Reveal>

      <form className="mt-10 flex flex-wrap gap-3" role="search">
        <input name="q" defaultValue={sp.q} placeholder={d.common.search} aria-label={d.common.search} className="input max-w-sm" />
        {sp.category && <input type="hidden" name="category" value={sp.category} />}
        {division && <input type="hidden" name="division" value={division.slug} />}
        {country && <input type="hidden" name="country" value={country} />}
        <select name="status" defaultValue={sp.status ?? ""} className="input w-auto" aria-label="Status">
          <option value="">{d.common.all}</option>
          <option value="COMPLETED">{locale === "ar" ? "منجز" : "Completed"}</option>
          <option value="ONGOING">{locale === "ar" ? "قيد التنفيذ" : "Ongoing"}</option>
        </select>
        <button className="btn">{locale === "ar" ? "بحث" : "Search"}</button>
      </form>

      <nav aria-label="Branch" className="mt-6 flex flex-wrap gap-2 text-sm">
        {([[undefined, d.nav.allProjects], ["KW", d.nav.kuwait], ["SA", d.nav.ksa]] as const).map(([c, label]) => (
          <Link key={label} href={qs({ country: c, page: undefined })} className={`border hairline px-4 py-2 font-semibold transition-colors ${country === c ? "bg-ink text-bg border-ink" : "hover:border-brand hover:text-brand"}`}>{label}</Link>
        ))}
      </nav>

      {divisions.length > 0 && (
        <nav aria-label="Divisions" className="mt-4 flex flex-wrap gap-2 text-sm">
          <Link href={qs({ division: undefined, category: undefined, page: undefined })} className={`border hairline px-4 py-2 font-semibold ${!division ? "bg-brand text-white border-brand" : "hover:border-brand hover:text-brand"}`}>{locale === "ar" ? "كل الأقسام" : "All divisions"}</Link>
          {divisions.map((x) => (
            <Link key={x.id} href={qs({ division: x.slug, category: undefined, page: undefined })} className={`border hairline px-4 py-2 font-semibold ${division?.id === x.id ? "bg-brand text-white border-brand" : "hover:border-brand hover:text-brand"}`}>{t2(x, "name", locale)}</Link>
          ))}
        </nav>
      )}
      {cats.length > 0 && (
        <nav aria-label="Categories" className="mt-3 flex flex-wrap gap-2 text-sm">
          <Link href={qs({ category: undefined, page: undefined })} className={`border hairline px-3 py-1.5 ${!sp.category ? "bg-ink text-bg border-ink" : "hover:border-brand"}`}>{d.common.all}</Link>
          {cats.map((c) => (
            <Link key={c.id} href={qs({ category: c.slug, division: division?.slug, page: undefined })} className={`border hairline px-3 py-1.5 ${sp.category === c.slug ? "bg-ink text-bg border-ink" : "hover:border-brand"}`}>{t2(c, "name", locale)}</Link>
          ))}
        </nav>
      )}

      {items.length === 0 ? <p className="mt-16 text-muted">{d.common.noResults}</p> : (
        <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">{items.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 90}><ProjectCard p={p} locale={locale} /></Reveal>)}</div>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-16 flex flex-wrap gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={qs({ page: String(n) })} aria-current={n === page ? "page" : undefined}
              className={`h-10 w-10 grid place-items-center border hairline ${n === page ? "bg-brand text-white border-brand" : "hover:border-brand"}`}>{n}</Link>
          ))}
        </nav>
      )}
    </div>
  );
}
