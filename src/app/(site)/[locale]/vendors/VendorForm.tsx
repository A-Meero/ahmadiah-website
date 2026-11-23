"use client";
import { useActionState } from "react";
import { vendorAction, type FormState } from "./actions";
import FormMessage from "@/components/FormMessage";
import { VENDOR_KINDS } from "@/lib/vendors";

export default function VendorForm({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const [state, action, pending] = useActionState<FormState, FormData>(vendorAction, { ok: false, message: "" });
  const L = (en: string, a: string) => (ar ? a : en);
  return (
    <form action={action} className="space-y-4 border hairline bg-surface p-6">
      <h2 className="font-display text-2xl">{L("Submit your company", "قدّم بيانات شركتك")}</h2>
      <input type="hidden" name="locale" value={locale} />
      <input name="website2" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm sm:col-span-2">{L("Company name", "اسم الشركة")} <span className="text-brand">*</span><input name="company" required className="input mt-1" /></label>
        <label className="block text-sm">{L("Contact person", "الشخص المسؤول")} <span className="text-brand">*</span><input name="contactName" required className="input mt-1" /></label>
        <label className="block text-sm">{L("Email", "البريد الإلكتروني")} <span className="text-brand">*</span><input name="email" type="email" required className="input mt-1" dir="ltr" /></label>
        <label className="block text-sm">{L("Phone", "الهاتف")}<input name="phone" className="input mt-1" dir="ltr" /></label>
        <label className="block text-sm">{L("Country", "الدولة")}<input name="country" className="input mt-1" /></label>
        <label className="block text-sm">{L("What do you offer?", "ما الذي تقدمونه؟")} <span className="text-brand">*</span>
          <select name="kind" required defaultValue="" className="input mt-1"><option value="" disabled>{L("Choose…", "اختر…")}</option>{VENDOR_KINDS.map(([v, en, a]) => <option key={v} value={v}>{ar ? a : en}</option>)}</select>
        </label>
        <label className="block text-sm">{L("Company website", "موقع الشركة")}<input name="website" inputMode="url" placeholder="www.example.com" className="input mt-1" dir="ltr" /></label>
      </div>
      <label className="block text-sm">{L("Describe your products or services", "صف منتجاتكم أو خدماتكم")}<textarea name="offering" rows={3} className="input mt-1" /></label>
      <label className="block text-sm">{L("Portfolio (PDF, max 10 MB)", "ملف الأعمال (PDF، حتى ١٠ ميجابايت)")}<input name="portfolio" type="file" accept="application/pdf" className="input mt-1" /></label>
      <label className="block text-sm">{L("…or a link to your portfolio", "…أو رابط لملف أعمالكم")}<input name="portfolioUrl" inputMode="url" placeholder="https://…" className="input mt-1" dir="ltr" /></label>
      <label className="block text-sm">{L("Anything else we should know", "أي معلومات إضافية")}<textarea name="message" rows={3} className="input mt-1" /></label>
      <button disabled={pending} className="btn w-full justify-center">{pending ? <span className="spinner !h-4 !w-4" aria-label="…" /> : L("Submit", "إرسال")}</button>
      <FormMessage ok={state.ok} message={state.message} />
    </form>
  );
}
