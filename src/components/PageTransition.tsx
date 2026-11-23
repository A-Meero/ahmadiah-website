"use client";
import { reduceMotion } from "@/lib/motion";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

const LEAVE_MS = 180;

/**
 * Exit + enter animation between pages.
 * Clicking an internal link first slides a brand-coloured curtain over the page (the old page fades up and out),
 * then navigates; when the new route has rendered the curtain lifts away and the page fades in (see template.tsx).
 * Skipped for same-page links, modified clicks, new tabs, the admin area and reduced-motion users.
 */
export default function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const busy = useRef(false);
  const timers = useRef<number[]>([]);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  // the new route is on screen: lift the curtain
  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("leaving")) return;
    clear();
    html.classList.remove("leaving");
    html.classList.add("arriving");
    later(() => { html.classList.remove("arriving"); busy.current = false; }, 900);
  }, [pathname]);

  useEffect(() => {
    const html = document.documentElement;
        const onClick = (e: MouseEvent) => {
      if (reduceMotion() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      let url: URL;
      try { url = new URL(a.href, location.href); } catch { return; }
      if (url.origin !== location.origin || url.pathname === location.pathname) return; // same page: hash / filters
      if (/^\/(admin|media|api)(\/|$)/.test(url.pathname)) return;
      e.preventDefault();
      if (busy.current) return;
      busy.current = true;
      html.classList.add("leaving");
      later(() => router.push(url.pathname + url.search + url.hash), LEAVE_MS);
      // safety net: never leave the curtain down if the navigation fails
      later(() => {
        if (!html.classList.contains("leaving")) return;
        html.classList.remove("leaving"); html.classList.add("arriving");
        later(() => { html.classList.remove("arriving"); busy.current = false; }, 900);
      }, 6000);
    };
    document.addEventListener("click", onClick, true);
    // Do NOT remove the curtain classes here: on a language switch this component is rebuilt, and the new copy
    // (see the pathname effect above) lifts the curtain properly.
    return () => { document.removeEventListener("click", onClick, true); };
  }, [router]);

  return null;
}
