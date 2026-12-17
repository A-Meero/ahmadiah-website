"use server";
import { gate } from "@/lib/requests";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/slug";
import { saveImage, saveModel } from "@/lib/media";
import { fromDayInput } from "@/lib/dates";
import { str } from "@/components/admin/ui";
import { applyGalleryOrder } from "@/lib/gallery-order";

async function uniqueSlug(base: string, id: string) {
  let slug = base, n = 2;
  while (await db.project.findFirst({ where: { slug, NOT: id ? { id } : undefined } })) slug = `${base}-${n++}`;
  return slug;
}

export async function saveProject(fd: FormData) {
  const user = await requireUser();
  await gate(user, "project.save", fd);
  const id = str(fd, "id");
  const intent = str(fd, "intent") || "save";
  const back = (q: string) => redirect(`/admin/projects/${id || "new"}?${q}`);
  const titleEn = str(fd, "titleEn");
  if (!titleEn) back("error=English title is required");
  const startDate = fromDayInput(str(fd, "startDate")), endDate = fromDayInput(str(fd, "endDate"));
  if (startDate && endDate && endDate < startDate) back("error=" + encodeURIComponent("The end date cannot be before the start date."));
  const dm = Math.trunc(Number(str(fd, "durationMonths")));
  const durationMonths = dm > 0 && dm < 600 ? dm : null;

  const existing = id ? await db.project.findUnique({ where: { id } }) : null;
  let status = existing?.status ?? "DRAFT";
  if (intent === "publish") status = "PUBLISHED"; else if (intent === "unpublish") status = "DRAFT";
  else if (intent === "archive") status = "ARCHIVED"; else if (intent === "review") status = "REVIEW";

  const data = {
    titleEn, titleAr: str(fd, "titleAr"), summaryEn: str(fd, "summaryEn"), summaryAr: str(fd, "summaryAr"),
    descEn: str(fd, "descEn"), descAr: str(fd, "descAr"), featuresEn: str(fd, "featuresEn"), featuresAr: str(fd, "featuresAr"),
    locationEn: str(fd, "locationEn"), locationAr: str(fd, "locationAr"),
    country: ["KW", "SA", "OTHER"].includes(str(fd, "country")) ? str(fd, "country") : "KW",
    clientId: str(fd, "clientId") || null, clientNameRaw: str(fd, "clientNameRaw"),
    contractValue: str(fd, "contractValue"), showContractValue: fd.get("showContractValue") === "on",
    startDate, endDate, durationMonths, projectStatus: str(fd, "projectStatus") === "ONGOING" ? "ONGOING" : "COMPLETED",
    categoryId: str(fd, "categoryId") || null, featured: fd.get("featured") === "on", verified: fd.get("verified") === "on",
    seoTitleEn: str(fd, "seoTitleEn"), seoTitleAr: str(fd, "seoTitleAr"), seoDescEn: str(fd, "seoDescEn"), seoDescAr: str(fd, "seoDescAr"),
    status, publishedAt: status === "PUBLISHED" ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null,
  };
  const slug = await uniqueSlug(slugify(str(fd, "slug") || titleEn), id);

  const p = existing
    ? await db.project.update({ where: { id }, data: { ...data, slug } })
    : await db.project.create({ data: { ...data, slug } });

  try {
    const cover = fd.get("cover");
    if (cover instanceof File && cover.size > 0) await db.project.update({ where: { id: p.id }, data: { coverPath: await saveImage(cover, `projects/${p.id}`) } });
    else if (fd.get("removeCover") === "on") await db.project.update({ where: { id: p.id }, data: { coverPath: null } });
    const model = fd.get("model");
    if (model instanceof File && model.size > 0) await db.project.update({ where: { id: p.id }, data: { modelPath: await saveModel(model, `projects/${p.id}`) } });
    else if (fd.get("removeModel") === "on") await db.project.update({ where: { id: p.id }, data: { modelPath: null } });
    const remove = fd.getAll("removeImage").map(String);
    if (remove.length) await db.projectImage.deleteMany({ where: { id: { in: remove }, projectId: p.id } });
    const gallery = fd.getAll("gallery").filter((f): f is File => f instanceof File && f.size > 0);
    let sort = await db.projectImage.count({ where: { projectId: p.id } });
    const added: string[] = [];
    for (const f of gallery) added.push((await db.projectImage.create({ data: { projectId: p.id, path: await saveImage(f, `projects/${p.id}`), sort: sort++ } })).id);
    await applyGalleryOrder("projectImage", "projectId", p.id, str(fd, "galleryOrder"), added);
  } catch (e) {
    redirect(`/admin/projects/${p.id}?error=${encodeURIComponent((e as Error).message)}`);
  }

  await audit(user.id, existing ? (intent === "save" ? "updated" : intent) : "created", "project", p.id, titleEn);
  revalidatePath("/", "layout");
  redirect(`/admin/projects/${p.id}?saved=1`);
}

export async function duplicateProject(fd: FormData) {
  const user = await requireUser();
  await gate(user, "project.duplicate", fd);
  const src = await db.project.findUnique({ where: { id: str(fd, "id") }, include: { images: true } });
  if (!src) redirect("/admin/projects");
  const { id: _i, oldId: _o, createdAt: _c, updatedAt: _u, images, slug, ...rest } = src;
  const copy = await db.project.create({
    data: { ...rest, titleEn: `${src.titleEn} (copy)`, slug: await uniqueSlug(`${slug}-copy`, ""), status: "DRAFT", publishedAt: null, featured: false,
      images: { create: images.map((im) => ({ path: im.path, altEn: im.altEn, altAr: im.altAr, sort: im.sort })) } },
  });
  await audit(user.id, "duplicated", "project", copy.id, src.titleEn);
  redirect(`/admin/projects/${copy.id}?saved=1`);
}

/** Bulk status change from the projects list: selected rows, or every draft at once. */
export async function bulkProjects(fd: FormData) {
  const user = await requireUser();
  await gate(user, "project.bulk", fd);
  const intent = str(fd, "intent");
  const ids = fd.getAll("ids").map(String).filter(Boolean);
  let count = 0;
  if (intent === "publishAllDrafts") {
    const drafts = await db.project.findMany({ where: { status: { in: ["DRAFT", "REVIEW"] } }, select: { id: true, publishedAt: true } });
    for (const d of drafts) await db.project.update({ where: { id: d.id }, data: { status: "PUBLISHED", publishedAt: d.publishedAt ?? new Date() } });
    count = drafts.length;
  } else if (ids.length && (intent === "publish" || intent === "unpublish" || intent === "archive")) {
    const rows = await db.project.findMany({ where: { id: { in: ids } }, select: { id: true, publishedAt: true } });
    for (const r of rows) await db.project.update({ where: { id: r.id }, data: intent === "publish" ? { status: "PUBLISHED", publishedAt: r.publishedAt ?? new Date() } : { status: intent === "archive" ? "ARCHIVED" : "DRAFT" } });
    count = rows.length;
  } else {
    redirect("/admin/projects?error=" + encodeURIComponent("Tick at least one project first."));
  }
  await audit(user.id, intent === "publishAllDrafts" ? "publish" : intent, "project", "", `${count} projects (bulk)`);
  revalidatePath("/", "layout");
  redirect(`/admin/projects?saved=1&n=${count}`);
}
