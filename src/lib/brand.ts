/**
 * WHERE THE LOGO COMES FROM
 * Put your files in /public/brand/ and, if you name them differently, change the two paths below.
 *  - LOGO_LIGHT: used in the light theme (and on the loading screen / page curtain)
 *  - LOGO_DARK:  optional white-outlined version, used in the dark theme. If the file does not exist the light logo is used.
 * If LOGO_LIGHT does not exist a simple "A" monogram is shown instead of a broken image.
 */
export const LOGO_LIGHT = "/brand/logo-mark.png";
export const LOGO_DARK = "/brand/logo-mark-dark.png";

/** The full horizontal logo (mark + company name) shown above the hero headline.
 *  LOGO_FULL_LIGHT is used in the light theme, LOGO_FULL_DARK (the white version) in the dark theme. */
export const LOGO_FULL_LIGHT = "/brand/logo-long.png";
export const LOGO_FULL_DARK = "/brand/logo-white.png";

/**
 * PER-LANGUAGE LOGOS
 * Arabic can show different logo files. Put them in /public/brand/ with these names (or change the names here).
 * If an Arabic file does not exist, the English one is used, so nothing breaks while you prepare them.
 *   mark = the square "A" logo (navigation bar, loading screen)      full = the long logo above the hero headline
 */
export const LOGOS_AR = {
  mark: { light: "/brand/logo-mark-ar.png", dark: "/brand/logo-mark-ar-dark.png" },
  full: { light: "/brand/logo-long-ar.png", dark: "/brand/logo-white-ar.png" },
} as const;
export const LOGOS_EN = {
  mark: { light: LOGO_LIGHT, dark: LOGO_DARK },
  full: { light: LOGO_FULL_LIGHT, dark: LOGO_FULL_DARK },
} as const;
