import Link from "next/link";
import { LogoImgs } from "@/components/Logo";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { isLocale, t2, tr, type Locale } from "@/lib/i18n";
import ProjectCard from "@/components/ProjectCard";
import Reveal from "@/components/Reveal";
import ImageCarousel from "@/components/ImageCarousel";
import ModelViewerLazy from "@/components/ModelViewerLazy";
import { monthsLabel, monthsOf, rangeLabel } from "@/lib/project-period";

type Ctx = { params: Promise<{ locale: string; slug: string }> };

async function load(slug: string) {
  return db.project.findFirst({ where: { slug, status: "PUBLISHED" }, include: { category: { include: { division: true } }, client: true, images: { orderBy: { sort: "asc" } } } });
}

export async function generateMetadata({ params }: Ctx): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await load(slug);
  if (!p || !isLocale(locale)) return {};
  return { title: t2(p, "seoTitle", locale as Locale) || t2(p, "title", locale as Locale), description: t2(p, "seoDesc", locale as Locale) || t2(p, "summary", locale as Locale) || undefined };
}

// Rendered on first visit, then served from the page cache (refreshed on every admin save, see lib/audit.ts).
export function generateStaticParams() { return []; }

export default async function ProjectPage({ params }: Ctx) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const p = await load(slug);
  if (!p) notFound();
  const d = tr(locale);
  const related = p.categoryId ? await db.project.findMany({ where: { status: "PUBLISHED", categoryId: p.categoryId, id: { not: p.id } }, include: { category: true }, take: 3 }) : [];
  const clientName = p.client ? t2(p.client, "name", locale) : p.clientNameRaw;
  const clientHref = p.client && p.client.status === "PUBLISHED" && p.client.showOnSite ? `/${locale}/clients/${p.client.slug}` : null;

  const facts: [string, string][] = [
    [d.common.location, t2(p, "location", locale)],
    [d.common.client, clientName],
    ...(p.showContractValue ? [[d.common.value, p.contractValue] as [string, string]] : []),
    [locale === "ar" ? "الفترة" : "Timeline", rangeLabel(p, locale)],
    [d.common.period, monthsOf(p) ? monthsLabel(monthsOf(p)!, locale) : ""],
  ].filter(([, v]) => !!v) as [string, string][];

  return (
    <article className="pt-[72px]">
      <div className="relative h-[55vh] min-h-[320px] overflow-hidden bg-surface">
        {p.coverPath
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={p.coverPath} alt={t2(p, "title", locale)} className="hero-zoom h-full w-full object-cover" />
          : <div className="grid h-full place-items-center bg-gradient-to-br from-surface to-line/40"><span className="block h-14 w-14 opacity-25"><LogoImgs /></span></div>}
      </div>
      <div className="container-x py-14">
        {p.category && <Reveal variant="down"><p className="eyebrow">{[p.category.division && t2(p.category.division, "name", locale), t2(p.category, "name", locale)].filter(Boolean).join(" · ")}</p></Reveal>}
        <Reveal delay={80}><h1 className="font-display mt-3 text-4xl sm:text-6xl max-w-4xl">{t2(p, "title", locale)}</h1></Reveal>

        <div className="mt-12 grid gap-12 lg:grid-cols-12">
          <Reveal as="dl" variant="start" className="lg:col-span-4 divide-y hairline border-y hairline">
            {facts.map(([k, v]) => (
              <div key={k} className="py-4"><dt className="text-xs uppercase tracking-widest text-muted">{k}</dt><dd className="mt-1 font-semibold">{k === d.common.client && clientHref ? <Link href={clientHref} className="u-link hover:text-brand">{v}</Link> : v}</dd></div>
            ))}
          </Reveal>
          <Reveal variant="end" delay={120} className="lg:col-span-8 space-y-8">
            {t2(p, "desc", locale) && <section><h2 className="font-display text-2xl">{d.common.description}</h2><p className="mt-3 whitespace-pre-line text-muted leading-relaxed">{t2(p, "desc", locale)}</p></section>}
            {t2(p, "features", locale) && <section><h2 className="font-display text-2xl">{d.common.keyFeatures}</h2><p className="mt-3 whitespace-pre-line text-muted leading-relaxed">{t2(p, "features", locale)}</p></section>}
          </Reveal>
        </div>

        {p.modelPath && (
          <section className="mt-16">
            <Reveal><h2 className="font-display text-2xl">{d.common.model}</h2></Reveal>
            <Reveal variant="zoom" delay={100} className="mt-5">
              <ModelViewerLazy src={p.modelPath} labels={{ drag: d.hero.drag, reset: d.common.reset, spin: d.common.spin, loading: d.common.loading3d, error: d.common.modelError }} />
            </Reveal>
          </section>
        )}

        {p.images.length > 0 && (
          <section className="mt-20">
            <Reveal><h2 className="font-display text-3xl">{d.common.gallery}</h2></Reveal>
            <Reveal variant="zoom" delay={100} className="mt-6">
              <ImageCarousel labels={{ prev: d.common.prev, next: d.common.next, slide: d.common.picture, expand: d.common.expand, close: d.common.close }}
                images={p.images.map((im) => ({ src: im.path, alt: t2(im, "alt", locale) || t2(p, "title", locale) }))} />
            </Reveal>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-24">
            <Reveal><h2 className="font-display text-3xl">{d.common.related}</h2></Reveal>
            <div className="mt-8 grid gap-10 sm:grid-cols-3">{related.map((r, i) => <Reveal key={r.id} delay={i * 100}><ProjectCard p={r} locale={locale} /></Reveal>)}</div>
          </section>
        )}
        <div className="mt-16"><Link href={`/${locale}/projects`} className="btn btn-ghost"><span className="rtl-flip">←</span> {d.common.back}</Link></div>
      </div>
    </article>
  );
}
