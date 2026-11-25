import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { isLocale, t2, tr, type Locale } from "@/lib/i18n";
import { REL } from "@/lib/subsidiary";
import Reveal from "@/components/Reveal";
import ClientMark from "@/components/ClientMark";
import ImageCarousel from "@/components/ImageCarousel";

type Ctx = { params: Promise<{ locale: string; slug: string }> };
const load = (slug: string) => db.subsidiary.findFirst({ where: { slug, status: "PUBLISHED" }, include: { images: { orderBy: { sort: "asc" } } } });

export async function generateMetadata({ params }: Ctx): Promise<Metadata> {
  const { locale, slug } = await params;
  const s = await load(slug);
  return s && isLocale(locale) ? { title: t2(s, "name", locale as Locale), description: t2(s, "desc", locale as Locale).slice(0, 160) || undefined } : {};
}

// Rendered on first visit, then served from the page cache (refreshed on every admin save, see lib/audit.ts).
export function generateStaticParams() { return []; }

export default async function Subsidiary({ params }: Ctx) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const s = await load(slug);
  if (!s) notFound();
  const d = tr(locale);
  const ar = locale === "ar";
  const name = t2(s, "name", locale);
  // the cover picture first, then the gallery (without showing the same file twice)
  const pics = [...(s.imagePath ? [{ path: s.imagePath, altEn: "", altAr: "" }] : []), ...s.images.filter((x) => x.path !== s.imagePath)];
  const all = await db.subsidiary.findMany({ where: { status: "PUBLISHED" }, orderBy: { sort: "asc" }, select: { slug: true, nameEn: true, nameAr: true } });
  const at = all.findIndex((x) => x.slug === s.slug);
  const prev = all.length > 1 ? all[(at - 1 + all.length) % all.length] : null, next = all.length > 1 ? all[(at + 1) % all.length] : null;

  return (
    <div className="container-x pt-32 pb-8">
      <Reveal variant="down"><Link href={`/${locale}/subsidiaries`} className="text-sm text-brand"><span className="rtl-flip inline-block">←</span> {d.nav.subsidiaries}</Link></Reveal>
      <div className="mt-6 grid gap-12 lg:grid-cols-12">
        <Reveal variant="start" className="lg:col-span-8">
          {pics.length > 0
            ? <ImageCarousel images={pics.map((p) => ({ src: p.path, alt: t2(p, "alt", locale) || name }))} labels={{ prev: d.common.prev, next: d.common.next, slide: d.common.picture, expand: d.common.expand, close: d.common.close }} />
            : <div className="grid aspect-[16/9] place-items-center bg-surface"><ClientMark name={name} src={s.logoPath} size={120} /></div>}
        </Reveal>
        <Reveal variant="end" delay={120} className="lg:col-span-4">
          <div className="flex items-center gap-4">{s.logoPath && <ClientMark name={name} src={s.logoPath} size={56} />}
            {s.relationship !== "TO_CONFIRM" && <p className="text-xs uppercase tracking-widest text-brand">{REL[s.relationship]?.[ar ? 1 : 0]}</p>}</div>
          <h1 className="font-display mt-4 text-4xl sm:text-5xl">{name}</h1>
          <p className="mt-6 whitespace-pre-line leading-relaxed text-muted">{t2(s, "desc", locale)}</p>
          {s.website && <a href={s.website} target="_blank" rel="noopener noreferrer" dir="ltr" className="u-link mt-6 inline-block font-semibold text-brand">{s.website.replace(/^https?:\/\//, "")} ↗</a>}
        </Reveal>
      </div>
      {prev && next && (
        <nav aria-label="Subsidiaries" className="mt-20 grid gap-px border hairline bg-line sm:grid-cols-2">
          {[[prev, ar ? "السابق" : "Previous", "←"], [next, ar ? "التالي" : "Next", "→"]].map(([x, label, a]: any) => (
            <Link key={x.slug} href={`/${locale}/subsidiaries/${x.slug}`} className="group bg-bg p-6 transition-colors hover:bg-surface">
              <span className="text-xs uppercase tracking-widest text-muted">{label}</span>
              <span className="font-display mt-1 flex items-center gap-3 text-2xl"><span className="rtl-flip inline-block transition-transform duration-300 group-hover:-translate-x-1 [&:last-child]:group-hover:translate-x-1">{a === "←" ? a : null}</span>{t2(x, "name", locale)}<span className="rtl-flip inline-block transition-transform duration-300 group-hover:translate-x-1">{a === "→" ? a : null}</span></span>
            </Link>))}
        </nav>
      )}
    </div>
  );
}
