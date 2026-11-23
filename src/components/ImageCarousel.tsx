"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";

export type CarouselImage = { src: string; alt: string };
type Labels = { prev: string; next: string; slide: string; expand: string; close: string };

/**
 * Centred picture viewer: the current picture sits in the middle, the previous and next pictures
 * peek in from the sides (partly cut off, faded, under a black cover). Arrows, click on a side picture,
 * swipe / drag, keyboard arrows, and a full-screen mode. Works left-to-right and right-to-left.
 */
export default function ImageCarousel({ images, labels }: { images: CarouselImage[]; labels: Labels }) {
  const n = images.length;
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const [rtl, setRtl] = useState(false);
  const drag = useRef<{ x: number; dx: number; id: number } | null>(null);
  const [dx, setDx] = useState(0);

  useEffect(() => { setRtl(document.documentElement.dir === "rtl"); }, []);
  const go = useCallback((d: number) => setI((v) => (v + d + n) % n), [n]);

  // full screen: lock page scroll, Escape closes
  useEffect(() => {
    if (!full) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const s = document.documentElement.dir === "rtl" ? -1 : 1;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
      else if (e.key === "ArrowRight") go(s);
      else if (e.key === "ArrowLeft") go(-s);
    };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [full, go]);

  if (n === 0) return null;
  const sign = rtl ? -1 : 1; // "next" sits on the right in English, on the left in Arabic

  /** shortest signed distance from the current picture, so the strip wraps around */
  const offset = (k: number) => {
    let o = k - i;
    if (o > n / 2) o -= n;
    if (o < -n / 2) o += n;
    return o;
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (full) return; // full screen has its own window-level keys
    if (e.key === "ArrowRight") { e.preventDefault(); go(sign); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(-sign); }
  };
  const down = (e: React.PointerEvent) => { if (n > 1 && e.button === 0) drag.current = { x: e.clientX, dx: 0, id: e.pointerId }; };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || d.id !== e.pointerId) return;
    d.dx = e.clientX - d.x;
    if (Math.abs(d.dx) > 6) { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); setDx(d.dx); }
  };
  const up = () => {
    const d = drag.current; drag.current = null; setDx(0);
    if (d && Math.abs(d.dx) > 60) go(d.dx < 0 ? sign : -sign);
  };

  const arrow = "grid h-12 w-12 place-items-center rounded-full border border-white/25 bg-black/45 text-lg text-white backdrop-blur transition-[background-color,transform] duration-300 hover:scale-105 hover:bg-brand focus-visible:bg-brand";

  // the same view is used inline and, in full-screen mode, portalled to <body> (a transformed ancestor would trap position:fixed)
  const view = (full: boolean) => (
    <div
      role="region" aria-roledescription="carousel" aria-label={labels.slide} tabIndex={0} onKeyDown={onKey}
      className={full ? "fixed inset-0 z-[80] flex flex-col bg-black/95 p-3 outline-none backdrop-blur-sm sm:p-8" : "relative outline-none focus-visible:ring-2 focus-visible:ring-brand"}>
      <div
        className={`ic-stage relative w-full touch-pan-y select-none overflow-hidden bg-[#0b0b0c] ${full ? "flex-1" : "aspect-[4/3] sm:aspect-[16/9] lg:aspect-[2/1]"}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {images.map((im, k) => {
          const o = offset(k);
          const a = Math.abs(o);
          if (a > 2) return null; // only the current picture and its neighbours are mounted
          const shift = o * 88 * sign;                      // % of the slide's own width
          const live = dx && a <= 1 ? `${dx}px` : "0px";    // follow the finger while dragging
          return (
            <figure
              key={im.src + k}
              aria-hidden={o !== 0}
              onClick={() => { if (o !== 0 && !dx) go(o); }}
              className={`ic-slide absolute inset-y-0 m-0 overflow-hidden ${o === 0 ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
              style={{
                transform: `translateX(calc(${shift}% + ${live})) scale(${o === 0 ? 1 : 0.8})`,
                opacity: a === 0 ? 1 : a === 1 ? 0.7 : 0,
                zIndex: 10 - a,
                transition: dx ? "none" : undefined,
              }}>
              {/* blurred copy fills the frame so tall / wide photos are never awkwardly cropped */}
              <Image src={im.src} alt="" fill aria-hidden sizes="40vw" quality={30} draggable={false} className="scale-110 object-cover opacity-60 blur-2xl" />
              <Image src={im.src} alt={o === 0 ? im.alt : ""} fill priority={k === 0} draggable={false}
                sizes={full ? "90vw" : "(min-width:1024px) 60vw, 80vw"} quality={80} className="object-contain" />
              {/* black cover on the side pictures */}
              <span aria-hidden className="ic-cover pointer-events-none absolute inset-0 bg-black" style={{ opacity: o === 0 ? 0 : 0.55 }} />
            </figure>
          );
        })}

        {/* soft fade at both edges */}
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-20 w-[8%] bg-gradient-to-r from-black/70 to-transparent" />
        <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-20 w-[8%] bg-gradient-to-l from-black/70 to-transparent" />

        {n > 1 && (<>
          <button type="button" onClick={() => go(-sign)} aria-label={rtl ? labels.next : labels.prev} className={`${arrow} absolute left-3 top-1/2 z-30 -translate-y-1/2 sm:left-5`}>←</button>
          <button type="button" onClick={() => go(sign)} aria-label={rtl ? labels.prev : labels.next} className={`${arrow} absolute right-3 top-1/2 z-30 -translate-y-1/2 sm:right-5`}>→</button>
        </>)}
        <button type="button" onClick={() => setFull((v) => !v)} aria-label={full ? labels.close : labels.expand}
          className="absolute end-3 top-3 z-30 grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur transition-colors hover:bg-brand sm:end-5 sm:top-5">
          {full
            ? <span className="text-xl leading-none">×</span>
            : <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M6 1H1v5M10 1h5v5M6 15H1v-5M10 15h5v-5" /></svg>}
        </button>
      </div>

      <div className={`mt-4 flex items-center gap-5 ${full ? "text-white" : ""}`}>
        <p className="shrink-0 font-display text-lg tabular-nums" aria-live="polite">
          {String(i + 1).padStart(2, "0")}<span className={full ? "text-white/50" : "text-muted"}> / {String(n).padStart(2, "0")}</span>
        </p>
        {n > 1 && (
          <ol className="flex flex-1 gap-1.5">
            {images.map((_, k) => (
              <li key={k} className="flex-1">
                <button type="button" onClick={() => setI(k)} aria-label={`${labels.slide} ${k + 1}`} aria-current={k === i ? "true" : undefined}
                  className="group block w-full py-2">
                  <span className={`block h-[3px] transition-colors duration-300 ${k === i ? "bg-brand" : full ? "bg-white/25 group-hover:bg-white/60" : "bg-line group-hover:bg-muted"}`} />
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );

  return <>{view(false)}{full && createPortal(view(true), document.body)}</>;
}
