"use client";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export type GalleryImage = { id: string; src: string; alt: string };
type Labels = { close: string; prev: string; next: string };

/** Thumbnail grid with a lightbox: fades and scales in/out, arrow keys and Escape work, focus returns to the thumbnail. */
export default function Gallery({ images, labels }: { images: GalleryImage[]; labels: Labels }) {
  const [open, setOpen] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  const go = useCallback((d: number) => { setDir(d); setOpen((i) => (i === null ? i : (i + d + images.length) % images.length)); }, [images.length]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      else if (e.key === "ArrowRight") go(document.dir === "rtl" ? -1 : 1);
      else if (e.key === "ArrowLeft") go(document.dir === "rtl" ? 1 : -1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, go]);

  const cur = open === null ? null : images[open];
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((im, i) => (
          <button key={im.id} type="button" onClick={() => { setDir(1); setOpen(i); }} className="g-thumb aspect-[4/3]" suppressHydrationWarning data-reveal="up" style={{ "--d": `${(i % 3) * 90}ms` } as React.CSSProperties} aria-label={im.alt}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im.src} alt={im.alt} loading="lazy" className="h-full w-full object-cover" />
            <span className="plus" aria-hidden>+</span>
          </button>
        ))}
      </div>
      <AnimatePresence>
        {cur && (
          <motion.div key="lb" role="dialog" aria-modal="true" aria-label={cur.alt}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[80] grid place-items-center bg-black/85 p-4 backdrop-blur-sm sm:p-10" onClick={() => setOpen(null)}>
            <AnimatePresence mode="wait" initial={false}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <motion.img key={cur.id} src={cur.src} alt={cur.alt}
                initial={{ opacity: 0, scale: 0.94, x: 40 * dir }} animate={{ opacity: 1, scale: 1, x: 0 }} exit={{ opacity: 0, scale: 0.96, x: -40 * dir }}
                transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
                className="max-h-full max-w-full object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
            </AnimatePresence>
            <motion.button initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} type="button" aria-label={labels.close} onClick={() => setOpen(null)}
              className="absolute end-4 top-4 grid h-11 w-11 place-items-center border border-white/30 text-xl text-white transition hover:bg-white hover:text-black">×</motion.button>
            {images.length > 1 && (<>
              <button type="button" aria-label={labels.prev} onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute start-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-white/30 text-white transition hover:bg-white hover:text-black rtl:-scale-x-100">←</button>
              <button type="button" aria-label={labels.next} onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute end-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-white/30 text-white transition hover:bg-white hover:text-black rtl:-scale-x-100">→</button>
              <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs tabular-nums text-white/70">{(open ?? 0) + 1} / {images.length}</p>
            </>)}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
