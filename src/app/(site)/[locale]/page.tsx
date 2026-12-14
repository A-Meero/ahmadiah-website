import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isLocale, t2, tr } from "@/lib/i18n";
import Hero from "@/components/Hero";
import HeroCover from "@/components/HeroCover";
import ScaleSection from "@/components/ScaleSection";
import LeaderBand from "@/components/LeaderBand";
import ProjectsShowcase from "@/components/ProjectsShowcase";
import ShowcaseReveal from "@/components/ShowcaseReveal";
import { getHomeSettings, homeText, uiLabels } from "@/lib/home-settings";
import { getHomeData, homeProjectSelect } from "@/lib/home-data";
import Reveal from "@/components/Reveal";
import Timeline from "@/components/Timeline";
import VisionMission from "@/components/VisionMission";
import { milestoneIcon } from "@/components/MilestoneIcon";
import CountUp from "@/components/CountUp";
import { getFigures, splitNumber } from "@/lib/figures";
import ClientMark from "@/components/ClientMark";
import { getLogo } from "@/components/Logo";
import fs from "node:fs";
import "./glass-home.css";
import path from "node:path";

// Served from the page cache (see the locale layout); any admin save refreshes it, so the hero mode / text chosen
// in Admin > Home page shows up straight away.
export const revalidate = 60;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = tr(locale);

  const [settings, { projects, milestones, subs, clients, cats, divisions, leaders }] = await Promise.all([getHomeSettings(), getHomeData()]);

  // Wording: built-in text, with whatever was changed in Admin > Home page on top
  const txt = homeText(locale, settings);
  const ui = uiLabels(locale);

  // Hero cover pictures, in the order chosen in Admin > Home page.
  // Nothing chosen: the featured projects that have a cover (up to 5), else the first project with a cover.
  let heroSlides: typeof projects = [];
  if (settings.mode === "cover") {
    if (settings.projectIds.length) {
      const picked = await db.project.findMany({ where: { id: { in: settings.projectIds }, status: "PUBLISHED", coverPath: { not: null } }, select: homeProjectSelect });
      heroSlides = settings.projectIds.map((id) => picked.find((r) => r.id === id)).filter((r): r is NonNullable<typeof r> => !!r);
    }
    if (!heroSlides.length) heroSlides = projects.filter((p) => p.featured && p.coverPath).slice(0, 5);
    if (!heroSlides.length) heroSlides = projects.filter((p) => p.coverPath).slice(0, 1);
  }

  const notes = locale === "ar"
    ? ["تأسست عام ١٩٥٤", "أعمال مدنية وصناعية", "شركات تابعة وشقيقة تضيف قيمة لخدماتنا"]
    : ["Established in 1954", "Civil and industrial construction", "Subsidiaries and sister companies that add value to our services"];

  // numbers strip: Admin → Key figures (ticked "Show on the Home page"), first four
  const stats = (await getFigures("home", locale)).slice(0, 4);

  // two marquee rows (opposite directions); each row is repeated until it is wide enough to loop seamlessly
  const fill = <T,>(a: T[]) => (a.length && a.length < 14 ? Array.from({ length: Math.ceil(14 / a.length) }, () => a).flat() : a);
  const rowA = fill(clients.filter((_, i) => i % 2 === 0));
  const rowB = fill(clients.filter((_, i) => i % 2 === 1));
  // optional: public/models/hero-building.glb replaces the built-in tower scene
  const heroModel = settings.modelPath ?? (() => { try { return fs.existsSync(path.join(process.cwd(), "public", "models", "hero-building.glb")) ? "/models/hero-building.glb" : undefined; } catch { return undefined; } })();
  const arrow = <span className="arr" aria-hidden>→</span>;

  return (
    <div className="glass-home">
      {settings.mode === "cover" ? (
        <HeroCover
          copy={{ eyebrow: txt.heroEyebrow, title: txt.heroTitle, sub: txt.heroSub, cta: txt.heroCta, cta2: txt.heroCta2, scroll: d.hero.scroll, project: ui.project, slide: ui.slide, ctaHref: `/${locale}/projects`, cta2Href: `/${locale}/contact` }}
          slides={heroSlides.map((p) => ({ src: p.coverPath!, title: t2(p, "title", locale), href: `/${locale}/projects/${p.slug}` }))} />
      ) : (
        <Hero copy={{ ...d.hero, eyebrow: txt.heroEyebrow, title: txt.heroTitle, sub: txt.heroSub, cta: txt.heroCta, ctaHref: `/${locale}/projects`, notes, model: heroModel, logo: await getLogo("full", locale) }} />
      )}

      {/* numbers */}
      {stats.length > 0 && <section className="home-stats border-y hairline bg-surface">
        <ul className={`container-x grid grid-cols-2 ${["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4"][stats.length]}`}>
          {stats.map((s, i) => { const num = splitNumber(s.value); return (
            <Reveal as="li" key={s.id} delay={i * 90} className="border-b hairline lg:border-b-0 lg:border-s lg:first:border-s-0">
              <div className="stat-card px-2 py-10 text-center">
                <p className="font-display text-5xl sm:text-6xl"><span className="num" dir="ltr">{num ? <CountUp to={num.n} prefix={num.prefix} suffix={num.suffix} locale={locale} /> : s.value}</span></p>
                <p className="lbl mt-2 text-sm">{s.label}</p>
              </div>
            </Reveal>
          );})}
        </ul>
      </section>}

      {/* about */}
      <section className="no-pattern container-x grid gap-10 py-28 md:grid-cols-12">
        <Reveal variant="start" className="md:col-span-5">
          <p className="eyebrow">{txt.heroEyebrow}</p>
          <h2 className="font-display mt-3 text-3xl sm:text-5xl">{txt.aboutTitle}</h2>
        </Reveal>
        <Reveal variant="end" delay={120} className="md:col-span-7 text-lg leading-relaxed text-muted">
          <p className="whitespace-pre-line">{txt.aboutText}</p>
          <div className="mt-8"><Link href={`/${locale}/about`} className="btn btn-ghost link-arrow"><span className="lbl">{d.common.readMore}</span> {arrow}</Link></div>
        </Reveal>
      </section>

      {/* vision & mission */}
      <div className="vm-band"><VisionMission locale={locale} txt={txt} className="container-x pb-28" /></div>

      {/* projects: category tabs + image-led cards (replaces the old "featured" grid) */}
      <ScaleSection id="projects" className="projects-band flex min-h-[100svh] items-center bg-surface py-24">
        <div className="container-x">
          <ShowcaseReveal>
            <p className="eyebrow">{txt.projectsEyebrow}</p>
            <h2 className="section-title mt-4">{txt.projectsTitle}</h2>
          </ShowcaseReveal>
          <ProjectsShowcase locale={locale} tabs={(divisions.length > 0 ? divisions : cats).map((k) => ({ slug: k.slug, nameEn: k.nameEn, nameAr: k.nameAr }))}
            labels={{ all: ui.all, viewAll: txt.projectsViewAll, none: ui.none }}
            projects={projects.map((p) => ({ id: p.id, slug: p.slug, titleEn: p.titleEn, titleAr: p.titleAr, locationEn: p.locationEn, locationAr: p.locationAr, coverPath: p.coverPath, groupSlug: (divisions.length > 0 ? p.category?.division?.slug : p.category?.slug) ?? null, category: p.category ? { nameEn: p.category.nameEn, nameAr: p.category.nameAr } : null }))} />
        </div>
      </ScaleSection>

      {/* sectors: the company's divisions, each with its categories */}
      {(divisions.length > 0 || cats.length > 0) && (
        <section className="sectors-band bg-[#141517] text-[#eeece7] [&_.text-muted]:text-white/60">
          <div className="container-x py-24">
            <div className="sectors-panel">
            <Reveal><h2 className="font-display text-3xl sm:text-5xl">{d.home.sectors}</h2></Reveal>
            <Reveal delay={80}><p className="mt-4 max-w-xl text-muted">{d.home.sectorsSub}</p></Reveal>
            <ul className="mt-12 border-t border-white/15">
              {(divisions.length > 0
                ? divisions.map((x) => ({ id: x.id, href: `/${locale}/projects?division=${x.slug}`, name: t2(x, "name", locale), sub: x.categories.map((c) => t2(c, "name", locale)).join(" · "), count: x.categories.reduce((n, c) => n + c._count.projects, 0) }))
                : cats.map((c) => ({ id: c.id, href: `/${locale}/projects?category=${c.slug}`, name: t2(c, "name", locale), sub: "", count: c._count.projects }))
              ).map((c, i) => (
                <Reveal as="li" key={c.id} delay={Math.min(i, 6) * 60} className="border-b border-white/15">
                  <Link href={c.href} className="link-arrow group flex items-baseline gap-5 py-5 transition-[padding] duration-300 hover:ps-4">
                    <span className="w-8 shrink-0 text-xs tabular-nums text-white/50">{String(i + 1).padStart(2, "0")}</span>
                    <span className="flex-1"><span className="font-display block text-2xl transition-colors group-hover:text-[rgb(255_90_90)] sm:text-3xl">{c.name}</span>{c.sub && <span className="mt-1 block text-sm text-white/50">{c.sub}</span>}</span>
                    {c.count > 0 && <span className="text-sm text-white/50">{c.count}</span>}
                    <span className="arr text-xl text-white/50" aria-hidden>→</span>
                  </Link>
                </Reveal>
              ))}
            </ul>
            </div>
          </div>
        </section>
      )}

      {/* leadership */}
      {leaders.length > 0 && (
        <section className="leaders-band py-28">
          <div className="container-x">
            <Reveal className="flex items-end justify-between gap-4">
              <h2 className="font-display text-3xl sm:text-5xl">{d.nav.leadership}</h2>
              <Link href={`/${locale}/leadership`} className="link-arrow u-link text-sm font-semibold text-brand">{d.common.viewAll} {arrow}</Link>
            </Reveal>
            <ul className="mt-12 grid gap-x-8 gap-y-10 lg:grid-cols-2">
              {leaders.slice(0, 4).map((p, i) => <Reveal as="li" key={p.id} delay={(i % 2) * 120}><LeaderBand p={p} locale={locale} href={`/${locale}/leadership`} /></Reveal>)}
            </ul>
          </div>
        </section>
      )}

      {/* group companies */}
      {subs.length > 0 && (
        <section className="subs-band py-28">
          <div className="container-x">
            <Reveal className="flex items-end justify-between gap-4">
              <h2 className="font-display text-3xl sm:text-5xl">{d.sections.divisions}</h2>
              <Link href={`/${locale}/subsidiaries`} className="link-arrow u-link text-sm font-semibold text-brand">{d.common.viewAll} {arrow}</Link>
            </Reveal>
            <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {subs.map((s, i) => {
                // first gallery picture (falls back to the main picture, then to a house photo), shown softly blurred under the logo
                const cover = s.images[0]?.path ?? s.imagePath ?? "/brand/admin/login-bg.webp";
                const name = t2(s, "name", locale);
                return (
                  <Reveal as="li" key={s.id} delay={(i % 3) * 100}>
                    <Link href={`/${locale}/subsidiaries/${s.slug}`} className="company-tile group">
                      <Image src={cover} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" quality={60} className="company-tile__bg" />
                      <span className="company-tile__shade" aria-hidden />
                      <span className="company-tile__logo"><ClientMark name={name} src={s.logoPath} size={72} /></span>
                      <span className="company-tile__text">
                        <span className="company-tile__name">{name}</span>
                        <span className="company-tile__desc">{t2(s, "desc", locale)}</span>
                        <span className="company-tile__line" aria-hidden />
                      </span>
                    </Link>
                  </Reveal>);
              })}
            </ul>
          </div>
        </section>
      )}

      {/* our story: timeline */}
      {milestones.length > 0 && (
        <section id="story" className="bg-surface border-y hairline py-28">
          <div className="container-x">
            <Reveal className="story-head mx-auto max-w-2xl text-center">
              <p className="eyebrow">{d.hero.eyebrow}</p>
              <h2 className="font-display mt-3 text-3xl sm:text-5xl">{d.sections.heritage}</h2>
              <p className="mt-4 text-muted">{d.home.storySub}</p>
            </Reveal>
            <div className="mt-16">
              <Timeline items={milestones.map((m) => ({ id: m.id, year: String(m.year), title: t2(m, "title", locale), text: t2(m, "text", locale), image: m.imagePath ?? m.imageDarkPath, imageDark: m.imageDarkPath ?? m.imagePath, icon: milestoneIcon(m.titleEn, m.icon), invertDark: !!m.imagePath && !m.imageDarkPath }))} />
            </div>
          </div>
        </section>
      )}

      {/* clients marquee */}
      {clients.length > 0 && (
        <section className="gradient-band border-y hairline bg-surface py-20">
          <div className="container-x">
            <Reveal className="flex items-end justify-between gap-4">
              <h2 className="font-display text-3xl sm:text-5xl">{d.sections.clients}</h2>
              <Link href={`/${locale}/clients`} className="link-arrow u-link text-sm font-semibold text-brand">{d.common.viewAll} {arrow}</Link>
            </Reveal>
          </div>
          <div className="mt-8" aria-label={d.sections.clients}>
            {[{ items: rowA, rev: false, dur: "100s" }, { items: rowB, rev: true, dur: "110s" }].map((row, ri) => row.items.length > 0 && (
              <div key={ri} className="marquee overflow-hidden pb-14 pt-6 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
                <ul className={`marquee-track ${row.rev ? "rev" : ""}`} style={{ "--dur": row.dur } as React.CSSProperties}>
                  {[...row.items, ...row.items].map((c, i) => (
                    <li key={`${c.id}-${i}`} aria-hidden={i >= row.items.length} className="px-5">
                      <Link href={`/${locale}/clients/${c.slug}`} tabIndex={i >= row.items.length ? -1 : undefined} className="logo-tile" data-name={t2(c, "name", locale)} title={t2(c, "name", locale)}>
                        <ClientMark name={t2(c, "name", locale)} src={c.logoPath} size={60} />
                        <span className="sr-only">{t2(c, "name", locale)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* call to action */}
      <section className="cta-classic relative overflow-hidden bg-brand py-24 sm:py-32">
        <div aria-hidden className="absolute inset-0 opacity-[.12]" style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "56px 56px" }} />
        <div className="container-x relative">
          <Reveal variant="zoom" className="relative mx-auto grid max-w-5xl gap-10 bg-white p-8 text-[#141517] shadow-[0_40px_80px_-30px_rgb(0_0_0/.6)] sm:p-14 md:grid-cols-12 md:items-center">
            <span aria-hidden className="absolute -start-3 -top-3 h-14 w-14 border-s-4 border-t-4 border-solid border-[#141517]" />
            <span aria-hidden className="absolute -bottom-3 -end-3 h-14 w-14 border-b-4 border-e-4 border-solid border-[#141517]" />
            <div className="md:col-span-7">
              <p className="eyebrow">{txt.heroEyebrow}</p>
              <h2 className="font-display mt-3 text-3xl leading-tight sm:text-5xl">{txt.ctaTitle}</h2>
              <p className="mt-4 max-w-md text-[#55565b]">{txt.ctaSub}</p>
            </div>
            <div className="flex flex-col gap-3 md:col-span-5">
              <Link href={`/${locale}/contact`} className="btn !py-4"><span className="lbl">{d.nav.enquire}</span> {arrow}</Link>
              <Link href={`/${locale}/projects`} className="btn btn-line-dark !py-4"><span className="lbl">{d.home.viewProjects}</span> {arrow}</Link>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
