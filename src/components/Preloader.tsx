"use client";
import { useEffect, useLayoutEffect } from "react";

// Lives for as long as the browser tab stays on the site (it resets on a full page load), so the loading screen
// plays once per visit and not again when the visitor only switches language.
let shown = false;

/**
 * The overlay markup is rendered by the server (so it covers the page from the first paint);
 * this component only decides when to fade it out: after the page has loaded and a minimum time has passed.
 * On later mounts (language switch) it is removed immediately, otherwise the page's entrance animations
 * would play hidden underneath it.
 */
export default function Preloader() {
  useLayoutEffect(() => {
    if (!shown) return;
    const el = document.getElementById("preloader");
    if (el) { el.classList.add("done"); el.style.display = "none"; }
  }, []);
  useEffect(() => {
    if (shown) return;
    const el = document.getElementById("preloader");
    if (!el) return;
    const MIN = 350; // just long enough to show the logo; never wait for images (window "load" waits for all of them)
    const hide = () => {
      const wait = Math.max(0, MIN - performance.now());
      setTimeout(() => { el.classList.add("done"); shown = true; }, wait);
    };
    hide(); // this effect runs after hydration, i.e. the page is already usable
    return undefined;
  }, []);
  return null;
}
