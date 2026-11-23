"use client";
import { reduceMotion } from "@/lib/motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";

const BuildingScene = dynamic(() => import("./BuildingScene"), { ssr: false });

type Copy = { eyebrow: string; title: string; sub: string; cta: string; scroll: string; drag: string; ctaHref: string; notes: string[]; model?: string; logo: { light: string; dark: string } };

function webglOK() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

export default function Hero({ copy }: { copy: Copy }) {
  const section = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [mode, setMode] = useState<"poster" | "3d">("poster");
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);
  const [touched, setTouched] = useState(false);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });

  useEffect(() => {
    const reduce = reduceMotion();
    if (!reduce && webglOK()) setMode("3d");
    const read = () => setDark(document.documentElement.getAttribute("data-theme") === "dark");
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (v) => { progress.current = v; });

  // Pause rendering when the hero is off-screen.
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!section.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" });
    io.observe(section.current);
    return () => io.disconnect();
  }, []);

  const textOpacity = useTransform(scrollYProgress, [0, 0.18], [1, 0]);
  const textY = useTransform(scrollYProgress, [0, 0.18], [0, -40]);
  const n0 = useTransform(scrollYProgress, [0.2, 0.3, 0.45, 0.55], [0, 1, 1, 0]);
  const n1 = useTransform(scrollYProgress, [0.5, 0.6, 0.75, 0.85], [0, 1, 1, 0]);
  const n2 = useTransform(scrollYProgress, [0.8, 0.9, 1], [0, 1, 1]);
  const noteOps = [n0, n1, n2];

  return (
    <div ref={section} className="relative h-[320vh]">
      <div className="sticky top-0 h-screen overflow-hidden bg-gradient-to-b from-surface to-bg">
        {/* fine architectural grid */}
        <div className="absolute inset-0 opacity-[.07]" style={{ backgroundImage: "linear-gradient(rgb(var(--ink)) 1px,transparent 1px),linear-gradient(90deg,rgb(var(--ink)) 1px,transparent 1px)", backgroundSize: "64px 64px" }} aria-hidden />
        <div className="absolute inset-0">
          {mode === "3d" && visible && <BuildingScene progress={progress} dark={dark} onReady={() => setReady(true)} onInteract={() => setTouched(true)} modelUrl={copy.model} />}
        </div>

        <motion.div style={{ opacity: textOpacity, y: textY }} className="container-x relative z-10 flex h-full flex-col justify-end pb-16 pt-28 pointer-events-none">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.7 }} className="mb-6">
            {/* full company logo: change the two files in /public/brand, or the paths in src/lib/brand.ts */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={copy.logo.light} alt="" className="full-logo full-logo-light h-14 w-auto sm:h-[4.5rem] lg:h-20" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={copy.logo.dark} alt="" className="full-logo full-logo-dark h-14 w-auto sm:h-[4.5rem] lg:h-20" />
          </motion.div>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.7 }} className="eyebrow">{copy.eyebrow}</motion.p>
          <h1 className="font-display mt-4 max-w-3xl text-4xl leading-[1.05] sm:text-6xl lg:text-7xl">
            {copy.title.split(" ").map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[.12em] align-bottom pe-[.25em]">
                <motion.span className="inline-block" initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ delay: 0.3 + i * 0.07, duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}>{w}</motion.span>
              </span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.7 }} className="mt-5 max-w-xl text-muted">{copy.sub}</motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05, duration: 0.7 }} className="mt-8 pointer-events-auto"><Link href={copy.ctaHref} className="btn link-arrow"><span className="lbl">{copy.cta}</span> <span className="arr" aria-hidden>→</span></Link></motion.div>
        </motion.div>

        {mode === "3d" && copy.notes.map((n, i) => (
          <motion.p key={i} style={{ opacity: noteOps[i] }}
            className={`absolute z-10 max-w-[min(22rem,26vw)] border-s-4 border-brand ps-5 text-base font-medium leading-snug text-ink sm:text-xl lg:text-2xl max-sm:max-w-[58vw] ${i % 2 ? "end-[5vw] top-[58%]" : "start-[5vw] top-[30%]"}`}>
            {n}
          </motion.p>
        ))}

        {mode === "3d" && ready && (
          <motion.div style={{ opacity: textOpacity }} className="pointer-events-none absolute start-[clamp(1rem,4vw,3rem)] top-24 z-10">
            <div className={`viewer-hint flex items-center gap-3 border hairline bg-bg/70 px-3.5 py-2 text-xs font-semibold uppercase tracking-[.18em] text-muted backdrop-blur ${touched ? "gone" : ""}`}>
              <svg className="hint-hand" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--brand))" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V5a1.5 1.5 0 0 1 3 0v6M14 11V7a1.5 1.5 0 0 1 3 0v7c0 3.5-2 6-5.5 6S7 18 6 15.5l-1.4-3.4a1.4 1.4 0 0 1 2.4-1.3L8 13" /></svg>
              {copy.drag}
            </div>
          </motion.div>
        )}

        <motion.div style={{ opacity: textOpacity }} className="scroll-cue absolute bottom-6 end-[clamp(1rem,4vw,3rem)] z-10 flex flex-col items-center text-[11px] uppercase tracking-[.25em] text-muted" aria-hidden>{copy.scroll}</motion.div>
      </div>
    </div>
  );
}
