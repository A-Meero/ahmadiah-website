"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";

export type CarouselImage = { src: string; alt: string };
type Labels = { prev: string; next: string; slide: string; expand: string; close: string };

/**
 * Centred picture viewer on a transparent background: the current picture sits large in the middle with
 * rounded corners, the previous and next pictures peek in from the sides, smaller and see-through.
 * Small dots sit inside the bottom of the picture. Arrows (on hover), click a side picture, swipe / drag,
 * keyboard arrows, and a full-screen mode. Works left-to-right and right-to-left.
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

  const ctl = "grid place-items-center rounded-full bg-white/85 text-[#141517] shadow-[0_6px_20px_-6px_rgb(0_0_0/.35)] backdrop-blur transition-[background-color,color,transform,opacity] duration-300 hover:scale-105 hover:bg-brand hover:text-white focus-visible:bg-brand focus-visible:text-white";

  // the same view is used inline and, in full-screen mode, portalled to <body> (a transformed ancestor would trap position:fixed)
  const view = (full: boolean) => (
    <div
      role="region" aria-roledescription="carousel" aria-label={labels.slide} tabIndex={0} onKeyDown={onKey}
      className={`ic ${full ? "ic-full fixed inset-0 z-[80] flex flex-col bg-black/90 p-3 outline-none backdrop-blur-md sm:p-8" : "relative outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-4 focus-visible:ring-offset-bg"}`}>
      <div
        className={`ic-stage relative w-full touch-pan-y select-none overflow-hidden ${full ? "flex-1" : "aspect-[4/3] sm:aspect-[2/1] lg:aspect-[5/2]"}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {images.map((im, k) => {
          const o = offset(k);
          const a = Math.abs(o);
          if (a > 2) return null; // only the current picture and its neighbours are mounted
          const shift = o * 96 * sign;                      // % of the slide's own width
          const live = dx && a <= 1 ? `${dx}px` : "0px";    // follow the finger while dragging
          return (
            <figure
              key={im.src + k}
              aria-hidden={o !== 0}
              onClick={() => { if (o !== 0 && !dx) go(o); }}
              className={`ic-slide absolute inset-y-0 m-0 overflow-hidden ${full ? "" : "rounded-2xl bg-surface"} ${o === 0 ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
              style={{
                transform: `translateX(calc(${shift}% + ${live})) scale(${o === 0 ? 1 : 0.8})`,
                opacity: a === 0 ? 1 : a === 1 ? 0.45 : 0,
                zIndex: 10 - a,
                transition: dx ? "none" : undefined,
              }}>
              <Image src={im.src} alt={o === 0 ? im.alt : ""} fill loading={a <= 1 ? "eager" : "lazy"} draggable={false}
                sizes={full ? "92vw" : "(min-width:640px) 60vw, 80vw"} quality={75}
                className={full ? "object-contain" : "object-cover"} />
            </figure>
          );
        })}

        {n > 1 && (<>
          <button type="button" onClick={() => go(-sign)} aria-label={rtl ? labels.next : labels.prev}
            className={`${ctl} ic-arrow absolute top-1/2 z-30 h-11 w-11 -translate-y-1/2 ${full ? "left-2" : "left-[calc(20%+.75rem)] max-sm:left-[calc(10%+.5rem)]"}`}>←</button>
          <button type="button" onClick={() => go(sign)} aria-label={rtl ? labels.prev : labels.next}
            className={`${ctl} ic-arrow absolute top-1/2 z-30 h-11 w-11 -translate-y-1/2 ${full ? "right-2" : "right-[calc(20%+.75rem)] max-sm:right-[calc(10%+.5rem)]"}`}>→</button>
        </>)}
        <button type="button" onClick={() => setFull((v) => !v)} aria-label={full ? labels.close : labels.expand}
          className={`${ctl} absolute top-3 z-30 h-9 w-9 ${full ? "end-2" : "ic-arrow end-[calc(20%+.75rem)] max-sm:end-[calc(10%+.5rem)]"}`}>
          {full
            ? <span className="text-xl leading-none">×</span>
            : <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M6 1H1v5M10 1h5v5M6 15H1v-5M10 15h5v-5" /></svg>}
        </button>

        {/* small dots, inside the bottom of the current picture */}
        {n > 1 && (
          <ol className="absolute inset-x-[20%] bottom-3 z-30 flex flex-wrap justify-center gap-1 max-sm:inset-x-[10%] sm:bottom-4">
            {images.map((_, k) => (
              <li key={k}>
                <button type="button" onClick={() => setI(k)} aria-label={`${labels.slide} ${k + 1}`} aria-current={k === i ? "true" : undefined}
                  className="group grid h-4 place-items-center px-0.5">
                  <span className={`block h-1.5 rounded-full shadow-[0_0_4px_rgb(0_0_0/.4)] transition-[width,background-color] duration-300 ${k === i ? "w-5 bg-white" : "w-1.5 bg-white/55 group-hover:bg-white/90"}`} />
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
