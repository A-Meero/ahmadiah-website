"use client";
import { useEffect } from "react";

/**
 * When the page is opened with #something (e.g. a group company clicked on the home page) it scrolls to that element
 * smoothly and highlights it. The highlight is the `.is-target` class (see globals.css).
 */
export default function HashFocus() {
  useEffect(() => {
    let t: number | undefined;
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      document.querySelectorAll(".is-target").forEach((e) => e.classList.remove("is-target"));
      const el = id ? document.getElementById(id) : null;
      if (!el) return;
      window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 120), behavior: "smooth" });
      window.setTimeout(() => el.classList.add("is-target"), 500);
    };
    t = window.setTimeout(go, 900); // after the page curtain has lifted
    window.addEventListener("hashchange", go);
    return () => { clearTimeout(t); window.removeEventListener("hashchange", go); };
  }, []);
  return null;
}
