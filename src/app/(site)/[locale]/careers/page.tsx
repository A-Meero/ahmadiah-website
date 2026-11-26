import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isLocale, t2, tr } from "@/lib/i18n";
import { appState } from "@/lib/vacancy";
import Reveal from "@/components/Reveal";
import CvForm from "./CvForm";

export const metadata = { title: "Careers" };

export default async function Careers({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = tr(locale);
  const ar = locale === "ar";
  // every published vacancy is listed; the application window only decides whether the Apply form is shown
  const all = await db.vacancy.findMany({ where: { status: { in: ["PUBLISHED", "CLOSED"] } }, orderBy: { createdAt: "desc" } });
  const withState = all.map((j) => ({ j, st: appState(j) }));
  const openJobs = withState.filter((x) => x.st !== "closed"), closedJobs = withState.filter((x) => x.st === "closed");

  const row = ({ j, st }: (typeof withState)[number], dim = false) => (
    <Reveal as="li" key={j.id}><Link href={`/${locale}/careers/${j.slug}`} className={`row-hover flex flex-wrap items-baseline justify-between gap-2 py-7 hover:text-brand ${dim ? "opacity-60" : ""}`}>
      <span className="font-display text-2xl">{t2(j, "title", locale)}{st === "upcoming" && <span className="ms-3 align-middle text-xs font-sans font-semibold uppercase tracking-widest text-brand">{ar ? "قريباً" : "Opening soon"}</span>}</span>
      <span className="text-sm text-muted">{[j.department, t2(j, "location", locale)].filter(Boolean).join(" · ")}</span>
    </Link></Reveal>
  );
  return (
    <div className="container-x pt-32 pb-8">
      <Reveal variant="down"><p className="eyebrow">{d.nav.careers}</p></Reveal>
      <Reveal delay={80}><h1 className="font-display mt-3 text-4xl sm:text-6xl">{d.sections.careers}</h1></Reveal>
      {all.length === 0 && <p className="mt-12 text-muted">{ar ? "لا توجد وظائف شاغرة حالياً. " : "There are no open vacancies at the moment. "}<a href="#upload-cv" className="font-semibold text-brand">{ar ? "أرسل سيرتك الذاتية" : "Upload your CV"}</a></p>}
      {openJobs.length > 0 && <ul className="mt-14 divide-y hairline border-y hairline">{openJobs.map((x) => row(x))}</ul>}
      {openJobs.length === 0 && all.length > 0 && <p className="mt-12 text-muted">{ar ? "لا توجد وظائف مفتوحة للتقديم حالياً." : "No vacancies are accepting applications right now."}</p>}
      {closedJobs.length > 0 && (<>
        <h2 className="font-display mt-16 text-2xl text-muted">{ar ? "وظائف أُغلق باب التقديم لها" : "Closed positions"}</h2>
        <ul className="mt-4 divide-y hairline border-y hairline">{closedJobs.map((x) => row(x, true))}</ul>
      </>)}

      {/* open at all times, even with no vacancies */}
      <section id="upload-cv" className="mt-24 grid scroll-mt-28 gap-10 lg:grid-cols-12">
        <Reveal variant="start" className="lg:col-span-4">
          <p className="eyebrow">{ar ? "قدّم في أي وقت" : "Apply any time"}</p>
          <h2 className="font-display mt-3 text-3xl sm:text-4xl">{ar ? "أرسل سيرتك الذاتية" : "Upload your CV"}</h2>
          <p className="mt-4 leading-relaxed text-muted">{openJobs.length === 0
            ? (ar ? "لا توجد وظائف شاغرة الآن، لكننا نرحب دائماً بالكفاءات. أرسل سيرتك الذاتية وسنتواصل معك عند توفر فرصة مناسبة." : "There may be no vacancy for you right now, but we are always glad to hear from talented people. Send us your CV and we will contact you when a suitable opportunity comes up.")
            : (ar ? "لم تجد الوظيفة المناسبة؟ أرسل سيرتك الذاتية وسنتواصل معك عند توفر فرصة مناسبة." : "Don’t see the right role? Send us your CV and we will contact you when a suitable opportunity comes up.")}</p>
        </Reveal>
        <Reveal variant="end" delay={100} className="lg:col-span-8"><CvForm locale={locale} /></Reveal>
      </section>
    </div>
  );
}
