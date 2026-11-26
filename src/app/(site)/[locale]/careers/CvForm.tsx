"use client";
import { useActionState } from "react";
import { uploadCvAction, type CvFormState } from "./actions";
import { CV_AREAS, CV_EXPERIENCE } from "./cv-options";
import FormMessage from "@/components/FormMessage";

/** Short "Upload your CV" form (Careers page). Open even when there are no vacancies. */
export default function CvForm({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const L = (en: string, a: string) => (ar ? a : en);
  const [state, action, pending] = useActionState<CvFormState, FormData>(uploadCvAction, { ok: false, message: "" });
  const star = <span className="text-brand"> *</span>;
  if (state.ok && state.message) return <div className="border hairline bg-surface p-6"><FormMessage ok message={state.message} /></div>;
  return (
    <form action={action} className="grid gap-4 border hairline bg-surface p-6 sm:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="block text-sm">{L("Full name", "الاسم الكامل")}{star}<input name="name" required minLength={2} maxLength={120} autoComplete="name" className="input mt-1" /></label>
      <label className="block text-sm">{L("Email", "البريد الإلكتروني")}{star}<input name="email" type="email" required autoComplete="email" className="input mt-1" dir="ltr" /></label>
      <label className="block text-sm">{L("Phone", "الهاتف")}<input name="phone" type="tel" maxLength={40} autoComplete="tel" className="input mt-1" dir="ltr" /></label>
      <label className="block text-sm">{L("Area of interest", "المجال المهتم به")}{star}
        <select name="area" required defaultValue="" className="input mt-1"><option value="" disabled>{L("Choose…", "اختر…")}</option>{CV_AREAS.map((a) => <option key={a.en} value={a.en}>{ar ? a.ar : a.en}</option>)}</select>
      </label>
      <label className="block text-sm">{L("Years of experience", "سنوات الخبرة")}{star}
        <select name="experience" required defaultValue="" className="input mt-1"><option value="" disabled>{L("Choose…", "اختر…")}</option>{CV_EXPERIENCE.map((a) => <option key={a.en} value={a.en}>{ar ? a.ar : a.en}</option>)}</select>
      </label>
      <label className="block text-sm">{L("CV (PDF, max 5 MB)", "السيرة الذاتية (PDF، حتى ٥ ميجابايت)")}{star}<input name="cv" type="file" required accept="application/pdf" className="input mt-1" /></label>
      <label className="block text-sm sm:col-span-2">{L("Anything you would like to add (optional)", "ملاحظات إضافية (اختياري)")}<textarea name="message" rows={3} maxLength={1000} className="input mt-1" /></label>
      <div className="sm:col-span-2">
        <button disabled={pending} className="btn w-full justify-center sm:w-auto">{pending ? <span className="spinner !h-4 !w-4" aria-label="…" /> : L("Upload your CV", "أرسل سيرتك الذاتية")}</button>
        <p className="mt-3 text-xs text-muted">{L("Your CV is stored privately and only seen by our recruitment team.", "تُحفظ سيرتك الذاتية بشكل خاص ولا يطّلع عليها إلا فريق التوظيف.")}</p>
        <FormMessage ok={state.ok} message={state.message} />
      </div>
    </form>
  );
}
