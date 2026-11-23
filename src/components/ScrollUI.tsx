"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";

/** Thin reading-progress line along the top, and a back-to-top button (with a progress ring) that slides in and out. */
export default function ScrollUI({ label }: { label: string }) {
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });
  const [show, setShow] = useState(false);

  useEffect(() => {
    const on = () => setShow(window.scrollY > 700);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <>
      <motion.div aria-hidden style={{ scaleX: smooth }} className="fixed inset-x-0 top-0 z-[45] h-[2px] origin-left bg-brand rtl:origin-right" />
      <AnimatePresence>
        {show && (
          <motion.button
            type="button" aria-label={label} title={label}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            initial={{ opacity: 0, y: 24, scale: 0.7 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.7 }}
            transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
            whileHover={{ y: -4 }} whileTap={{ scale: 0.94 }}
            className="group fixed bottom-6 end-6 z-30 grid h-12 w-12 place-items-center bg-bg/90 text-ink shadow-[0_14px_30px_-12px_rgb(0_0_0/.45)] backdrop-blur transition-colors hover:bg-brand hover:text-white"
          >
            <svg viewBox="0 0 48 48" className="absolute inset-0" aria-hidden>
              <rect x="1" y="1" width="46" height="46" fill="none" stroke="rgb(var(--line))" strokeWidth="2" className="transition-opacity duration-300 group-hover:opacity-0" />
              <motion.rect x="1" y="1" width="46" height="46" fill="none" stroke="rgb(var(--brand))" strokeWidth="2" style={{ pathLength: smooth }} className="transition-opacity duration-300 group-hover:opacity-0" />
            </svg>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="relative transition-transform duration-300 group-hover:-translate-y-0.5"><path d="M8 13V3M3 7.5L8 2.5l5 5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
