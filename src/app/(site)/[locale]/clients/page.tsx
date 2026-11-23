import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isLocale, t2, tr } from "@/lib/i18n";
import Reveal from "@/components/Reveal";
import ClientMark from "@/components/ClientMark";

export const metadata = { title: "Clients" };

export default async function Clients({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = tr(locale);
  const clients = await db.client.findMany({ where: { status: "PUBLISHED", showOnSite: true }, orderBy: { sort: "asc" }, include: { _count: { select: { projects: { where: { status: "PUBLISHED" } } } } } });
  return (
    <div className="container-x pt-32 pb-8">
      <Reveal variant="down"><p className="eyebrow">{d.nav.clients}</p></Reveal>
      <Reveal delay={80}><h1 className="font-display mt-3 text-4xl sm:text-6xl">{d.sections.clients}</h1></Reveal>
      {clients.length === 0 ? <p className="mt-12 text-muted">—</p> : (
        <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map((c, i) => (
            <Reveal as="li" key={c.id} delay={(i % 3) * 90}>
              <Link href={`/${locale}/clients/${c.slug}`} className="lift group flex h-full items-center gap-5 border hairline bg-raised p-6">
                <ClientMark name={t2(c, "name", locale)} src={c.logoPath} size={64} />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-xl">{t2(c, "name", locale)}</p>
                  {c._count.projects > 0 && <p className="mt-1 text-sm text-muted">{c._count.projects} {locale === "ar" ? "مشروع" : c._count.projects === 1 ? "project" : "projects"}</p>}
                </div>
                <span aria-hidden className="rtl-flip text-xl text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-brand">→</span>
              </Link>
            </Reveal>
          ))}
        </ul>
      )}
    </div>
  );
}
