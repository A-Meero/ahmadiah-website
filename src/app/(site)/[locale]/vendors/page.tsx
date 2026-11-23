import { notFound } from "next/navigation";
import { isLocale, tr } from "@/lib/i18n";
import Reveal from "@/components/Reveal";
import VendorForm from "./VendorForm";

export const metadata = { title: "Vendors" };

export default async function Vendors({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = tr(locale);
  const ar = locale === "ar";
  const points = ar
    ? ["نعمل مع موردين ومقاولين باطن واستشاريين يلتزمون بالجودة والمواعيد.", "عرّفونا بشركتكم وأرفقوا ملف أعمالكم (PDF) أو رابطاً إليه.", "يراجع فريقنا كل طلب، وسنتواصل معكم عند وجود فرصة مناسبة."]
    : ["We work with suppliers, subcontractors and consultants who share our standards for quality and delivery.", "Tell us about your company and attach your portfolio (PDF) or a link to it.", "Our team reviews every submission and will contact you when a suitable opportunity comes up."];
  return (
    <div className="container-x pt-32 pb-8 grid gap-14 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <Reveal variant="down"><p className="eyebrow">{d.nav.vendors}</p></Reveal>
        <Reveal delay={80}><h1 className="font-display mt-3 text-4xl sm:text-6xl">{ar ? "كن موردنا القادم" : "Become an Ahmadiah vendor"}</h1></Reveal>
        <Reveal delay={140}><ul className="mt-10 space-y-4 text-lg leading-relaxed text-muted">{points.map((p) => <li key={p} className="border-s-2 border-brand ps-4">{p}</li>)}</ul></Reveal>
      </div>
      <Reveal as="aside" variant="end" delay={120} className="lg:col-span-6"><VendorForm locale={locale} /></Reveal>
    </div>
  );
}
