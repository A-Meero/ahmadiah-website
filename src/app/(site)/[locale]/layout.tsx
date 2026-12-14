import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fraunces, Inter, Cairo } from "next/font/google";
import "../../globals.css";
import "../glass-site.css";
import { isLocale, dir, locales } from "@/lib/i18n";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import RevealObserver from "@/components/RevealObserver";
import Preloader from "@/components/Preloader";
import { LogoImgs } from "@/components/Logo";
import HtmlState from "@/components/HtmlState";
import PageTransition from "@/components/PageTransition";
import ScrollUI from "@/components/ScrollUI";
import { tr } from "@/lib/i18n";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const ar = Cairo({ subsets: ["arabic", "latin"], variable: "--font-ar", display: "swap", preload: false }); // only used on Arabic pages, so English pages do not download it

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "Ahmadiah Contracting & Trading Co.", template: "%s | Ahmadiah" },
  description: "Kuwait's leading civil engineering and building construction company, established 1954.",
};

// Pages are rendered once and served from the server cache (fast: no database work per visit).
// Every admin save calls revalidatePath("/", "layout") through lib/audit.ts, so edits still show up straight away;
// the 60 s refresh only covers things that change with the clock (vacancy open/close dates, scheduled news).
export const revalidate = 60;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

// Runs before first paint: no wrong-theme flash. Light is the default; only "dark" is ever stored.
// It also marks the page as JS-enabled so scroll-reveal content is only hidden when it can be revealed again.
const respectMotion = process.env.NEXT_PUBLIC_RESPECT_REDUCED_MOTION === "true";
const themeScript = `(function(){var r=document.documentElement;r.classList.add('js');${respectMotion ? "try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)r.classList.add('reduce-motion');}catch(e){}" : ""}try{r.setAttribute('data-theme',localStorage.getItem('ahm_theme')==='dark'?'dark':'light');}catch(e){r.setAttribute('data-theme','light');}})();`;

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} dir={dir(locale)} className={`${display.variable} ${sans.variable} ${ar.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /><noscript><style>{".rv{opacity:1!important;transform:none!important}"}</style></noscript></head>
      <body className="font-sans antialiased">
        <HtmlState />
        <div id="preloader" aria-hidden>
          <div className="flex flex-col items-center">
            <div className="pl-mark"><span className="pl-ring" /><LogoImgs locale={locale} /></div>
            <div className="pl-bar" />
          </div>
        </div>
        <Preloader />
        <div id="curtain" aria-hidden><LogoImgs locale={locale} /></div>
        <PageTransition />
        <ScrollUI label={tr(locale).common.top} />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-brand focus:text-white focus:px-4 focus:py-2">Skip to content</a>
        <Header locale={locale} />
        <main id="main" className="glass-site">{children}</main>
        <Footer locale={locale} />
        <RevealObserver />
      </body>
    </html>
  );
}
