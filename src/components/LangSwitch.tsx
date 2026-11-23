"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
export default function LangSwitch({ locale, label }: { locale: "en" | "ar"; label: string }) {
  const path = usePathname() || `/${locale}`;
  const other = locale === "en" ? "ar" : "en";
  const target = path.replace(/^\/(en|ar)(?=\/|$)/, `/${other}`);
  return (
    <Link href={target} hrefLang={other} lang={other} prefetch={false}
      onClick={() => { document.cookie = `ahm_locale=${other};path=/;max-age=31536000;samesite=lax`; }}
      className="nav-ctl">
      {label}
    </Link>
  );
}
