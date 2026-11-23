"use client";
import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/* One observer for the whole page. Each element flips between three states:
   "in" (visible), "down" (waiting below / scrolled back past), "up" (left through the top).
   The visual work is done by CSS transitions on opacity and transform only. */
let io: IntersectionObserver | null = null;
function shared() {
  if (io) return io;
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement;
        el.dataset.s = e.isIntersecting ? "in" : e.boundingClientRect.top < 0 ? "up" : "down";
      }
    },
    { rootMargin: "-6% 0px -6% 0px", threshold: 0.1 },
  );
  return io;
}

export default function Reveal({ children, delay = 0, className = "", as: Tag = "div" }: { children: ReactNode; delay?: number; className?: string; as?: ElementType }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = shared();
    o.observe(el);
    return () => o.unobserve(el);
  }, []);
  return <Tag ref={ref} data-s="down" className={`rv ${className}`} style={{ "--d": `${delay}s` } as CSSProperties}>{children}</Tag>;
}
