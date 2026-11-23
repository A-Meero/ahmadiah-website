"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireManager } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function toggleVendor(fd: FormData) {
  const u = await requireManager(); const id = String(fd.get("id"));
  const v = await db.vendorSubmission.findUnique({ where: { id } }); if (!v) return;
  await db.vendorSubmission.update({ where: { id }, data: { handled: !v.handled } });
  await audit(u.id, v.handled ? "reopened" : "handled", "vendor", id, v.company);
  revalidatePath("/admin/vendors");
}
