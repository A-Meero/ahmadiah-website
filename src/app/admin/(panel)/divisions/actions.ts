"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/slug";
import { str } from "@/components/admin/ui";

const done = (msg = "") => { revalidatePath("/", "layout"); redirect(`/admin/divisions?saved=1${msg ? `&msg=${encodeURIComponent(msg)}` : ""}`); };
const fail = (m: string) => redirect(`/admin/divisions?error=${encodeURIComponent(m)}`);
const num = (fd: FormData, k: string) => Math.trunc(Number(str(fd, k))) || 0;

export async function saveDivision(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id"), nameEn = str(fd, "nameEn");
  if (!nameEn) fail("The division needs an English name.");
  let slug = slugify(nameEn), n = 2;
  while (await db.division.findFirst({ where: { slug, NOT: id ? { id } : undefined } })) slug = `${slugify(nameEn)}-${n++}`;
  const data = { nameEn, nameAr: str(fd, "nameAr"), descEn: str(fd, "descEn"), descAr: str(fd, "descAr"), sort: num(fd, "sort") };
  const d = id ? await db.division.update({ where: { id }, data: { ...data, slug } }) : await db.division.create({ data: { ...data, slug } });
  await audit(user.id, id ? "updated" : "created", "division", d.id, nameEn);
  done();
}

export async function deleteDivision(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id");
  const d = await db.division.findUnique({ where: { id } });
  if (d) { await db.division.delete({ where: { id } }); await audit(user.id, "deleted", "division", id, d.nameEn); }
  done("Its categories were kept and are now listed under “No division”.");
}

export async function saveCategory(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id"), nameEn = str(fd, "nameEn");
  if (!nameEn) fail("The category needs an English name.");
  let slug = slugify(nameEn), n = 2;
  while (await db.category.findFirst({ where: { slug, NOT: id ? { id } : undefined } })) slug = `${slugify(nameEn)}-${n++}`;
  const divisionId = str(fd, "divisionId") || null;
  const data = { nameEn, nameAr: str(fd, "nameAr"), sort: num(fd, "sort"), divisionId };
  const c = id ? await db.category.update({ where: { id }, data: { ...data, slug } }) : await db.category.create({ data: { ...data, slug } });
  await audit(user.id, id ? "updated" : "created", "category", c.id, nameEn);
  done();
}

export async function deleteCategory(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id");
  const c = await db.category.findUnique({ where: { id }, include: { _count: { select: { projects: true } } } });
  if (c) { await db.category.delete({ where: { id } }); await audit(user.id, "deleted", "category", id, c.nameEn); }
  done(c && c._count.projects ? `${c._count.projects} project(s) are now without a category.` : "");
}
