import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isLocale, t2, tr } from "@/lib/i18n";
import { appState, splitLines } from "@/lib/vacancy";
import { fmtKw } from "@/lib/dates";
import ApplyForm, { type PublicQuestion } from "./ApplyForm";
import Reveal from "@/components/Reveal";

// Rendered on first visit, then served from the page cache (refreshed on every admin save, see lib/audit.ts).
export function generateStaticParams() { return []; }

export default async function Job({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const j = await db.vacancy.findFirst({ where: { slug, status: { in: ["PUBLISHED", "CLOSED"] } }, include: { questions: { orderBy: { sort: "asc" } } } });
  if (!j) notFound();
  const d = tr(locale);
  const ar = locale === "ar";
  const st = appState(j);
  const questions: PublicQuestion[] = j.questions.map((q) => {
    const en = splitLines(q.optionsEn), arr = splitLines(q.optionsAr);
    return { id: q.id, label: t2(q, "label", locale), type: q.type, required: q.required, options: en.map((value, i) => ({ value, label: ar ? arr[i] || value : value })) };
  });
  return (
    <div className="container-x pt-32 pb-8 grid gap-14 lg:grid-cols-12">
      <Reveal as="article" variant="start" className="lg:col-span-7">
        <p className="eyebrow">{[j.department, t2(j, "location", locale)].filter(Boolean).join(" · ")}</p>
        <h1 className="font-display mt-3 text-4xl sm:text-5xl">{t2(j, "title", locale)}</h1>
        {(j.opensAt || j.closesAt) && st !== "closed" && (
          <p className="mt-3 text-sm text-muted">
            {st === "upcoming" && j.opensAt && <>{ar ? "يفتح باب التقديم: " : "Applications open: "}{fmtKw(j.opensAt, locale)}<br /></>}
            {j.closesAt && <>{ar ? "آخر موعد للتقديم: " : "Apply before: "}{fmtKw(j.closesAt, locale)}</>}
          </p>
        )}
        <h2 className="font-display mt-10 text-2xl">{d.common.description}</h2>
        <p className="mt-3 whitespace-pre-line text-muted leading-relaxed">{t2(j, "desc", locale)}</p>
        {t2(j, "requirements", locale) && <><h2 className="font-display mt-10 text-2xl">{ar ? "المتطلبات" : "Requirements"}</h2>
          <p className="mt-3 whitespace-pre-line text-muted leading-relaxed">{t2(j, "requirements", locale)}</p></>}
        {t2(j, "howToApply", locale) && <><h2 className="font-display mt-10 text-2xl">{ar ? "طريقة التقديم" : "How to apply"}</h2>
          <p className="mt-3 whitespace-pre-line text-muted leading-relaxed">{t2(j, "howToApply", locale)}</p></>}
      </Reveal>
      <Reveal as="aside" variant="end" delay={120} className="lg:col-span-5">
        {st === "open" ? <ApplyForm locale={locale} vacancyId={j.id} questions={questions} />
          : (
            <div className="border hairline bg-surface p-6">
              <h2 className="font-display text-2xl">{st === "upcoming" ? (ar ? "باب التقديم لم يُفتح بعد" : "Applications are not open yet") : (ar ? "أُغلق باب التقديم" : "Applications are closed")}</h2>
              <p className="mt-3 text-sm text-muted">{st === "upcoming"
                ? (ar ? "يرجى العودة عند فتح باب التقديم." : "Please come back when the application window opens.")
                : (ar ? "لم تعد هذه الوظيفة تستقبل طلبات جديدة." : "This position is no longer accepting new applications.")}</p>
            </div>
          )}
      </Reveal>
    </div>
  );
}
