import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isLocale, t2, tr, type Locale } from "@/lib/i18n";
import Reveal from "@/components/Reveal";
import PersonCard, { initialsOf } from "@/components/PersonCard";

export const metadata = { title: "Leadership" };

type Person = Awaited<ReturnType<typeof db.person.findMany>>[number];

/**
 * Order follows the company profile:
 * founders → the luminaries we recall → executive management & board of directors → organisation chart with the division managers.
 */
export default async function Leadership({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = tr(locale);
  const ar = locale === "ar";
  const people = await db.person.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sort: "asc" }, { nameEn: "asc" }] });
  const by = (...g: string[]) => people.filter((p) => g.includes(p.group));

  const founders = by("FOUNDER");
  const luminaries = by("LUMINARY");
  const board = by("CHAIRMAN", "BOARD");                 // Chairman, Vice Chairman, board members
  const executives = by("EXECUTIVE");                    // CEO, Managing Director …
  const management = [...board, ...executives].sort((a, b) => a.sort - b.sort);
  const divisionHeads = by("LEADERSHIP");                // division managers
  const admin = by("ADMIN_MGMT");

  const head = (eyebrow: string, title: string, sub?: string, center = false) => (
    <Reveal className={`max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="font-display mt-3 text-3xl sm:text-5xl">{title}</h2>
      {sub && <p className="mt-4 text-muted">{sub}</p>}
    </Reveal>
  );

  return (
    <div className="pt-32 pb-8">
      <div className="container-x">
        <Reveal variant="down"><p className="eyebrow">{d.nav.about}</p></Reveal>
        <Reveal delay={80}><h1 className="font-display mt-3 text-4xl sm:text-6xl">{d.nav.leadership}</h1></Reveal>
        <Reveal delay={140}><p className="mt-6 max-w-2xl text-lg text-muted">{ar ? "من المؤسسين عام ١٩٥٤ إلى الإدارة التي تقود الأحمدية اليوم في الكويت والمملكة العربية السعودية." : "From the founders who started it all in 1954 to the people leading Ahmadiah today across Kuwait and Saudi Arabia."}</p></Reveal>
        {people.length === 0 && <p className="mt-16 text-muted">—</p>}
      </div>

      {/* 1. Founders */}
      {founders.length > 0 && (
        <section className="container-x mt-24 grid items-center gap-12 lg:grid-cols-12">
          <Reveal variant="start" className="lg:col-span-5">
            <p className="eyebrow">{ar ? "المؤسسون" : "Our founders"}</p>
            <p className="font-display mt-4 text-7xl text-brand sm:text-8xl" dir="ltr">1954</p>
            <blockquote className="font-display mt-6 border-s-2 border-brand ps-5 text-2xl leading-snug sm:text-3xl">
              {ar ? "«بناء المشاريع يبدأ ببناء العلاقات»" : "“Building projects start with building relationships.”"}
            </blockquote>
            <p className="mt-6 text-muted">{ar ? "أسس عبد اللطيف ف. الثويني ونجيب إبراهيم نجار شركة الأحمدية بموجب اتفاقية شراكة مؤرخة في ٢ مايو ١٩٥٤، ومنذ ذلك الحين لم تتوقف الشركة عن النمو لتصبح الاسم الرائد في الكويت في الهندسة المدنية وإنشاء المباني." : "Abdul Latif F. Al Thuwainy and Nagib Ibrahim Najjar founded Ahmadiah with a partnership agreement dated 2 May 1954. Since then the company has never ceased to grow, becoming Kuwait's leading name in civil engineering and building construction."}</p>
          </Reveal>
          <ul className="mx-auto grid w-full max-w-xl grid-cols-2 gap-5 sm:gap-8 lg:col-span-7">
            {founders.map((p, i) => <Reveal as="li" key={p.id} delay={i * 120} variant="zoom"><PersonCard p={p} locale={locale} size="lg" tone="sepia" /></Reveal>)}
          </ul>
        </section>
      )}

      {/* 2. The luminaries we recall */}
      {luminaries.length > 0 && (
        <section className="mt-28 border-y hairline bg-surface py-24">
          <div className="container-x">
            {head(ar ? "إرثنا" : "Our legacy", ar ? "شخصيات نستذكرها" : "The luminaries we recall", ar ? "قادة رسموا مسيرة الأحمدية على مدى عقود." : "The leaders who shaped Ahmadiah over the decades.", true)}
            <ul className="mx-auto mt-14 grid max-w-4xl gap-8 sm:grid-cols-3">
              {luminaries.map((p, i) => <Reveal as="li" key={p.id} delay={i * 110}><PersonCard p={p} locale={locale} size="lg" tone="mono" /></Reveal>)}
            </ul>
          </div>
        </section>
      )}

      {/* 3. Executive management & board of directors */}
      {management.length > 0 && (
        <section className="container-x mt-28">
          {head(ar ? "القيادة اليوم" : "Leading today", ar ? "الإدارة التنفيذية ومجلس الإدارة" : "Executive Management & Board of Directors")}
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {management.map((p, i) => <Reveal as="li" key={p.id} delay={(i % 4) * 90}><PersonCard p={p} locale={locale} size="lg" featured={i === 0} /></Reveal>)}
          </ul>
        </section>
      )}

      {/* 4. Organisation chart, ending with the division managers */}
      {(board.length > 0 || executives.length > 0 || divisionHeads.length > 0) && (
        <section className="container-x mt-32">
          {head(ar ? "الهيكل التنظيمي" : "Organisation", ar ? "مديرو الأقسام" : "Division managers", ar ? "يرفع مديرو الأقسام تقاريرهم إلى العضو المنتدب والرئيس التنفيذي ومجلس الإدارة." : "Our divisions are led by experienced managers reporting to the Managing Director, the Chief Executive Officer and the Board.", true)}
          <OrgChart board={board} executives={executives} heads={divisionHeads} locale={locale} />
        </section>
      )}

      {admin.length > 0 && (
        <section className="container-x mt-28">
          {head(ar ? "الإدارة" : "Administration", ar ? "الإدارة العامة" : "Administration")}
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {admin.map((p, i) => <Reveal as="li" key={p.id} delay={(i % 4) * 80}><PersonCard p={p} locale={locale} /></Reveal>)}
          </ul>
        </section>
      )}

      <div className="container-x">
        <Reveal className="mt-24"><Link href={`/${locale}/about`} className="btn btn-ghost"><span className="rtl-flip">←</span> {d.nav.about}</Link></Reveal>
      </div>
    </div>
  );
}

function Avatar({ p, locale, size }: { p: Person; locale: Locale; size: number }) {
  const name = t2(p, "name", locale);
  return (
    <span className="relative block shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-[#2a2d31] to-[#15171a] ring-2 ring-bg" style={{ width: size, height: size }}>
      {p.photoPath
        ? <Image src={p.photoPath} alt="" fill sizes={`${size}px`} quality={70} className="object-cover object-top" />
        : <span aria-hidden className="grid h-full place-items-center font-display text-white/60" style={{ fontSize: size * 0.34 }}>{initialsOf(name)}</span>}
    </span>
  );
}

/** Board → CEO → Managing Director → one card per division manager, joined by connector lines. */
function OrgChart({ board, executives, heads, locale }: { board: Person[]; executives: Person[]; heads: Person[]; locale: Locale }) {
  const ar = locale === "ar";
  const node = "relative z-[1] mx-auto w-full max-w-sm border hairline bg-raised px-6 py-5 text-center shadow-[0_18px_40px_-28px_rgb(0_0_0/.5)]";
  const stem = <span aria-hidden className="mx-auto block h-10 w-px bg-brand/60" />;
  return (
    <div className="mt-16">
      {board.length > 0 && (
        <Reveal variant="zoom" className={`${node} max-w-md border-t-2 border-t-brand`}>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-brand">{ar ? "مجلس الإدارة" : "Board of Directors"}</p>
          <ul className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-3">
            {board.map((p) => (
              <li key={p.id} className="flex items-center gap-3 text-start">
                <Avatar p={p} locale={locale} size={40} />
                <span><span className="block font-semibold leading-tight">{t2(p, "name", locale)}</span><span className="block text-xs text-muted">{t2(p, "title", locale)}</span></span>
              </li>
            ))}
          </ul>
        </Reveal>
      )}
      {executives.map((p, i) => (
        <div key={p.id}>
          {(board.length > 0 || i > 0) && stem}
          <Reveal variant="zoom" delay={80 * (i + 1)} className={node}>
            <div className="flex items-center justify-center gap-4 text-start">
              <Avatar p={p} locale={locale} size={52} />
              <span>
                <span className="block text-xs font-semibold uppercase tracking-[.2em] text-brand">{t2(p, "title", locale)}</span>
                <span className="font-display mt-1 block text-xl leading-tight">{t2(p, "name", locale)}</span>
              </span>
            </div>
          </Reveal>
        </div>
      ))}
      {heads.length > 0 && (
        <>
          {(board.length > 0 || executives.length > 0) && stem}
          <ul className="org-row grid gap-5 sm:grid-cols-2 lg:flex lg:gap-0">
            {heads.map((p, i) => (
              <li key={p.id} className="org-leaf relative lg:flex-1 lg:px-2 lg:pt-10">
                <Reveal delay={(i % 6) * 70} className="group h-full">
                  <div className="card-lift flex h-full flex-col items-center border hairline bg-raised px-4 pb-6 pt-7 text-center">
                    <Avatar p={p} locale={locale} size={76} />
                    <p className="mt-4 text-[11px] font-semibold uppercase leading-snug tracking-[.16em] text-brand">{t2(p, "title", locale)}</p>
                    <p className="font-display mt-2 text-lg leading-tight">{t2(p, "name", locale)}</p>
                    <span aria-hidden className="mt-4 block h-0.5 w-8 bg-line transition-[width,background-color] duration-500 group-hover:w-14 group-hover:bg-brand" />
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
