"use client";
import { useActionState } from "react";
import { applyAction, type FormState } from "./actions";
import FormMessage from "@/components/FormMessage";

export type PublicQuestion = { id: string; label: string; type: string; required: boolean; options: { value: string; label: string }[] };

export default function ApplyForm({ locale, vacancyId, questions = [] }: { locale: string; vacancyId: string; questions?: PublicQuestion[] }) {
  const ar = locale === "ar";
  const [state, action, pending] = useActionState<FormState, FormData>(applyAction, { ok: false, message: "" });
  const L = (en: string, a: string) => (ar ? a : en);
  return (
    <form action={action} className="space-y-4 border hairline bg-surface p-6">
      <h2 className="font-display text-2xl">{L("Apply for this role", "قدّم على هذه الوظيفة")}</h2>
      <input type="hidden" name="locale" value={locale} /><input type="hidden" name="vacancyId" value={vacancyId} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="block text-sm">{L("Full name", "الاسم الكامل")}<input name="name" required className="input mt-1" /></label>
      <label className="block text-sm">{L("Email", "البريد الإلكتروني")}<input name="email" type="email" required className="input mt-1" dir="ltr" /></label>
      <label className="block text-sm">{L("Phone", "الهاتف")}<input name="phone" className="input mt-1" dir="ltr" /></label>

      {questions.map((q) => {
        const name = `q_${q.id}`;
        const star = q.required ? <span className="text-brand"> *</span> : null;
        if (q.type === "TEXTAREA") return <label key={q.id} className="block text-sm">{q.label}{star}<textarea name={name} rows={4} required={q.required} className="input mt-1" /></label>;
        if (q.type === "NUMBER") return <label key={q.id} className="block text-sm">{q.label}{star}<input name={name} type="number" step="any" required={q.required} className="input mt-1" dir="ltr" /></label>;
        if (q.type === "YES_NO") return (
          <fieldset key={q.id} className="text-sm"><legend>{q.label}{star}</legend>
            <div className="mt-1 flex gap-6">
              <label className="flex items-center gap-2"><input type="radio" name={name} value="YES" required={q.required} className="accent-[rgb(var(--brand))]" /> {L("Yes", "نعم")}</label>
              <label className="flex items-center gap-2"><input type="radio" name={name} value="NO" required={q.required} className="accent-[rgb(var(--brand))]" /> {L("No", "لا")}</label>
            </div>
          </fieldset>);
        if (q.type === "SELECT") return (
          <label key={q.id} className="block text-sm">{q.label}{star}
            <select name={name} required={q.required} defaultValue="" className="input mt-1"><option value="">{L("Choose…", "اختر…")}</option>{q.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          </label>);
        if (q.type === "MULTI") return (
          <fieldset key={q.id} className="text-sm"><legend>{q.label}{star}</legend>
            <div className="mt-1 space-y-1">{q.options.map((o) => <label key={o.value} className="flex items-center gap-2"><input type="checkbox" name={name} value={o.value} className="accent-[rgb(var(--brand))]" /> {o.label}</label>)}</div>
          </fieldset>);
        return <label key={q.id} className="block text-sm">{q.label}{star}<input name={name} required={q.required} maxLength={500} className="input mt-1" /></label>;
      })}

      <label className="block text-sm">{L("Message", "رسالة")}<textarea name="message" rows={4} className="input mt-1" /></label>
      <label className="block text-sm">{L("CV (PDF, max 5 MB)", "السيرة الذاتية (PDF، حتى ٥ ميجابايت)")}<input name="cv" type="file" accept="application/pdf" className="input mt-1" /></label>
      <button disabled={pending} className="btn w-full justify-center">{pending ? <span className="spinner !h-4 !w-4" aria-label="…" /> : L("Submit application", "إرسال الطلب")}</button>
      <FormMessage ok={state.ok} message={state.message} />
    </form>
  );
}
