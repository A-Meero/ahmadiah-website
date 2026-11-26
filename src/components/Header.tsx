import type { Locale } from "@/lib/i18n";
import { tr } from "@/lib/i18n";
import SiteHeader from "./SiteHeader";
import Logo from "./Logo";

export default function Header({ locale }: { locale: Locale }) {
  const d = tr(locale);
  const items = [
    ["", d.nav.home], ["/about", d.nav.about], ["/projects", d.nav.projects],
    ["/subsidiaries", d.nav.subsidiaries], ["/clients", d.nav.clients],
    ["/news", d.nav.news], ["/careers", d.nav.joinUs],
  ] as const;
  const links = items.map(([p, label]) => ({
    href: `/${locale}${p}`, label,
    // drop-downs: Projects (branches), About (company + leadership), Join Us (Careers + Upload your CV + Vendors)
    children: p === "/projects"
      ? [{ href: `/${locale}/projects?country=KW`, label: d.nav.kuwait }, { href: `/${locale}/projects?country=SA`, label: d.nav.ksa }]
      : p === "/about"
      ? [{ href: `/${locale}/about`, label: d.nav.about }, { href: `/${locale}/leadership`, label: d.nav.leadership }]
      : p === "/careers"
      ? [{ href: `/${locale}/careers`, label: d.nav.careers },{ href: `/${locale}/vendors`, label: d.nav.vendors }]
      : undefined,
  }));
  return (
    <SiteHeader
      logo={<Logo locale={locale} />}
      locale={locale}
      links={links}
      contactHref={`/${locale}/contact`}
      labels={{ enquire: d.nav.enquire, contact: d.nav.contact, language: d.common.language, theme: d.common.theme, light: d.common.light, dark: d.common.dark, menu: d.nav.menu }}
    />
  );
}
