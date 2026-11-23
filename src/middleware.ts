import { NextResponse, type NextRequest } from "next/server";

const locales = ["en", "ar"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/brand") ||
    pathname.startsWith("/media") ||
    pathname.includes(".")
  ) return NextResponse.next();

  const has = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (has) return NextResponse.next();

  const accept = req.headers.get("accept-language") ?? "";
  const pref = req.cookies.get("ahm_locale")?.value ?? (accept.toLowerCase().startsWith("ar") ? "ar" : "en");
  const url = req.nextUrl.clone();
  url.pathname = `/${locales.includes(pref) ? pref : "en"}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
