"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import LangSwitch from "./LangSwitch";
import ThemeToggle from "./ThemeToggle";

type L = { href: string; label: string; children?: { href: string; label: string }[] };
type Labels = { enquire: string; contact: string; language: string; theme: string; light: string; dark: string; menu: string };

/**
 * Primary navigation.
 *  - one 64px bar, every control is 40px tall (no size jumps), same 14px type scale
 *  - hides when scrolling down, returns on any scroll up
 *  - the current page is highlighted; a single underline glides between links on hover
 */
export default function SiteHeader({ locale, links, contactHref, labels, logo }: { locale: "en" | "ar"; links: L[]; contactHref: string; labels: Labels; logo: React.ReactNode }) {
  const pathname = usePathname() || "";
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(null); // which drop-down is open
  const openRef = useRef(open);
  openRef.current = open;

  const isActive = (href: string) => (href === `/${locale}` ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  const active = links.find((l) => isActive(l.href))?.href ?? (isActive(contactHref) ? contactHref : null);

  useEffect(() => {
    let last = window.scrollY, ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = Math.max(0, window.scrollY), dy = y - last;
        setScrolled(y > 12);
        if (openRef.current || y < 96) setHidden(false);
        else if (dy > 6) setHidden(true);
        else if (dy < -6) setHidden(false);
        if (Math.abs(dy) > 6) last = y;
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // close the mobile menu on navigation, lock body scroll while it is open
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const shown = hidden && !open ? "-100%" : "0%";

  return (
    <motion.header
      initial={{ y: "-100%", opacity: 0 }}
      animate={{ y: shown, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
      data-top={!(scrolled || open)} data-hidden={hidden && !open} className={`site-header fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ${
        scrolled || open ? "border-line bg-bg/85 shadow-[0_8px_30px_-18px_rgb(0_0_0/.35)] backdrop-blur-xl" : "border-transparent bg-transparent"
      }`}
    >
      <div className="container-x flex h-16 items-center justify-between gap-6">
        <Link href={`/${locale}`} aria-label="Ahmadiah" className="logo-link flex shrink-0 items-center gap-3">
          {logo}
        </Link>

        <nav aria-label="Primary" className="hidden lg:flex items-center" onMouseLeave={() => setHover(null)}>
          {links.map((l, i) => {
            const on = (hover ?? active) === l.href;
            const link = (
              <Link href={l.href} onMouseEnter={() => setHover(l.href)} onFocus={() => setHover(l.href)} onBlur={() => setHover(null)}
                aria-current={active === l.href ? "page" : undefined} aria-haspopup={l.children ? "menu" : undefined} aria-expanded={l.children ? menu === l.href : undefined} className="nav-link gap-1.5">
                {l.label}
                {l.children && <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className={`transition-transform duration-300 ${menu === l.href ? "rotate-180" : ""}`}><path d="M1 3.5L5 7.5L9 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </Link>
            );
            return (
              <motion.span key={l.href} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.05, duration: 0.4 }} className="relative"
                onMouseEnter={() => l.children && setMenu(l.href)} onMouseLeave={() => setMenu(null)}
                onFocusCapture={() => l.children && setMenu(l.href)} onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setMenu(null); }}
                onKeyDown={(e) => { if (e.key === "Escape") setMenu(null); }}>
                {link}
                {on && <motion.span layoutId="nav-underline" transition={{ type: "spring", stiffness: 520, damping: 38 }} className="pointer-events-none absolute inset-x-3.5 bottom-1 h-0.5 bg-brand" />}
                {l.children && (
                  <AnimatePresence>
                    {menu === l.href && (
                      <motion.ul role="menu" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.2 }}
                        className="nav-menu absolute start-0 top-full z-50 mt-1 w-52 border before:absolute before:inset-x-0 before:-top-2 before:h-2 before:content-[''] border-line bg-bg/90 py-2 shadow-[0_24px_50px_-20px_rgb(0_0_0/.45)] backdrop-blur-xl">
                        {l.children.map((c) => (
                          <li key={c.href} role="none">
                            <Link role="menuitem" href={c.href} onClick={() => setMenu(null)} className="nav-menu-item group flex items-center justify-between px-4 py-2.5 text-sm text-muted transition-colors hover:bg-surface hover:text-brand">
                              <span className="transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1">{c.label}</span>
                              <span aria-hidden className="opacity-0 transition-opacity group-hover:opacity-100 rtl:-scale-x-100">→</span>
                            </Link>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                )}
              </motion.span>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LangSwitch locale={locale} label={labels.language} />
          <ThemeToggle labels={labels} />
          <Link href={contactHref} className="btn nav-cta hidden sm:inline-flex">{labels.enquire}</Link>
          <button type="button" aria-label={labels.menu} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="nav-ctl lg:hidden">
            <span aria-hidden className="relative block h-[14px] w-[18px]">
              <motion.span className="absolute inset-x-0 h-[2px] bg-current" animate={{ top: open ? 6 : 0, rotate: open ? 45 : 0 }} />
              <motion.span className="absolute inset-x-0 top-[6px] h-[2px] bg-current" animate={{ opacity: open ? 0 : 1 }} />
              <motion.span className="absolute inset-x-0 h-[2px] bg-current" animate={{ top: open ? 6 : 12, rotate: open ? -45 : 0 }} />
            </span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav aria-label="Mobile" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "calc(100dvh - 64px)" }} exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }} className="overflow-y-auto border-t border-line bg-bg lg:hidden">
            <ul className="container-x py-4">
              {[...links, { href: contactHref, label: labels.contact, children: undefined as L["children"] }].map((l, i) => (
                <motion.li key={l.href} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0, transition: { delay: 0.12 + i * 0.05, duration: 0.45, ease: [0.2, 0.7, 0.2, 1] } }} exit={{ opacity: 0, x: -16, transition: { delay: (links.length - i) * 0.02, duration: 0.2 } }} className="border-b border-line">
                  <Link href={l.href} onClick={() => setOpen(false)} aria-current={isActive(l.href) ? "page" : undefined}
                    className={`flex items-center justify-between py-4 font-display text-2xl ${isActive(l.href) ? "text-brand" : ""}`}>
                    {l.label}{isActive(l.href) && <span aria-hidden className="h-2 w-2 rounded-full bg-brand" />}
                  </Link>
                  {"children" in l && l.children && (
                    <ul className="-mt-2 mb-3 flex gap-2 ps-1">
                      {l.children.map((c) => <li key={c.href}><Link href={c.href} onClick={() => setOpen(false)} className="inline-block border border-line px-4 py-2 text-sm text-muted transition-colors hover:border-brand hover:text-brand">{c.label}</Link></li>)}
                    </ul>
                  )}
                </motion.li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
