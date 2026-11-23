import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isLocale, t2, tr } from "@/lib/i18n";
import { REL } from "@/lib/subsidiary";
import Reveal from "@/components/Reveal";
import ClientMark from "@/components/ClientMark";

export const metadata = { title: "Subsidiaries" };

export default async function Subs({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = tr(locale);
  const ar = locale === "ar";
  const [subs, groups] = await Promise.all([
    db.subsidiary.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sort: "asc" }, { nameEn: "asc" }], include: { images: { orderBy: { sort: "asc" }, take: 1 } } }),
    db.subsidiaryGroup.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sort: "asc" }, { nameEn: "asc" }] }),
  ]);
  // sections in the order set in Admin → Subsidiary groups; companies without a (published) group come last
  const sections = groups.map((g) => ({ g, list: subs.filter((s) => s.groupId === g.id) })).filter((x) => x.list.length > 0);
  const rest = subs.filter((s) => !sections.some((x) => x.g.id === s.groupId));
  const grid = (list: typeof subs) => (
    <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((s, i) => {
      const cover = s.imagePath ?? s.images[0]?.path ?? null;
      return (
        <Reveal as="li" key={s.id} delay={(i % 3) * 90}>
          <Link href={`/${locale}/subsidiaries/${s.slug}`} className="group card-lift block h-full border hairline bg-raised">
            <div className="img-zoom relative aspect-[4/3] overflow-hidden bg-surface">
              {cover ? <Image src={cover} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" quality={72} className="object-cover" />
                : <div className="grid h-full place-items-center"><ClientMark name={t2(s, "name", locale)} src={s.logoPath} size={84} /></div>}
              {cover && s.logoPath && <span className="absolute start-3 top-3 grid h-12 w-12 place-items-center bg-white/90 p-1.5"><ClientMark name="" src={s.logoPath} size={36} /></span>}
            </div>
            <div className="p-6">
              <h3 className="font-display text-2xl">{t2(s, "name", locale)}</h3>
              {s.relationship !== "TO_CONFIRM" && <p className="mt-1 text-xs uppercase tracking-widest text-brand">{REL[s.relationship]?.[ar ? 1 : 0]}</p>}
              <p className="mt-3 line-clamp-3 text-sm text-muted">{t2(s, "desc", locale)}</p>
              <span className="mt-4 inline-block text-sm font-semibold text-brand">{ar ? "التفاصيل" : "View details"} <span className="arrow rtl-flip inline-block">→</span></span>
            </div>
          </Link>
        </Reveal>);
      })}
    </ul>
  );

  return (
    <div className="container-x pt-32 pb-8">
      <Reveal variant="down"><p className="eyebrow">{d.nav.subsidiaries}</p></Reveal>
      <Reveal delay={80}><h1 className="font-display mt-3 text-4xl sm:text-6xl">{d.sections.divisions}</h1></Reveal>
      {sections.map(({ g, list }) => (
        <section key={g.id} className="mt-16">
          <Reveal className="max-w-2xl">
            <h2 className="font-display border-s-2 border-brand ps-4 text-3xl sm:text-4xl">{t2(g, "name", locale)}</h2>
            {t2(g, "desc", locale) && <p className="mt-3 text-muted">{t2(g, "desc", locale)}</p>}
          </Reveal>
          {grid(list)}
        </section>
      ))}
      {rest.length > 0 && (
        <section className={sections.length ? "mt-16" : ""}>
          {sections.length > 0 && <Reveal><h2 className="font-display border-s-2 border-brand ps-4 text-3xl sm:text-4xl">{ar ? "شركات أخرى" : "Other companies"}</h2></Reveal>}
          {grid(rest)}
        </section>
      )}
    </div>
  );
}
