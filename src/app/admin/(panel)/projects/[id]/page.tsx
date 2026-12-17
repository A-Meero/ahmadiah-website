import Link from "next/link";
import { WordEntry } from "@/components/admin/WordTools";
import { IntentButton } from "@/components/admin/Bulk";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Badge, Card, Check, Field, Notice, Select } from "@/components/admin/ui";
import { duplicateProject, saveProject } from "../actions";
import { toDayInput } from "@/lib/dates";
import { monthsLabel, monthsOf } from "@/lib/project-period";

export default async function EditProject({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const p = id === "new" ? null : await db.project.findUnique({ where: { id }, include: { images: { orderBy: { sort: "asc" } } } });
  if (id !== "new" && !p) notFound();
  const [divisions, looseCats, clients] = await Promise.all([db.division.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }], include: { categories: { orderBy: [{ sort: "asc" }, { nameEn: "asc" }] } } }), db.category.findMany({ where: { divisionId: null }, orderBy: { sort: "asc" } }), db.client.findMany({ orderBy: { nameEn: "asc" } })]);

  return (
    <div className="max-w-5xl">
      <p className="text-sm"><Link href="/admin/projects" className="text-brand">← All projects</Link></p>
      <div className="mt-2 flex flex-wrap items-center gap-3"><h1 className="font-display text-3xl">{p ? p.titleEn : "New project"}</h1>{p && <Badge status={p.status} />}
        {p?.status === "PUBLISHED" && <Link href={`/en/projects/${p.slug}`} target="_blank" className="text-sm text-brand">View on site ↗</Link>}</div>
      <div className="mt-4"><Notice sp={sp} /></div>

      <form action={saveProject} className="space-y-6">
        <input type="hidden" name="id" value={p?.id ?? ""} />
        <Card title="Title and summary">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Title (English)" name="titleEn" defaultValue={p?.titleEn} required />
            <Field label="Title (Arabic)" name="titleAr" defaultValue={p?.titleAr} rtl />
            <Field label="Short summary (English)" name="summaryEn" defaultValue={p?.summaryEn} rows={2} />
            <Field label="Short summary (Arabic)" name="summaryAr" defaultValue={p?.summaryAr} rows={2} rtl />
          </div>
          <Field label="URL name" name="slug" defaultValue={p?.slug} hint="Leave empty to generate from the English title." />
        </Card>
        <Card title="Details">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Description (English)" name="descEn" defaultValue={p?.descEn} rows={5} />
            <Field label="Description (Arabic)" name="descAr" defaultValue={p?.descAr} rows={5} rtl />
            <Field label="Key features (English)" name="featuresEn" defaultValue={p?.featuresEn} rows={4} />
            <Field label="Key features (Arabic)" name="featuresAr" defaultValue={p?.featuresAr} rows={4} rtl />
            <Field label="Location (English)" name="locationEn" defaultValue={p?.locationEn} />
            <Field label="Location (Arabic)" name="locationAr" defaultValue={p?.locationAr} rtl />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="block text-sm font-medium">Category (grouped by division)
              <select name="categoryId" defaultValue={p?.categoryId ?? ""} className="input mt-1">
                <option value="">— none —</option>
                {divisions.map((d) => d.categories.length > 0 && <optgroup key={d.id} label={d.nameEn}>{d.categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}</optgroup>)}
                {looseCats.length > 0 && <optgroup label="No division">{looseCats.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}</optgroup>}
              </select>
              <span className="mt-1 block text-xs font-normal text-muted">Divisions and their categories are managed under “Divisions & categories”.</span>
            </label>
            <Select label="Client (from Clients list)" name="clientId" defaultValue={p?.clientId} options={[["", "— none —"], ...clients.map((c) => [c.id, c.nameEn] as [string, string])]} />
            <Field label="Client name as imported" name="clientNameRaw" defaultValue={p?.clientNameRaw} hint="Shown when no client is selected." />
            <Field label="Start date" name="startDate" type="date" defaultValue={toDayInput(p?.startDate)} />
            <Field label="End date (or expected completion)" name="endDate" type="date" defaultValue={toDayInput(p?.endDate)} />
            <Field label="Construction period (months)" name="durationMonths" type="number" defaultValue={p?.durationMonths} hint={`Worked out automatically from the two dates${p && monthsOf(p) ? ` (now: ${monthsLabel(monthsOf(p)!, "en")})` : ""}. Fill in only when the dates are not known.`} />
            <Select label="Branch (Projects menu)" name="country" defaultValue={p?.country ?? "KW"} options={[["KW", "Kuwait"], ["SA", "KSA (Saudi Arabia)"], ["OTHER", "Other (only under All projects)"]]} />
            <Select label="Project status" name="projectStatus" defaultValue={p?.projectStatus} options={[["COMPLETED", "Completed"], ["ONGOING", "Ongoing"]]} />
            <Field label="Contract value" name="contractValue" defaultValue={p?.contractValue} />
          </div>
          <Check label="Show contract value on the website" name="showContractValue" defaultChecked={p?.showContractValue} hint="Off by default. Only switch on once management approves publishing it." />
        </Card>
        <Card title="Images">
          {p?.coverPath && <img src={p.coverPath} alt="" className="h-32 w-auto border hairline" />}
          <label className="block text-sm font-medium">Cover image<input type="file" name="cover" accept="image/*" className="input mt-1" /></label>
          <label className="block text-sm font-medium">Add gallery images (several allowed)<input type="file" name="gallery" accept="image/*" multiple className="input mt-1" /></label>
          {p && p.images.length > 0 && <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">{p.images.map((im) => (
            <li key={im.id} className="text-xs"><img src={im.path} alt="" className="aspect-square w-full object-cover" /><label className="mt-1 flex items-center gap-1"><input type="checkbox" name="removeImage" value={im.id} /> Remove</label></li>))}</ul>}
        </Card>
        <Card title="3D model (optional)">
          <p className="text-sm text-muted">Upload a <strong>.glb</strong> file (max 18 MB). Visitors can drag to rotate it on the project page. Leave empty for no 3D viewer.</p>
          {p?.modelPath && <p className="text-sm">Current model: <a href={p.modelPath} className="text-brand underline" target="_blank" rel="noreferrer">{p.modelPath.split("/").pop()}</a></p>}
          <label className="block text-sm font-medium">3D model file<input type="file" name="model" accept=".glb,model/gltf-binary" className="input mt-1" /></label>
          {p?.modelPath && <Check label="Remove the current 3D model" name="removeModel" />}
        </Card>
        <Card title="Visibility and SEO">
          <Check label="Featured on the homepage" name="featured" defaultChecked={p?.featured} />
          <Check label="Information verified by management" name="verified" defaultChecked={p?.verified} hint="Internal note only. It is not shown on the website." />
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="SEO title (English)" name="seoTitleEn" defaultValue={p?.seoTitleEn} /><Field label="SEO title (Arabic)" name="seoTitleAr" defaultValue={p?.seoTitleAr} rtl />
            <Field label="SEO description (English)" name="seoDescEn" defaultValue={p?.seoDescEn} rows={2} /><Field label="SEO description (Arabic)" name="seoDescAr" defaultValue={p?.seoDescAr} rows={2} rtl />
          </div>
        </Card>
        <div className="sticky bottom-0 flex flex-wrap gap-3 border-t hairline bg-bg py-4">
          <IntentButton intent="save" className="btn btn-ghost">Save draft</IntentButton>
          <IntentButton intent="review" className="btn btn-ghost">Submit for review</IntentButton>
          <IntentButton intent="publish" className="btn">{p?.status === "PUBLISHED" ? "Save & keep published" : "Publish"}</IntentButton>
          {p?.status === "PUBLISHED" && <IntentButton intent="unpublish" className="btn btn-ghost">Unpublish</IntentButton>}
          {p && p.status !== "ARCHIVED" && <IntentButton intent="archive" className="btn btn-ghost">Archive</IntentButton>}
        </div>
      </form>
      {p && <form action={duplicateProject} className="mt-2"><input type="hidden" name="id" value={p.id} /><button className="text-sm text-brand">Duplicate this project</button></form>}
      {p && <WordEntry type="projects" id={p.id} returnTo={`/admin/projects/${p.id}`} />}
    </div>
  );
}
