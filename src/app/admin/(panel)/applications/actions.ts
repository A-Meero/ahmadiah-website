"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireManager } from "@/lib/auth";
import { audit } from "@/lib/audit";
export async function toggleApplication(fd: FormData) {
  const u = await requireManager(); const id = String(fd.get("id"));
  const a = await db.application.findUnique({ where: { id } }); if (!a) return;
  await db.application.update({ where: { id }, data: { handled: !a.handled } });
  await audit(u.id, a.handled ? "reopened" : "handled", "application", id, a.name);
  revalidatePath("/admin/applications");
}
