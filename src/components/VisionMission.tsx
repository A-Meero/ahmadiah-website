import Reveal from "@/components/Reveal";
import type { Locale } from "@/lib/i18n";

import type { HomeText } from "@/lib/home-settings";

/** Vision & mission: two cards side by side. All wording comes from Admin > Home page ("Vision & mission"). */
export default function VisionMission({ locale, txt, className = "" }: { locale: Locale; txt: HomeText; className?: string }) {
  const vision = txt.visionText, mission = txt.missionText;
  if (!vision.trim() && !mission.trim()) return null;
  const ar = locale === "ar";
  const cards = [
    { key: "v", title: txt.visionTitle, text: vision,
      // eye
      icon: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" },
    { key: "m", title: txt.missionTitle, text: mission,
      // target
      icon: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0z" },
  ].filter((c) => c.text.trim());

  return (
    <section className={className}>
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">{ar ? "من نحن" : "Who we are"}</p>
        <h2 className="font-display mt-3 text-3xl sm:text-5xl">{txt.vmTitle}</h2>
      </Reveal>
      <ul className={`mt-12 grid gap-6 ${cards.length > 1 ? "md:grid-cols-2" : "mx-auto max-w-2xl"}`}>
        {cards.map((c, i) => (
          <Reveal as="li" key={c.key} delay={i * 120} variant={i === 0 ? "start" : "end"}>
            <div className="card-lift group relative h-full overflow-hidden border hairline bg-raised p-8 sm:p-10">
              <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-brand transition-transform duration-500 group-hover:scale-x-100 rtl:origin-right" />
              <span className="ms-ic-light h-12 w-12 place-items-center rounded-xl border border-line bg-bg text-brand">
                <svg aria-hidden viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={c.icon} /></svg>
              </span>
              <span className="ms-ic-dark h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand to-[rgb(150_0_0)] text-white">
                <svg aria-hidden viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={c.icon} /></svg>
              </span>
              <h3 className="font-display mt-6 text-2xl sm:text-3xl">{c.title}</h3>
              <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-muted">{c.text}</p>
            </div>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
