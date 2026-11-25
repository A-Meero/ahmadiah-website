import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isLocale, t2 } from "@/lib/i18n";
import Reveal from "@/components/Reveal";

// Rendered on first visit, then served from the page cache (refreshed on every admin save, see lib/audit.ts).
export function generateStaticParams() { return []; }

export default async function Article({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const n = await db.newsArticle.findFirst({ where: { slug, status: "PUBLISHED", OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }] } });
  if (!n) notFound();
  return (
    <article className="container-x pt-32 pb-8 max-w-3xl">
      <Reveal variant="down"><p className="text-xs text-muted">{(n.publishAt ?? n.createdAt).toLocaleDateString(locale === "ar" ? "ar-KW" : "en-GB", { dateStyle: "long" })}</p></Reveal>
      <Reveal delay={80}><h1 className="font-display mt-3 text-4xl sm:text-5xl">{t2(n, "title", locale)}</h1></Reveal>
      {/* Plain text only: rendered as text, never as HTML, so no script injection is possible. */}
      <Reveal delay={160} className="mt-10 whitespace-pre-line leading-relaxed text-muted">{t2(n, "body", locale)}</Reveal>
    </article>
  );
}
