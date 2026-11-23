"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, hashPassword, passwordProblem } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str } from "@/components/admin/ui";

export async function createUser(fd: FormData) {
  const admin = await requireAdmin();
  const email = str(fd, "email").toLowerCase(), name = str(fd, "name"), password = String(fd.get("password") ?? "");
  const r = str(fd, "role"); const role = r === "ADMIN" || r === "DATA_ENTRY" ? r : "MANAGER";
  if (!/^\S+@\S+\.\S+$/.test(email) || !name) redirect("/admin/users?error=Name and a valid email are required");
  const prob = passwordProblem(password); if (prob) redirect(`/admin/users?error=${encodeURIComponent(prob)}`);
  if (await db.user.findUnique({ where: { email } })) redirect("/admin/users?error=That email already exists");
  const u = await db.user.create({ data: { email, name, role, passwordHash: await hashPassword(password) } });
  await audit(admin.id, "created", "user", u.id, email);
  revalidatePath("/admin/users"); redirect("/admin/users?saved=1");
}

export async function setActive(fd: FormData) {
  const admin = await requireAdmin(); const id = str(fd, "id"); const active = str(fd, "active") === "1";
  if (id === admin.id) redirect("/admin/users?error=You cannot deactivate your own account");
  await db.user.update({ where: { id }, data: { active } });
  if (!active) await db.session.deleteMany({ where: { userId: id } });
  await audit(admin.id, active ? "activated" : "deactivated", "user", id);
  revalidatePath("/admin/users"); redirect("/admin/users?saved=1");
}

export async function resetPassword(fd: FormData) {
  const admin = await requireAdmin(); const id = str(fd, "id"); const pw = String(fd.get("password") ?? "");
  const prob = passwordProblem(pw); if (prob) redirect(`/admin/users?error=${encodeURIComponent(prob)}`);
  await db.user.update({ where: { id }, data: { passwordHash: await hashPassword(pw) } });
  await db.session.deleteMany({ where: { userId: id } });
  await audit(admin.id, "reset password for", "user", id);
  redirect("/admin/users?saved=1");
}

export async function setRole(fd: FormData) {
  const admin = await requireAdmin(); const id = str(fd, "id"); const r = str(fd, "role");
  const role = r === "ADMIN" || r === "DATA_ENTRY" ? r : "MANAGER";
  if (id === admin.id) redirect("/admin/users?error=You cannot change your own role");
  await db.user.update({ where: { id }, data: { role } });
  await db.session.deleteMany({ where: { userId: id } }); // they sign in again with the new permissions
  await audit(admin.id, `changed role to ${role} for`, "user", id);
  revalidatePath("/admin/users"); redirect("/admin/users?saved=1");
}
