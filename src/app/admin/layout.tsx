import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "../globals.css";
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
export const metadata: Metadata = { title: "Ahmadiah Admin", robots: { index: false, follow: false } };
const themeScript = `(function(){var r=document.documentElement;try{r.setAttribute('data-theme',localStorage.getItem('ahm_theme')==='dark'?'dark':'light');}catch(e){r.setAttribute('data-theme','light');}})();`;
export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={sans.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
