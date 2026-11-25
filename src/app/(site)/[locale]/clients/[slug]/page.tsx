import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { isLocale, t2, tr, type Locale } from "@/lib/i18n";
import Reveal from "@/components/Reveal";
import ClientMark from "@/components/ClientMark";
import ProjectCard from "@/components/ShowcaseCard";

type Ctx = { params: Promise<{ locale: string; slug: string }> };
const load = (slug: string) => db.client.findFirst({ where: { slug, status: "PUBLISHED", showOnSite: true } });

export async function generateMetadata({ params }: Ctx): Promise<Metadata> {
  const { locale, slug } = await params;
  const c = await load(slug);
  return c && isLocale(locale) ? { title: t2(c, "name", locale as Locale) } : {};
}

// Rendered on first visit, then served from the page cache (refreshed on every admin save, see lib/audit.ts).
export function generateStaticParams() { return []; }

export default async function ClientPage({ params }: Ctx) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const c = await load(slug);
  if (!c) notFound();
  const d = tr(locale);
  const ar = locale === "ar";
  const name = t2(c, "name", locale);
  // every published project registered under this client (also projects imported with just the client's name)
  const projects = await db.project.findMany({
    where: { status: "PUBLISHED", OR: [{ clientId: c.id }, { clientId: null, clientNameRaw: c.nameEn }] },
    include: { category: true }, orderBy: [{ featured: "desc" }, { sort: "asc" }, { titleEn: "asc" }],
  });
  return (
    <div className="container-x pt-32 pb-8">
      <Reveal variant="down"><Link href={`/${locale}/clients`} className="text-sm text-brand"><span className="rtl-flip inline-block">←</span> {d.nav.clients}</Link></Reveal>
      <Reveal delay={80} className="mt-8 flex flex-wrap items-center gap-6">
        <ClientMark name={name} src={c.logoPath} size={96} />
        <div>
          <h1 className="font-display text-4xl sm:text-6xl">{name}</h1>
          <p className="mt-2 text-muted">{projects.length} {ar ? "مشروع" : projects.length === 1 ? "project" : "projects"}</p>
        </div>
      </Reveal>
      {t2(c, "desc", locale) && <Reveal delay={140}><p className="mt-8 max-w-3xl whitespace-pre-line text-lg leading-relaxed text-muted">{t2(c, "desc", locale)}</p></Reveal>}
      {c.website && <Reveal delay={180}><a href={c.website} target="_blank" rel="noopener noreferrer" dir="ltr" className="u-link mt-4 inline-block font-semibold text-brand">{c.website.replace(/^https?:\/\//, "")} ↗</a></Reveal>}

      <h2 className="font-display mt-16 text-3xl">{ar ? "المشاريع المنفذة لهذا العميل" : "Projects for this client"}</h2>
      {projects.length === 0
        ? <p className="mt-6 text-muted">{ar ? "لا توجد مشاريع منشورة لهذا العميل بعد." : "No published projects are registered under this client yet."}</p>
        : <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{projects.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 90}><ProjectCard p={p} locale={locale} /></Reveal>)}</div>}
    </div>
  );
}
