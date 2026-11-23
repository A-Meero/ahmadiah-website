import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

/** Logos uploaded in Admin > Logo. Stored in the SiteSetting table; empty = the files in /public/brand are used. */
export const BRAND_KEYS = { markLight: "brand.mark.light", markDark: "brand.mark.dark", fullLight: "brand.full.light", fullDark: "brand.full.dark" } as const;
export type BrandOverrides = { markLight: string | null; markDark: string | null; fullLight: string | null; fullDark: string | null };

export const getBrandOverrides = unstable_cache(async (): Promise<BrandOverrides> => {
  const rows = await db.siteSetting.findMany({ where: { key: { in: Object.values(BRAND_KEYS) } } });
  const m = new Map(rows.map((r) => [r.key, r.value]));
  return { markLight: m.get(BRAND_KEYS.markLight) || null, markDark: m.get(BRAND_KEYS.markDark) || null, fullLight: m.get(BRAND_KEYS.fullLight) || null, fullDark: m.get(BRAND_KEYS.fullDark) || null };
}, ["brand-v1"], { revalidate: 60, tags: ["home"] });
