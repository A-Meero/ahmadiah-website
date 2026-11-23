"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";

type Img = { src: string; alt: string };
const AUTO = 5500;

/**
 * Picture slideshow for a subsidiary: slides glide + fade in with a slow zoom, arrows, swipe/drag, keyboard,
 * thumbnails, progress line. Pauses while hovered or focused. Works left-to-right and right-to-left.
 */
export default function SubsidiaryCarousel({ images, labels }: { images: Img[]; labels: { prev: string; next: string; slide: string } }) {
  const n = images.length;
  const [[i, dir], set] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  const go = useCallback((to: number, d: number) => set([((to % n) + n) % n, d]), [n]);

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setTimeout(() => go(i + 1, 1), AUTO);
    return () => clearTimeout(t);
  }, [i, n, paused, go]);

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? "9%" : "-9%", opacity: 0, scale: 1.08 }),
    center: { x: "0%", opacity: 1, scale: 1 },
    exit: (d: number) => ({ x: d > 0 ? "-9%" : "9%", opacity: 0, scale: 1 }),
  };
  const arrow = "absolute top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center bg-black/40 text-white backdrop-blur transition-colors hover:bg-brand focus-visible:bg-brand";

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(i + (document.dir === "rtl" ? -1 : 1), document.dir === "rtl" ? -1 : 1); if (e.key === "ArrowLeft") go(i + (document.dir === "rtl" ? 1 : -1), document.dir === "rtl" ? 1 : -1); }}
      role="region" aria-roledescription="carousel" tabIndex={0} className="outline-none focus-visible:ring-2 focus-visible:ring-brand">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface sm:aspect-[16/9]">
        <AnimatePresence initial={false} custom={dir}>
          <motion.div key={i} custom={dir} variants={variants} initial="enter" animate="center" exit="exit"
            transition={{ x: { duration: 0.9, ease: [0.22, 0.7, 0.2, 1] }, opacity: { duration: 0.8 }, scale: { duration: 5.5, ease: "linear" } }}
            drag={n > 1 ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
            onDragEnd={(_, info) => { if (info.offset.x < -70) go(i + 1, 1); else if (info.offset.x > 70) go(i - 1, -1); }}
            className="absolute inset-0 cursor-grab active:cursor-grabbing">
            <Image src={images[i].src} alt={images[i].alt} fill priority={i === 0} sizes="(min-width:1024px) 66vw, 100vw" quality={78} draggable={false} className="select-none object-cover" />
          </motion.div>
        </AnimatePresence>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/50 to-transparent" />
        {n > 1 && (<>
          <button type="button" onClick={() => go(i - 1, -1)} aria-label={labels.prev} className={`${arrow} start-4`}><span className="rtl-flip">←</span></button>
          <button type="button" onClick={() => go(i + 1, 1)} aria-label={labels.next} className={`${arrow} end-4`}><span className="rtl-flip">→</span></button>
          <p className="absolute bottom-4 end-5 z-10 text-xs tabular-nums tracking-widest text-white/90" aria-live="polite">{String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</p>
          <div className="absolute inset-x-0 bottom-0 z-10 h-[3px] bg-white/25">
            <span key={i} className="hero-dot-fill absolute inset-0 bg-brand" style={{ animationDuration: `${AUTO}ms`, animationPlayState: paused ? "paused" : "running" }} />
          </div>
        </>)}
      </div>
      {n > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((im, k) => (
            <li key={im.src + k} className="shrink-0">
              <button type="button" onClick={() => go(k, k > i ? 1 : -1)} aria-label={`${labels.slide} ${k + 1}`} aria-current={k === i ? "true" : undefined}
                className={`relative block h-16 w-24 overflow-hidden transition-all duration-300 ${k === i ? "opacity-100 ring-2 ring-brand" : "opacity-55 hover:opacity-100"}`}>
                <Image src={im.src} alt="" fill sizes="96px" quality={50} className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
