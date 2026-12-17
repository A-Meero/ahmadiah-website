import Link from "next/link";
import { WordEntry } from "@/components/admin/WordTools";
import { IntentButton } from "@/components/admin/Bulk";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Badge, Card, Check, Field, Notice, Select } from "@/components/admin/ui";
import ClientMark from "@/components/ClientMark";
import { ENTITIES } from "@/lib/admin-entities";
import { deleteEntity, saveEntity } from "../actions";

const toLocalInput = (d: Date | null | undefined) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

export default async function EditContent({ params, searchParams }: { params: Promise<{ entity: string; id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const { entity, id } = await params; const sp = await searchParams;
  const ent = ENTITIES[entity];
  if (!ent) notFound();
  const row: any = id === "new" ? null : await (db as any)[ent.model].findUnique({ where: { id } });
  if (id !== "new" && !row) notFound();
  const published = row?.status === "PUBLISHED";
  const divisions = ent.fields.some((f) => f.dynamic === "divisions") ? await db.division.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }] }) : [];
  const groups = ent.fields.some((f) => f.dynamic === "subsidiaryGroups") ? await db.subsidiaryGroup.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }] }) : [];
  const gallery: any[] = ent.gallery && row ? await (db as any)[ent.gallery.model].findMany({ where: { [ent.gallery.fk]: row.id }, orderBy: { sort: "asc" } }) : [];

  return (
    <div className="max-w-3xl">
      <Link href={`/admin/content/${ent.key}`} className="text-sm text-brand">← All {ent.plural.toLowerCase()}</Link>
      <div className="mt-2 flex items-center gap-3"><h1 className="font-display text-3xl">{row ? row[ent.titleField] : `New ${ent.singular}`}</h1>{row && <Badge status={row.status} />}</div>
      <div className="mt-4"><Notice sp={sp} /></div>
      <form action={saveEntity} className="space-y-6">
        <input type="hidden" name="entity" value={ent.key} /><input type="hidden" name="id" value={row?.id ?? ""} />
        <Card>
          <div className="grid gap-4 md:grid-cols-2">
            {ent.fields.map((f) => {
              const col = f.col ?? f.name; const v = row?.[col];
              const span = f.kind === "textarea" && (f.rows ?? 0) >= 5 ? "md:col-span-2" : "";
              if (f.kind === "select" && f.dynamic === "subsidiaryGroups") return <div key={f.name} className={span}><Select label={f.label} name={f.name} defaultValue={v ?? ""} options={[["", "— no group —"], ...groups.map((x) => [x.id, x.status === "PUBLISHED" ? x.nameEn : `${x.nameEn} (draft)`] as [string, string])]} />{f.hint && <p className="mt-1 text-xs text-muted">{f.hint}</p>}</div>;
              if (f.kind === "select" && f.dynamic === "divisions") return <div key={f.name} className={span}><Select label={f.label} name={f.name} defaultValue={v ?? ""} options={[["", "— none —"], ...divisions.map((x) => [x.id, x.nameEn] as [string, string])]} />{f.hint && <p className="mt-1 text-xs text-muted">{f.hint}</p>}</div>;
              if (f.kind === "select") return <div key={f.name} className={span}><Select label={f.label} name={f.name} defaultValue={v ?? f.options?.[0][0]} options={f.options!} /></div>;
              if (f.kind === "check") return <div key={f.name} className="md:col-span-2"><Check label={f.label} name={f.name} defaultChecked={!!v} hint={f.hint} /></div>;
              if (f.kind === "image") return (
                <div key={f.name} className="md:col-span-2">
                  <p className="text-sm font-medium">{f.label}</p>
                  <div className="mt-2 flex items-center gap-4">
                    {(ent.key === "subsidiaries" && f.name === "logo") || ent.key === "people"
                      ? <ClientMark name={row?.[ent.titleField] ?? "?"} src={v} size={64} />
                      // eslint-disable-next-line @next/next/no-img-element
                      : v ? <img src={v} alt="" className="h-16 w-24 border hairline object-cover" /> : null}
                    <div className="space-y-2">
                      <input type="file" name={f.name} accept="image/*" className="text-sm" />
                      {v && <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" name={`remove_${f.name}`} /> Remove current image</label>}
                    </div>
                  </div>
                  {f.hint && <p className="mt-1 text-xs text-muted">{f.hint}</p>}
                </div>
              );
              const dv = f.kind === "datetime" ? toLocalInput(v) : v;
              return <div key={f.name} className={span}><Field label={f.label} name={f.name} defaultValue={dv} type={f.kind === "datetime" ? "datetime-local" : f.kind === "number" || f.kind === "float" ? "number" : f.kind === "url" ? "url" : f.kind === "email" ? "email" : "text"} rtl={f.rtl} required={f.required} rows={f.kind === "textarea" ? f.rows ?? 3 : undefined} hint={f.hint} /></div>;
            })}
          </div>
        </Card>
        {ent.gallery && (
          <Card title={ent.gallery.label}>
            <p className="text-sm text-muted">{ent.gallery.hint}</p>
            <label className="block text-sm font-medium">Add pictures (several allowed)<input type="file" name="gallery" accept="image/*" multiple className="input mt-1" /></label>
            {gallery.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {gallery.map((im) => (
                  <li key={im.id} className="text-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={im.path} alt="" className="aspect-[4/3] w-full object-cover" />
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <label className="flex items-center gap-1">Order <input type="number" name={`imgSort_${im.id}`} defaultValue={im.sort} className="input !w-14 !px-1 !py-0.5" /></label>
                      <label className="flex items-center gap-1"><input type="checkbox" name="removeImage" value={im.id} /> Remove</label>
                    </div>
                  </li>))}
              </ul>
            )}
          </Card>
        )}
        <div className="flex flex-wrap gap-3">
          <IntentButton intent="save" className="btn btn-ghost">Save</IntentButton>
          <IntentButton intent="publish" className="btn">{published ? "Save & keep published" : "Publish"}</IntentButton>
          {published && <IntentButton intent="unpublish" className="btn btn-ghost">Unpublish</IntentButton>}
          {ent.statuses.includes("ARCHIVED") && row && row.status !== "ARCHIVED" && <IntentButton intent="archive" className="btn btn-ghost">Archive</IntentButton>}
        </div>
      </form>
      {row && <WordEntry type={ent.key} id={row.id} returnTo={`/admin/content/${ent.key}/${row.id}`} />}
      {row && (
        <form action={deleteEntity} className="mt-10 border-t hairline pt-6">
          <input type="hidden" name="entity" value={ent.key} /><input type="hidden" name="id" value={row.id} />
          <button className="text-sm text-brand underline">Delete this {ent.singular}</button>
        </form>
      )}
    </div>
  );
}
