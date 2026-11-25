"use client";
import { useEffect, useRef } from "react";
import { useSearchParams, usePathname } from "next/navigation";

/** Search box at the top of the admin sidebar. "/" or Ctrl+K (⌘K) jumps to it from anywhere in the admin. */
export default function AdminSearch() {
  const ref = useRef<HTMLInputElement>(null);
  const path = usePathname();
  const sp = useSearchParams();
  const current = path === "/admin/search" ? sp.get("q") ?? "" : "";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        ref.current?.focus();
        ref.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form action="/admin/search" role="search" className="px-3 pb-3">
      <label className="relative block">
        <span className="sr-only">Search the admin</span>
        <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted">
          <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
        </svg>
        <input ref={ref} key={current} name="q" type="search" defaultValue={current} placeholder="Search…" autoComplete="off"
          className="input !py-2 ps-9 pe-10 text-sm" />
        <kbd className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 border hairline px-1.5 text-[10px] text-muted">/</kbd>
      </label>
    </form>
  );
}
