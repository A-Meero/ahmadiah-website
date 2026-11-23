import type { Locale } from "./i18n";
import { fmtMonthYear } from "./dates";

/** Construction period in months: from the start and end dates when both are set, otherwise the stored fallback. */
export function monthsOf(p: { startDate: Date | null; endDate: Date | null; durationMonths: number | null }): number | null {
  if (p.startDate && p.endDate && p.endDate >= p.startDate) return Math.max(1, Math.round((+p.endDate - +p.startDate) / (86400000 * 30.4375)));
  return p.durationMonths && p.durationMonths > 0 ? p.durationMonths : null;
}
export function monthsLabel(n: number, l: Locale) {
  if (l !== "ar") return `${n} ${n === 1 ? "month" : "months"}`;
  if (n === 1) return "شهر واحد";
  if (n === 2) return "شهران";
  return `${n} ${n >= 3 && n <= 10 ? "أشهر" : "شهراً"}`;
}
export function rangeLabel(p: { startDate: Date | null; endDate: Date | null }, l: Locale): string {
  const a = p.startDate && fmtMonthYear(p.startDate, l), b = p.endDate && fmtMonthYear(p.endDate, l);
  if (a && b) return `${a} – ${b}`;
  if (a) return l === "ar" ? `من ${a}` : `From ${a}`;
  if (b) return l === "ar" ? `حتى ${b}` : `Until ${b}`;
  return "";
}
