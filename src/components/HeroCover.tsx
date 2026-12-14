"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { reduceMotion } from "@/lib/motion";

export type Slide = { src: string; title: string; href: string };
type Copy = { eyebrow: string; title: string; sub: string; cta: string; cta2: string; scroll: string; project: string; slide: string; ctaHref: string; cta2Href: string };

/** Must match HERO_INTERVAL_MS in lib/home-settings.ts (duplicated here so this client file stays free of server imports). */
const INTERVAL = 5000;

/**
 * Cover hero: full-screen project photo, dark gradient, brand bar, big headline and two buttons.
 * With more than one picture the photos cross-fade by themselves every 5 seconds.
 */
export default function HeroCover({ copy, slides }: { copy: Copy; slides: Slide[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null); // the picture that is fading out (keeps its zoom running until it is gone)
  const [reduce, setReduce] = useState(false);
  const [hidden, setHidden] = useState(false);   // browser tab in the background
  const [offscreen, setOffscreen] = useState(false); // hero scrolled out of view
  const many = slides.length > 1;
  const paused = hidden || offscreen;

  const [on, setOn] = useState(false); // lets the first picture start its slow zoom after the page has painted
  useEffect(() => { setReduce(reduceMotion()); const r = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(r); }, []);

  // lets the header switch to its white-on-dark look while it sits on top of the cover
  useEffect(() => {
    const r = document.documentElement;
    r.setAttribute("data-hero", "cover");
    return () => r.removeAttribute("data-hero");
  }, []);

  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);

  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setOffscreen(!e.isIntersecting), { threshold: 0.05 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  // the timer restarts whenever the slide changes (also when a visitor clicks a dot)
  useEffect(() => {
    if (!many || reduce || paused) return;
    const t = setTimeout(() => { setPrev(i); setI((v) => (v + 1) % slides.length); }, INTERVAL);
    return () => clearTimeout(t);
  }, [i, many, reduce, paused, slides.length]);

  // if the list shrinks (admin removed a project) never point past the end
  useEffect(() => { if (i >= slides.length) setI(0); }, [i, slides.length]);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.18]);
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  const textY = useTransform(scrollYProgress, [0, 0.6], [0, -60]);
  const textOp = useTransform(scrollYProgress, [0, 0.55], [1, 0]);
  const cur = slides[i] ?? slides[0];

  return (
    <div ref={ref} id="top" className="relative" style={{ height: "100svh" }} role="region" aria-roledescription="carousel">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-[#101113] text-white">
        {slides.length > 0 ? (
          <motion.div style={reduce ? undefined : { scale: imgScale, y: imgY }} className="absolute inset-0">
            {slides.map((s, n) => (
              <div key={s.src + n} aria-hidden={n !== i} className={`absolute inset-0 transition-opacity duration-[1800ms] ease-in-out ${n === i ? "opacity-100" : "opacity-0"}`}>
                <Image src={s.src} alt="" fill sizes="100vw" quality={72} priority={n === 0}
                  className={`object-cover transition-transform ease-linear ${reduce ? "" : (n === i && on) || n === prev ? "scale-100 duration-[11000ms]" : "scale-[1.09] duration-0"}`} />
              </div>
            ))}
          </motion.div>
        ) : (
          <div className="absolute inset-0 opacity-[.12]" style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "72px 72px" }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/40" />
        <div className="absolute inset-y-0 start-0 w-1.5 bg-brand" aria-hidden />

        <motion.div style={reduce ? undefined : { y: textY, opacity: textOp }} className="container-x relative z-10 flex h-full flex-col justify-end pb-24 pt-28">
          <div className="hero-copy">
          <p className="eyebrow hero-in !text-white/80" style={{ ["--i" as string]: 0 }}>{copy.eyebrow}</p>
          <h1 style={{ ["--i" as string]: 1 }} className="hero-in font-display mt-4 max-w-3xl text-4xl leading-[1.05] sm:text-5xl lg:text-[4.25rem]">{copy.title}</h1>
          <p style={{ ["--i" as string]: 2 }} className="hero-in mt-5 max-w-xl text-base text-white/75 sm:text-lg">{copy.sub}</p>
          <div style={{ ["--i" as string]: 3 }} className="hero-in mt-9 flex flex-wrap gap-3">
            <Link href={copy.ctaHref} className="btn-v2 btn-v2-light group">{copy.cta} <span className="arrow">→</span></Link>
            <Link href={copy.cta2Href} className="btn-v2 btn-v2-outline-light">{copy.cta2}</Link>
          </div>
          </div>
        </motion.div>

        {many && (
          <div className="absolute bottom-6 start-[clamp(1rem,4vw,3rem)] z-10 flex items-center gap-2" role="group" aria-label={copy.slide}>
            {slides.map((s, n) => (
              <button key={s.src + n} type="button" onClick={() => { if (n !== i) { setPrev(i); setI(n); } }} aria-label={`${copy.slide} ${n + 1}`} aria-current={n === i ? "true" : undefined} className="group/dot grid h-6 w-9 place-items-center">
                <span className="relative block h-[3px] w-full overflow-hidden bg-white/35 transition-colors group-hover/dot:bg-white/60">
                  {n === i && <span key={`${i}-fill`} className="hero-dot-fill absolute inset-0 bg-white" style={{ animationDuration: `${INTERVAL}ms`, animationPlayState: paused || reduce ? "paused" : "running" }} />}
                </span>
              </button>
            ))}
          </div>
        )}

        {cur && (
          <Link href={cur.href} className="group absolute bottom-6 end-[clamp(1rem,4vw,3rem)] z-10 hidden text-end text-xs text-white/70 hover:text-white sm:block">
            <span className="block uppercase tracking-widest">{copy.project}</span>
            <span className="link-u text-sm font-semibold text-white">{cur.title} <span className="arrow">→</span></span>
          </Link>
        )}
        <div className="absolute bottom-6 start-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-[.3em] text-white/60 md:flex" aria-hidden>
          {copy.scroll}<span className="block h-8 w-px animate-pulse bg-white/60" />
        </div>
      </div>
    </div>
  );
}
