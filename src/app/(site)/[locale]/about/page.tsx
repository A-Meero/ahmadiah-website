import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isLocale, t2, tr } from "@/lib/i18n";
import Reveal from "@/components/Reveal";
import Timeline from "@/components/Timeline";
import VisionMission from "@/components/VisionMission";
import { getHomeSettings, homeText } from "@/lib/home-settings";
import { milestoneIcon } from "@/components/MilestoneIcon";
import { getFigures } from "@/lib/figures";

export const metadata = { title: "About" };

export default async function About({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = tr(locale);
  const [people, milestones, certs] = await Promise.all([
    db.person.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ group: "asc" }, { sort: "asc" }] }),
    db.milestone.findMany({ where: { status: "PUBLISHED" }, orderBy: { year: "asc" } }),
    db.certification.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ sort: "asc" }, { nameEn: "asc" }] }),
  ]);
  const by = (g: string) => people.filter((p) => p.group === g);
  const chairman = by("CHAIRMAN")[0];
  const values = locale === "ar"
    ? ["العميل: الرضا – الثقة – الوفاء", "الناس: أثمن ما نملك ومصدر وجودنا"]
    : ["The Customer: Satisfaction – Trust – Fidelity", "The People: Our invaluable asset and source of existence"];
  const culture = locale === "ar"
    ? ["نرحب بالتحديات التقنية", "الابتكار", "الفخر بعملنا", "الوقاية من المخاطر", "الإخلاص والحماس والنزاهة", "احترام البيئة", "أخلاقيات العمل", "التنافسية", "السعر والجودة والكفاءة والالتزام بالمواعيد", "الشفافية", "ثقافة مؤسسية قوية"]
    : ["Welcome technical challenges", "Innovation", "Taking pride in our work", "Risk prevention", "Devotion, motivation & integrity", "Respect for the environment", "Business ethics", "Competitiveness", "Price, quality, efficiency and meeting deadlines", "Transparency", "Strong corporate culture"];

  // Admin → Key figures (published, "Show on the About page")
  const [facts, settings] = await Promise.all([getFigures("about", locale), getHomeSettings()]);
  const txt = homeText(locale, settings);

  return (
    <div className="container-x pt-32 pb-8">
      <Reveal variant="down"><p className="eyebrow">{d.nav.about}</p></Reveal>
      <Reveal delay={80}><h1 className="font-display mt-3 text-4xl sm:text-6xl max-w-4xl">{d.sections.about}</h1></Reveal>
      <Reveal delay={160} className="mt-10 max-w-3xl space-y-5 text-lg leading-relaxed text-muted">
        {locale === "ar" ? (<>
          <p>تأسست الأحمدية عام ١٩٥٤ على يد عبد اللطيف ف. الثويني ونجيب إبراهيم نجار، وهما رائدا أعمال طموحان آمنا بأن بناء المشاريع يبدأ ببناء العلاقات. ومنذ ذلك الحين واصلت الشركة نموها لتصبح من الأسماء الرائدة في الكويت في الهندسة المدنية وإنشاء المباني.</p>
          <p>ساعد الالتزام بأعلى معايير الخدمة والتسليم في المواعيد وتقدير العلاقة مع العميل والاعتزاز برأس المال البشري وثقافة الشركة على ترسيخ سمعتها المتميزة، ويشهد على ذلك سجلها في تنفيذ المشاريع السريعة ومشاريع التصميم والتطوير والبناء. وفي عام ١٩٩٤ أصبحت الشركة مساهمة مقفلة.</p>
          <p>نفّذت الأحمدية جميع الأبراج الشاهقة في الكويت، ومنها برج الحمراء أطول ناطحة سحاب خرسانية منحنية في العالم، وأبرز المجمعات التجارية والفنادق ومشاريع البنية التحتية. ومنذ عام ٢٠٢٢ تعمل الشركة في المملكة العربية السعودية، حيث تنفّذ مشاريع مثل الأفنيوز الخبر والأفنيوز الرياض، مواصلةً مسيرتها بجودة عالية وقيم متوارثة.</p>
        </>) : (<>
          <p>Ahmadiah was established in 1954 by Abdul Latif F. Al Thuwainy and Nagib Ibrahim Najjar, two ambitious entrepreneurs who believed that building projects starts with building relationships. Since then it has grown to become a leading name in Kuwait's civil engineering and building construction industry.</p>
          <p>High standards of service, commitment to timely delivery, valued client relationships and pride in its people and culture underpin its reputation, evidenced by its track record in fast-track and design, design development &amp; build (DDDB) projects. In 1994 the company became a closed shareholding company.</p>
          <p>Ahmadiah has executed all the tall towers in Kuwait, including Al Hamra Tower, the world&apos;s tallest sculpted concrete skyscraper, as well as the country&apos;s leading shopping malls, hotels and infrastructure. Since 2022 it has also operated in the Kingdom of Saudi Arabia, delivering projects such as The Avenues Khobar and The Avenues Riyadh, continuing its journey with high-end quality and the values inherited from its founders.</p>
        </>)}
      </Reveal>

      <VisionMission locale={locale} txt={txt} className="mt-24" />

      {facts.length > 0 && <Reveal as="section" className="mt-20">
        <ul className="grid gap-px border hairline bg-line sm:grid-cols-2 lg:grid-cols-4">
          {facts.map((f, i) => (
            <li key={f.id} className="bg-bg p-6 transition-colors duration-300 hover:bg-surface" style={{ "--d": `${i * 60}ms` } as React.CSSProperties}>
              <p className="font-display text-3xl text-brand sm:text-4xl" dir="ltr">{f.value}</p>
              <p className="mt-2 text-sm text-muted">{f.label}</p>
            </li>
          ))}
        </ul>
      </Reveal>}

      {milestones.length > 0 && (
        <section className="mt-28">
          <Reveal className="story-head mx-auto max-w-2xl text-center"><h2 className="font-display text-3xl sm:text-5xl">{d.sections.heritage}</h2><p className="mt-4 text-muted">{d.home.storySub}</p></Reveal>
          <div className="mt-14"><Timeline items={milestones.map((m) => ({ id: m.id, year: String(m.year), title: t2(m, "title", locale), text: t2(m, "text", locale), image: m.imagePath ?? m.imageDarkPath, imageDark: m.imageDarkPath ?? m.imagePath, icon: milestoneIcon(m.titleEn, m.icon), invertDark: !!m.imagePath && !m.imageDarkPath }))} /></div>
        </section>
      )}

      <div className="mt-28 grid gap-12 md:grid-cols-2">
        <Reveal as="section" variant="start"><h2 className="font-display text-3xl">{locale === "ar" ? "القيم" : "Values"}</h2>
          <ul className="mt-5 space-y-3 text-muted">{values.map((v) => <li key={v} className="border-s-2 border-brand ps-4 transition-[padding,color] duration-300 hover:ps-6 hover:text-ink">{v}</li>)}</ul></Reveal>
        <Reveal as="section" variant="end" delay={100}><h2 className="font-display text-3xl">{locale === "ar" ? "الثقافة" : "Culture"}</h2>
          <ul className="mt-5 grid gap-2 text-muted sm:grid-cols-2">{culture.map((v) => <li key={v} className="transition-[transform,color] duration-300 hover:translate-x-1 hover:text-ink rtl:hover:-translate-x-1">— {v}</li>)}</ul></Reveal>
      </div>

      {certs.length > 0 && (
        <section className="mt-28">
          <Reveal className="max-w-2xl"><h2 className="font-display text-3xl sm:text-5xl">{locale === "ar" ? "الشهادات والاعتمادات" : "Certifications"}</h2>
            <p className="mt-4 text-muted">{locale === "ar" ? "التزامنا بالجودة والسلامة والبيئة معتمد من جهات مستقلة." : "Our commitment to quality, safety and the environment, independently certified."}</p></Reveal>
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {certs.map((c, i) => (
              <Reveal as="li" key={c.id} delay={(i % 3) * 90}>
                <div className="card-lift flex h-full gap-5 border hairline bg-raised p-6">
                  {c.imagePath && <div className="grid h-24 w-24 shrink-0 place-items-center bg-white p-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={c.imagePath} alt="" loading="lazy" className="max-h-full max-w-full object-contain" /></div>}
                  <div className="min-w-0">
                    <h3 className="font-display text-xl leading-snug">{t2(c, "name", locale)}</h3>
                    {t2(c, "issuer", locale) && <p className="mt-1 text-sm text-brand">{t2(c, "issuer", locale)}</p>}
                    {t2(c, "desc", locale) && <p className="mt-2 text-sm text-muted">{t2(c, "desc", locale)}</p>}
                    {(c.number || c.validUntil) && <p className="mt-3 text-xs text-muted">{[c.number && `${locale === "ar" ? "رقم" : "No."} ${c.number}`, c.validUntil && `${locale === "ar" ? "ساري حتى" : "Valid until"} ${c.validUntil}`].filter(Boolean).join(" · ")}</p>}
                  </div>
                </div>
              </Reveal>
            ))}
          </ul>
        </section>
      )}

      {chairman && t2(chairman, "bio", locale).trim() && (
        <Reveal as="section" className="mt-24 max-w-3xl">
          <h2 className="font-display text-3xl">{locale === "ar" ? "كلمة رئيس مجلس الإدارة" : "Chairman's Letter"}</h2>
          <p className="mt-5 whitespace-pre-line text-muted leading-relaxed">{t2(chairman, "bio", locale)}</p>
          <p className="mt-4 font-semibold">{t2(chairman, "name", locale)}</p>
        </Reveal>
      )}

      {people.some((p) => p.group !== "CHAIRMAN") && (
        <Reveal as="section" className="mt-20 flex flex-wrap items-center justify-between gap-6 border hairline bg-surface p-8">
          <div><h2 className="font-display text-3xl">{d.nav.leadership}</h2><p className="mt-2 max-w-xl text-muted">{locale === "ar" ? "تعرّف على مجلس الإدارة والإدارة العليا ومديري الأقسام." : "Meet the board, senior management and the heads of our divisions."}</p></div>
          <Link href={`/${locale}/leadership`} className="btn">{d.nav.leadership} <span className="rtl-flip">→</span></Link>
        </Reveal>
      )}
    </div>
  );
}
