import Link from "next/link";
import { db } from "@/lib/db";
import { t2, tr, type Locale } from "@/lib/i18n";
import Reveal from "./Reveal";

export default async function Footer({ locale }: { locale: Locale }) {
  const d = tr(locale);
  const locations = await db.location.findMany({ where: { status: "PUBLISHED" }, orderBy: { sort: "asc" } });
  return (
    <footer className="bg-surface border-t hairline">
      <div className="container-x py-16 grid gap-12 md:grid-cols-3">
        <Reveal>
          <p className="font-display text-2xl">Ahmadiah Contracting &amp; Trading Co. K.C.S.C.</p>
          <p className="mt-3 text-muted text-sm">{d.hero.sub}</p>
        </Reveal>
        <Reveal delay={100} className="space-y-6">
          {locations.map((l) => (
            <address key={l.id} className="not-italic text-sm">
              <p className="font-semibold">{t2(l, "name", locale)}</p>
              <p className="text-muted">{t2(l, "address", locale)}</p>
              {l.phone && <p dir="ltr" className="text-muted text-start">{l.phone}</p>}
              {l.email && <p className="text-muted">{l.email}</p>}
            </address>
          ))}
        </Reveal>
        <Reveal as="ul" delay={200} className="space-y-2 text-sm">
          {[["/projects", d.nav.projects], ["/about", d.nav.about], ["/leadership", d.nav.leadership], ["/clients", d.nav.clients], ["/news", d.nav.news], ["/careers", d.nav.careers], ["/vendors", d.nav.vendors], ["/contact", d.nav.contact]].map(([p, l]) => (
            <li key={p}><Link className="u-link u-nudge inline-block transition-colors hover:text-brand" href={`/${locale}${p}`}>{l}</Link></li>
          ))}
        </Reveal>
      </div>
      <div className="border-t hairline">
        <div className="container-x py-5 text-xs text-muted flex justify-between flex-wrap gap-2">
          <span>© {new Date().getFullYear()} Ahmadiah Contracting &amp; Trading Co. {d.footer.rights}</span>
          <span>{d.footer.certified}</span>
        </div>
      </div>
    </footer>
  );
}
