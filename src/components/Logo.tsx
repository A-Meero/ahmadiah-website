import fs from "node:fs";
import path from "node:path";
import { LOGOS_AR, LOGOS_EN } from "@/lib/brand";
import { getBrandOverrides } from "@/lib/brand-settings";

const exists = (url: string) => {
  try { return fs.existsSync(path.join(process.cwd(), "public", url.replace(/^\//, ""))); } catch { return false; }
};

/** Picks the logo files for a language: the Arabic ones when they exist, otherwise the English ones. */
export function resolveLogo(kind: "mark" | "full", locale?: string) {
  const en = LOGOS_EN[kind];
  if (locale !== "ar") return { light: en.light as string, dark: en.dark as string };
  const ar = LOGOS_AR[kind];
  return { light: exists(ar.light) ? ar.light : en.light as string, dark: exists(ar.dark) ? ar.dark : en.dark as string };
}

/**
 * Same as resolveLogo, but a logo uploaded in Admin > Logo wins. If only one of the two versions was uploaded it is used for both themes.
 */
export async function getLogo(kind: "mark" | "full", locale?: string) {
  const base = resolveLogo(kind, locale);
  const o = await getBrandOverrides();
  const L = kind === "mark" ? o.markLight : o.fullLight, D = kind === "mark" ? o.markDark : o.fullDark;
  if (!L && !D) return { ...base, uploaded: false };
  return { light: (L ?? D) as string, dark: (D ?? L) as string, uploaded: true };
}
const present = (url: string) => url.startsWith("/media/") || exists(url);

/** The logo image(s): LOGO_LIGHT in the light theme, LOGO_DARK in the dark theme (swapped by CSS, no flash). Falls back to a monogram. */
export async function LogoImgs({ priority, locale }: { priority?: boolean; locale?: string }) {
  const { light: LOGO_LIGHT, dark: LOGO_DARK } = await getLogo("mark", locale);
  const light = present(LOGO_LIGHT), dark = present(LOGO_DARK) && LOGO_DARK !== LOGO_LIGHT;
  if (!light) return <span className="logo-img logo-fallback" aria-hidden>A</span>;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGO_LIGHT} alt="" className={`logo-img logo-light${dark ? " has-dark" : ""}`} fetchPriority={priority ? "high" : undefined} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {dark && <img src={LOGO_DARK} alt="" className="logo-img logo-dark" />}
    </>
  );
}

/** Navigation logo with a light sweep that glides across it (on load, now and then, and on hover). */
export default async function Logo({ locale }: { locale?: string }) {
  const { light: LOGO_LIGHT, dark: LOGO_DARK } = await getLogo("mark", locale);
  const light = present(LOGO_LIGHT), dark = present(LOGO_DARK);
  const vars = { "--logo-light": `url(${LOGO_LIGHT})`, "--logo-dark": `url(${dark ? LOGO_DARK : LOGO_LIGHT})` } as React.CSSProperties;
  return (
    <span className="logo-mark" style={light ? vars : undefined}>
      <LogoImgs priority locale={locale} />
      <span className="logo-shine" aria-hidden />
    </span>
  );
}
