"use client";
import { useLayoutEffect } from "react";

/**
 * Re-applies what the layout's head script sets on <html>.
 * When the language changes, Next/React rebuild the <html> element and drop attributes added by that script
 * (the `js` class that enables the scroll animations, the theme, reduce-motion), and the script itself does not run
 * again: that is why animations were missing until the page was refreshed. This runs every time the layout mounts.
 */
export default function HtmlState() {
  useLayoutEffect(() => {
    const r = document.documentElement;
    r.classList.add("js");
    if (process.env.NEXT_PUBLIC_RESPECT_REDUCED_MOTION === "true") {
      try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) r.classList.add("reduce-motion"); } catch {}
    }
    if (!r.getAttribute("data-theme")) {
      let t = "light";
      try { if (localStorage.getItem("ahm_theme") === "dark") t = "dark"; } catch {}
      r.setAttribute("data-theme", t);
    }
  }, []);
  return null;
}
