"use server";
import { gate } from "@/lib/requests";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/slug";
import { saveImage } from "@/lib/media";
import { str } from "@/components/admin/ui";
import { ENTITIES } from "@/lib/admin-entities";
import { applyGalleryOrder } from "@/lib/gallery-order";

const delegate = (model: string) => (db as any)[model];

export async function saveEntity(fd: FormData) {
  const user = await requireUser();
  await gate(user, "entity.save", fd);
  const ent = ENTITIES[str(fd, "entity")];
  if (!ent) redirect("/admin");
  const id = str(fd, "id");
  const intent = str(fd, "intent") || "save";
  const table = delegate(ent.model);
  const back = (q: string) => redirect(`/admin/content/${ent.key}/${id || "new"}?${q}`);

  const existing = id ? await table.findUnique({ where: { id } }) : null;
  const data: Record<string, unknown> = {};
  for (const f of ent.fields) {
    const col = f.col ?? f.name;
    const v = str(fd, f.name);
    if (f.kind === "image") continue;
    if (f.kind === "check") data[col] = fd.get(f.name) === "on";
    else if (f.kind === "number") { if (!v && f.required) back(`error=${encodeURIComponent(`${f.label} is required`)}`); data[col] = v ? Math.trunc(Number(v)) || 0 : 0; }
    else if (f.kind === "float") { const n = Number(v); data[col] = v && Number.isFinite(n) ? n : null; }
    else if (f.kind === "datetime") { const d = v ? new Date(v) : null; data[col] = d && !isNaN(+d) ? d : null; }
    else {
      if (f.required && !v) back(`error=${encodeURIComponent(`${f.label} is required`)}`);
      data[col] = v === "" && f.nullable ? null : v;
    }
  }

  let status = existing?.status ?? "DRAFT";
  if (intent === "publish") status = "PUBLISHED";
  else if (intent === "unpublish") status = "DRAFT";
  else if (intent === "archive") status = "ARCHIVED";
  data.status = status;
  if (status === "PUBLISHED" && ent.model !== "newsArticle") data.verified = true; // publishing = approved
  if (ent.model === "newsArticle" && status === "PUBLISHED" && !data.publishAt) data.publishAt = existing?.publishAt ?? new Date();

  if (ent.hasSlug) {
    const base = slugify(str(fd, ent.slugFrom ?? ent.titleField));
    let slug = existing?.slug && slugify(existing.slug) === base ? existing.slug : base, n = 2;
    while (await table.findFirst({ where: { slug, NOT: id ? { id } : undefined } })) slug = `${base}-${n++}`;
    data.slug = slug;
  }

  const row = existing ? await table.update({ where: { id }, data }) : await table.create({ data });

  try {
    for (const f of ent.fields.filter((x) => x.kind === "image")) {
      const col = f.col ?? f.name;
      const file = fd.get(f.name);
      if (file instanceof File && file.size > 0) await table.update({ where: { id: row.id }, data: { [col]: await saveImage(file, `${ent.imageDir}/${row.id}`, 1600) } });
      else if (fd.get(`remove_${f.name}`) === "on") await table.update({ where: { id: row.id }, data: { [col]: null } });
    }
    if (ent.gallery) {
      const g = delegate(ent.gallery.model), fk = ent.gallery.fk;
      const remove = fd.getAll("removeImage").map(String);
      if (remove.length) await g.deleteMany({ where: { id: { in: remove }, [fk]: row.id } });
      for (const [k, v] of fd.entries()) if (k.startsWith("imgSort_") && !remove.includes(k.slice(8))) await g.updateMany({ where: { id: k.slice(8), [fk]: row.id }, data: { sort: Math.trunc(Number(v)) || 0 } });
      let sort = (await g.count({ where: { [fk]: row.id } })) + 100;
      const added: string[] = [];
      for (const f of fd.getAll("gallery")) if (f instanceof File && f.size > 0) added.push((await g.create({ data: { [fk]: row.id, path: await saveImage(f, `${ent.imageDir}/${row.id}`), sort: sort++ } })).id);
      await applyGalleryOrder(ent.gallery.model, ent.gallery.fk, row.id, str(fd, "galleryOrder"), added);
    }
  } catch (e) {
    redirect(`/admin/content/${ent.key}/${row.id}?error=${encodeURIComponent((e as Error).message)}`);
  }

  await audit(user.id, existing ? (intent === "save" ? "updated" : intent) : "created", ent.singular, row.id, String(data[ent.titleField] ?? ""));
  revalidatePath("/", "layout");
  redirect(`/admin/content/${ent.key}/${row.id}?saved=1`);
}

export async function deleteEntity(fd: FormData) {
  const user = await requireUser();
  await gate(user, "entity.delete", fd);
  const ent = ENTITIES[str(fd, "entity")];
  const id = str(fd, "id");
  if (!ent || !id) redirect("/admin");
  const row = await delegate(ent.model).findUnique({ where: { id } });
  if (row) {
    await delegate(ent.model).delete({ where: { id } });
    await audit(user.id, "deleted", ent.singular, id, String(row[ent.titleField] ?? ""));
  }
  revalidatePath("/", "layout");
  redirect(`/admin/content/${ent.key}?saved=1`);
}
