"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { saveImage } from "@/lib/media";
import { BRAND_KEYS } from "@/lib/brand-settings";

const FIELDS = [["markLight", "mark-light"], ["markDark", "mark-dark"], ["fullLight", "full-light"], ["fullDark", "full-dark"]] as const;

export async function saveBranding(fd: FormData) {
  const user = await requireAdmin();
  const errors: string[] = [];
  for (const [key, field] of FIELDS) {
    const file = fd.get(field), dbKey = BRAND_KEYS[key];
    try {
      if (file instanceof File && file.size > 0) {
        const url = await saveImage(file, "brand", 1400);
        await db.siteSetting.upsert({ where: { key: dbKey }, update: { value: url }, create: { key: dbKey, value: url } });
      } else if (fd.get(`remove-${field}`) === "on") await db.siteSetting.deleteMany({ where: { key: dbKey } });
    } catch (e) { errors.push((e as Error).message); }
  }
  await audit(user.id, "updated", "branding", "", "Logo");
  revalidatePath("/", "layout");
  redirect(errors.length ? `/admin/branding?error=${encodeURIComponent(errors.join(" "))}` : "/admin/branding?saved=1");
}
