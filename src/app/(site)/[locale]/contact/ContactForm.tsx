"use client";
import { useActionState } from "react";
import { contactAction, type FormState } from "./actions";
import FormMessage from "@/components/FormMessage";

export default function ContactForm({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const [state, action, pending] = useActionState<FormState, FormData>(contactAction, { ok: false, message: "" });
  const L = (en: string, a: string) => (ar ? a : en);
  const subjects: [string, string][] = [["General Enquiries", "استفسارات عامة"], ["Request for Meeting", "طلب اجتماع"], ["Feedback", "ملاحظات"], ["Complaints", "شكاوى"]];
  const interests: [string, string][] = [["Civil", "مدني"], ["Oil, Gas & Power", "النفط والغاز والطاقة"], ["Commercial", "تجاري"], ["Subsidiary", "شركة تابعة"]];
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="block text-sm">{L("Subject", "الموضوع")}
        <select name="subject" className="input mt-1">{subjects.map(([e, a]) => <option key={e} value={e}>{ar ? a : e}</option>)}</select></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">{L("First name", "الاسم الأول")}<input name="firstName" required className="input mt-1" /></label>
        <label className="block text-sm">{L("Last name", "اسم العائلة")}<input name="lastName" required className="input mt-1" /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">{L("Email", "البريد الإلكتروني")}<input name="email" type="email" required dir="ltr" className="input mt-1" /></label>
        <label className="block text-sm">{L("Phone", "الهاتف")}<input name="phone" dir="ltr" className="input mt-1" /></label>
      </div>
      <label className="block text-sm">{L("Interest", "مجال الاهتمام")}
        <select name="interest" className="input mt-1">{interests.map(([e, a]) => <option key={e} value={e}>{ar ? a : e}</option>)}</select></label>
      <label className="block text-sm">{L("Message", "الرسالة")}<textarea name="message" rows={5} required maxLength={2000} className="input mt-1" /></label>
      <button disabled={pending} className="btn">{pending ? <span className="spinner !h-4 !w-4" aria-label="…" /> : L("Send message", "إرسال الرسالة")}</button>
      <FormMessage ok={state.ok} message={state.message} />
    </form>
  );
}
