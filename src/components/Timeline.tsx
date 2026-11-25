"use client";
import { useRef } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import MilestoneIcon, { type MilestoneIconName } from "./MilestoneIcon";

export type TimelineItem = { id: string; year: string; title: string; text: string; image?: string | null; imageDark?: string | null; icon?: MilestoneIconName; /** only a light-mode picture: show it inverted (white) in dark mode */ invertDark?: boolean };

/**
 * Vertical timeline. On desktop the entries alternate either side of a centre line that
 * draws itself as you scroll; on mobile it collapses to a single column.
 */
export default function Timeline({ items }: { items: TimelineItem[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });

  return (
    <ol ref={ref} className="relative mx-auto max-w-5xl py-4">
      {/* track + animated fill */}
      <span aria-hidden className="absolute inset-y-0 start-[11px] w-px bg-line md:start-1/2 md:-translate-x-1/2 rtl:md:translate-x-1/2" />
      <motion.span aria-hidden style={{ scaleY: fill }} className="absolute inset-y-0 start-[11px] w-px origin-top bg-brand md:start-1/2 md:-translate-x-1/2 rtl:md:translate-x-1/2" />

      {items.map((m, i) => {
        const left = i % 2 === 0; // desktop: even entries on the start side
        return (
          <li key={m.id} suppressHydrationWarning className="tl-item relative grid grid-cols-[24px_1fr] gap-x-6 gap-y-6 pb-16 last:pb-0 md:grid-cols-2 md:items-center md:gap-x-0">
            <span aria-hidden className="tl-dot absolute start-0 top-1.5 z-10 h-6 w-6 rounded-full border-2 border-brand md:start-1/2 md:-translate-x-1/2 rtl:md:translate-x-1/2" />
            <div
              suppressHydrationWarning data-reveal={left ? "start" : "end"}
              className={`tl-card col-start-2 md:row-start-1 ${left ? "md:col-start-1 md:pe-16 md:text-end" : "md:col-start-2 md:ps-16"}`}
            >
              <div className={`flex items-center gap-4 ${left ? "md:flex-row-reverse" : ""}`}>
                <MilestoneIcon name={m.icon ?? "star"} />
                <p className="yr font-display text-5xl leading-none text-brand sm:text-6xl">{m.year}</p>
              </div>
              <h3 className="mt-3 text-lg font-semibold">{m.title}</h3>
              {m.text && <p className="mt-2 text-muted leading-relaxed">{m.text}</p>}
            </div>
            {m.image && (
              <div
                suppressHydrationWarning data-reveal={left ? "end" : "start"} style={{ "--d": "140ms" } as React.CSSProperties}
                className={`col-start-2 md:row-start-1 ${left ? "md:col-start-2 md:ps-16" : "md:col-start-1 md:pe-16"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.image} alt="" loading="lazy" className={`tl-img ${m.imageDark && m.imageDark !== m.image ? "tl-light" : ""} ${m.invertDark ? "tl-invert" : ""} max-h-56 w-auto max-w-full object-contain drop-shadow-[0_18px_24px_rgb(0_0_0/.18)] ${left ? "md:me-auto" : "md:ms-auto"}`} />
                {m.imageDark && m.imageDark !== m.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.imageDark} alt="" loading="lazy" className={`tl-img tl-dark max-h-56 w-auto max-w-full object-contain drop-shadow-[0_18px_24px_rgb(0_0_0/.18)] ${left ? "md:me-auto" : "md:ms-auto"}`} />
                )}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
