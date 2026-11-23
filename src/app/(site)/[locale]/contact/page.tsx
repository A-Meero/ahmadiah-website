import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isLocale, t2, tr } from "@/lib/i18n";
import ContactForm from "./ContactForm";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Contact" };

export default async function Contact({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = tr(locale);
  const locs = await db.location.findMany({ where: { status: "PUBLISHED" }, orderBy: { sort: "asc" } });
  return (
    <div className="container-x pt-32 pb-8 grid gap-14 lg:grid-cols-12">
      <Reveal variant="start" className="lg:col-span-7">
        <p className="eyebrow">{d.nav.contact}</p>
        <h1 className="font-display mt-3 mb-10 text-4xl sm:text-6xl">{d.contact.title}</h1>
        <ContactForm locale={locale} />
        <p className="mt-6 text-xs text-muted">{d.contact.privacy}</p>
      </Reveal>
      <Reveal as="aside" variant="end" delay={120} className="lg:col-span-5 space-y-10">
        {locs.map((l) => (
          <section key={l.id} className="border-t hairline pt-6">
            <h2 className="font-display text-2xl">{t2(l, "name", locale)}</h2>
            <p className="mt-2 text-muted">{t2(l, "address", locale)}</p>
            <dl className="mt-3 space-y-1 text-sm" dir="ltr" style={{ textAlign: "start" }}>
              {l.phone && <div>Tel: {l.phone}</div>}{l.fax && <div>Fax: {l.fax}</div>}{l.email && <div>{l.email}</div>}
            </dl>
            {l.lat && l.lng && (
              <a className="mt-3 inline-block text-sm font-semibold text-brand" target="_blank" rel="noopener noreferrer"
                href={`https://www.google.com/maps/search/?api=1&query=${l.lat},${l.lng}`}>{locale === "ar" ? "الاتجاهات ↗" : "Get directions ↗"}</a>
            )}
          </section>
        ))}
      </Reveal>
    </div>
  );
}
