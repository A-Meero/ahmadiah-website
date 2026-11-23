"use client";
import { reduceMotion } from "@/lib/motion";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Drives every scroll animation.
 *  - entering the viewport adds `.is-in` (items that arrive together are staggered automatically)
 *  - leaving it removes `.is-in`, so content animates again when you scroll back (from above after leaving upward,
 *    from below after leaving downward): a soft exit as well as an entrance
 *  - timeline items are one-way (their dot stays lit)
 */
export default function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const reduce = reduceMotion();

    const io = new IntersectionObserver((entries) => {
      // "in" = at least 12% visible (or, for very tall blocks, 40% of the screen); "out" = completely off screen
      const visible = (e: IntersectionObserverEntry) => e.isIntersecting && (e.intersectionRatio >= 0.12 || e.intersectionRect.height > innerHeight * 0.4);
      const entering = entries.filter(visible)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
      entering.forEach((e, i) => {
        const el = e.target as HTMLElement;
        if (el.matches(".tl-item")) { el.classList.add("is-in"); io.unobserve(el); return; }
        // automatic stagger, unless the element carries its own delay
        if (!el.style.getPropertyValue("--d") || el.dataset.autoD) {
          el.style.setProperty("--d", `${Math.min(i, 6) * 70}ms`);
          el.dataset.autoD = "1";
        }
        el.classList.remove("is-out");
        el.classList.add("is-in");
      });
      for (const e of entries) {
        if (e.isIntersecting) continue; // still partly on screen
        const el = e.target as HTMLElement;
        if (!el.classList.contains("is-in") || el.matches(".tl-item")) continue;
        el.classList.remove("is-in");
        el.classList.toggle("is-out", e.boundingClientRect.bottom < 0); // left through the top
      }
    }, { threshold: [0, 0.12], rootMargin: "0px 0px -8% 0px" });

    const seen = new WeakSet<Element>();
    const scan = () => document.querySelectorAll("[data-reveal], .tl-item").forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (reduce) el.classList.add("is-in"); else io.observe(el);
    });
    scan();

    // Safety net: if anything ever leaves a block hidden while it is on screen (fast scrolling, a re-render that reset
    // its class, a tab that was in the background), reveal it. Runs after scrolling stops and once a second.
    const sweep = () => {
      if (document.hidden) return;
      document.querySelectorAll("[data-reveal]:not(.is-in), .tl-item:not(.is-in)").forEach((el) => {
        const r = el.getBoundingClientRect();
        const vis = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
        if (vis > 0 && vis >= Math.min(r.height * 0.12, innerHeight * 0.25)) { el.classList.remove("is-out"); el.classList.add("is-in"); }
      });
    };
    let t: ReturnType<typeof setTimeout> | undefined;
    const later = () => { clearTimeout(t); t = setTimeout(sweep, 220); };
    addEventListener("scroll", later, { passive: true });
    addEventListener("resize", later);
    document.addEventListener("visibilitychange", later);
    const iv = setInterval(sweep, 1000);
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect(); mo.disconnect(); clearInterval(iv); clearTimeout(t);
      removeEventListener("scroll", later); removeEventListener("resize", later); document.removeEventListener("visibilitychange", later);
    };
  }, [pathname]);
  return null;
}
