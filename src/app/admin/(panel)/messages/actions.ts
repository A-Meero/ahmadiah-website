"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireManager } from "@/lib/auth";
import { audit } from "@/lib/audit";
export async function toggleMessage(fd: FormData) {
  const u = await requireManager(); const id = String(fd.get("id"));
  const m = await db.contactSubmission.findUnique({ where: { id } }); if (!m) return;
  await db.contactSubmission.update({ where: { id }, data: { handled: !m.handled } });
  await audit(u.id, m.handled ? "reopened" : "handled", "message", id, `${m.firstName} ${m.lastName}`);
  revalidatePath("/admin/messages");
}
