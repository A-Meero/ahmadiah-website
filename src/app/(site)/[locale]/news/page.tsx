import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isLocale, t2, tr } from "@/lib/i18n";
import Reveal from "@/components/Reveal";

export const metadata = { title: "News" };

export default async function News({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = tr(locale);
  const items = await db.newsArticle.findMany({ where: { status: "PUBLISHED", OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }] }, orderBy: { publishAt: "desc" } });
  return (
    <div className="container-x pt-32 pb-8">
      <Reveal variant="down"><p className="eyebrow">{d.nav.news}</p></Reveal>
      <Reveal delay={80}><h1 className="font-display mt-3 text-4xl sm:text-6xl">{d.nav.news}</h1></Reveal>
      {items.length === 0 ? <p className="mt-12 text-muted">{locale === "ar" ? "لا توجد أخبار منشورة حالياً." : "No news published yet."}</p> : (
        <ul className="mt-14 divide-y hairline border-y hairline">
          {items.map((n) => (
            <Reveal as="li" key={n.id}><Link href={`/${locale}/news/${n.slug}`} className="row-hover group block py-8 hover:text-brand">
              <p className="text-xs text-muted">{(n.publishAt ?? n.createdAt).toLocaleDateString(locale === "ar" ? "ar-KW" : "en-GB", { dateStyle: "long" })}</p>
              <h2 className="font-display mt-1 flex items-center justify-between gap-4 text-2xl">{t2(n, "title", locale)}<span aria-hidden className="text-xl opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100 rtl:-scale-x-100 rtl:group-hover:-translate-x-1">→</span></h2>
              <p className="mt-2 text-muted">{t2(n, "excerpt", locale)}</p>
            </Link></Reveal>
          ))}
        </ul>
      )}
    </div>
  );
}
