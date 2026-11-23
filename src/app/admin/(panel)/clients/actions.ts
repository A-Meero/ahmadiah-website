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

export async function saveClient(fd: FormData) {
  const user = await requireUser();
  await gate(user, "client.save", fd);
  const id = str(fd, "id");
  const nameEn = str(fd, "nameEn");
  if (!nameEn) redirect(`/admin/clients/${id || "new"}?error=English name is required`);
  const published = str(fd, "intent") === "publish" || (str(fd, "intent") === "save" && str(fd, "status") === "PUBLISHED");
  const status = str(fd, "intent") === "unpublish" ? "DRAFT" : published ? "PUBLISHED" : id ? str(fd, "status") || "DRAFT" : "DRAFT";
  const data = { nameEn, nameAr: str(fd, "nameAr"), website: str(fd, "website") || null, descEn: str(fd, "descEn"), descAr: str(fd, "descAr"), showOnSite: fd.get("showOnSite") === "on" || str(fd, "intent") === "publish", status }; // publishing a client also puts it on the public Clients page (it was hidden when the tick box was off)
  let slug = slugify(nameEn), n = 2;
  while (await db.client.findFirst({ where: { slug, NOT: id ? { id } : undefined } })) slug = `${slugify(nameEn)}-${n++}`;
  const c = id ? await db.client.update({ where: { id }, data: { ...data, slug } }) : await db.client.create({ data: { ...data, slug } });
  try {
    const icon = fd.get("icon");
    if (icon instanceof File && icon.size > 0) await db.client.update({ where: { id: c.id }, data: { logoPath: await saveImage(icon, `clients/${c.id}`, 512) } });
    else if (fd.get("removeIcon") === "on") await db.client.update({ where: { id: c.id }, data: { logoPath: null } });
  } catch (e) {
    redirect(`/admin/clients/${c.id}?error=${encodeURIComponent((e as Error).message)}`);
  }
  await audit(user.id, id ? "updated" : "created", "client", c.id, nameEn);
  revalidatePath("/", "layout");
  redirect(`/admin/clients/${c.id}?saved=1`);
}

/** Bulk change from the clients list. "publish" also switches the client on for the public Clients page. */
export async function bulkClients(fd: FormData) {
  const user = await requireUser();
  await gate(user, "client.bulk", fd);
  const intent = str(fd, "intent");
  const ids = fd.getAll("ids").map(String).filter(Boolean);
  let where: { id?: { in: string[] }; status?: string } = { id: { in: ids } };
  if (intent === "publishAllDrafts") where = { status: "DRAFT" };
  else if (!ids.length || !["publish", "unpublish", "show", "hide"].includes(intent)) redirect("/admin/clients?error=" + encodeURIComponent("Tick at least one client first."));
  const data = intent === "unpublish" ? { status: "DRAFT", showOnSite: false } : intent === "show" ? { showOnSite: true } : intent === "hide" ? { showOnSite: false } : { status: "PUBLISHED", showOnSite: true };
  const res = await db.client.updateMany({ where, data });
  await audit(user.id, intent === "publishAllDrafts" ? "publish" : intent, "client", "", `${res.count} clients (bulk)`);
  revalidatePath("/", "layout");
  redirect(`/admin/clients?saved=1&n=${res.count}`);
}
