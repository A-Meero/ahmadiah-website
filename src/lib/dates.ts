import type { Locale } from "./i18n";

/** Kuwait has no daylight saving: always UTC+3. Admin date/time boxes are read and shown in Kuwait time, wherever the server runs. */
const KW = "+03:00";

/** "2026-11-30T17:00" (datetime-local) → Date. Empty or invalid → null. */
export function fromKwInput(v: string): Date | null {
  v = (v ?? "").trim();
  if (!v) return null;
  const d = new Date(v.length === 10 ? `${v}T00:00:00${KW}` : `${v.slice(0, 16)}:00${KW}`);
  return isNaN(+d) ? null : d;
}
/** Date → value for <input type="datetime-local"> in Kuwait time. */
export function toKwInput(d?: Date | null): string {
  return d ? new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 16) : "";
}
export function fmtKw(d: Date, locale: Locale | "en-admin" = "en", withTime = true) {
  return d.toLocaleString(locale === "ar" ? "ar-KW" : "en-GB", { timeZone: "Asia/Kuwait", day: "numeric", month: "long", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) });
}

/** Calendar days (no time of day): stored at 00:00 UTC and shown in UTC so they never slide to another day. */
export const fromDayInput = (v: string): Date | null => { v = (v ?? "").trim(); const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00Z`) : null; return d && !isNaN(+d) ? d : null; };
export const toDayInput = (d?: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
export const fmtMonthYear = (d: Date, locale: Locale) => d.toLocaleDateString(locale === "ar" ? "ar-KW" : "en-GB", { timeZone: "UTC", month: "short", year: "numeric" });
