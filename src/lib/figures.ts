import { db } from "@/lib/db";
import { t2, type Locale } from "@/lib/i18n";

export const FOUNDED = 1954;

export type Figure = { id: string; value: string; label: string };

/** Published key figures (Admin → Key figures) for one page, with {years} filled in. */
export async function getFigures(where: "about" | "home", locale: Locale): Promise<Figure[]> {
  const rows = await db.keyFigure.findMany({
    where: { status: "PUBLISHED", ...(where === "home" ? { showOnHome: true } : { showOnAbout: true }) },
    orderBy: [{ sort: "asc" }, { labelEn: "asc" }],
  });
  const years = String(new Date().getFullYear() - FOUNDED);
  return rows.map((r) => ({ id: r.id, value: t2(r, "value", locale).replaceAll("{years}", years), label: t2(r, "label", locale) }));
}

/** Splits "KD 368M" / "10,000+" into prefix, whole number and suffix so it can count up; null when it is not a plain whole number. */
export function splitNumber(v: string): { prefix: string; n: number; suffix: string } | null {
  const m = /^(\D*?)(\d[\d,]*)(\D*)$/.exec(v.trim());
  if (!m) return null;
  const n = Number(m[2].replace(/,/g, ""));
  return Number.isFinite(n) ? { prefix: m[1], n, suffix: m[3] } : null;
}
