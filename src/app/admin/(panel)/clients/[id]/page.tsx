import Link from "next/link";
import { WordEntry } from "@/components/admin/WordTools";
import { IntentButton } from "@/components/admin/Bulk";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, Check, Field, Notice } from "@/components/admin/ui";
import ClientMark from "@/components/ClientMark";
import { saveClient } from "../actions";

export default async function EditClient({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const { id } = await params; const sp = await searchParams;
  const c = id === "new" ? null : await db.client.findUnique({ where: { id } });
  if (id !== "new" && !c) notFound();
  return (
    <div className="max-w-3xl">
      <Link href="/admin/clients" className="text-sm text-brand">← All clients</Link>
      <h1 className="mt-2 font-display text-3xl">{c ? c.nameEn : "New client"}</h1>
      <div className="mt-4"><Notice sp={sp} /></div>
      <form action={saveClient} className="space-y-6">
        <input type="hidden" name="id" value={c?.id ?? ""} /><input type="hidden" name="status" value={c?.status ?? "DRAFT"} />
        <Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name (English)" name="nameEn" defaultValue={c?.nameEn} required /><Field label="Name (Arabic)" name="nameAr" defaultValue={c?.nameAr} rtl />
            <Field label="Description (English)" name="descEn" defaultValue={c?.descEn} rows={3} /><Field label="Description (Arabic)" name="descAr" defaultValue={c?.descAr} rows={3} rtl />
          </div>
          <Field label="Website" name="website" defaultValue={c?.website} type="url" />
          <div>
            <p className="text-sm font-medium">Client icon</p>
            <div className="mt-2 flex items-center gap-4">
              <ClientMark name={c?.nameEn ?? "?"} src={c?.logoPath} size={72} />
              <div className="space-y-2">
                <input type="file" name="icon" accept="image/*" className="text-sm" />
                {c?.logoPath && <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" name="removeIcon" /> Remove current icon (a monogram is used instead)</label>}
              </div>
            </div>
            <p className="mt-1 text-xs text-muted">Square logo or icon works best (PNG, JPG, WebP or SVG, resized automatically). Shown on the Home page, the Clients page and in this admin.</p>
          </div>
          <Check label="Show on the public Clients page" name="showOnSite" defaultChecked={c?.showOnSite} hint="Only switch on for clients approved for publication. The client must also be Published." />
        </Card>
        <div className="flex gap-3"><IntentButton intent="save" className="btn btn-ghost">Save</IntentButton><IntentButton intent="publish" className="btn">Publish</IntentButton>
          {c?.status === "PUBLISHED" && <IntentButton intent="unpublish" className="btn btn-ghost">Unpublish</IntentButton>}</div>
      </form>
      {c && <WordEntry type="clients" id={c.id} returnTo={`/admin/clients/${c.id}`} />}
    </div>
  );
}
