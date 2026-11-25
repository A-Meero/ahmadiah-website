import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, Check, Field, Notice } from "@/components/admin/ui";
import { defaultText, getHomeSettings, HERO_INTERVAL_MS, TEXT_FIELDS } from "@/lib/home-settings";
import { saveHome } from "./actions";

export default async function HomeAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const [s, projects] = await Promise.all([
    getHomeSettings(),
    db.project.findMany({ where: { status: "PUBLISHED", coverPath: { not: null } }, select: { id: true, titleEn: true, coverPath: true, featured: true }, orderBy: [{ featured: "desc" }, { sort: "asc" }, { titleEn: "asc" }] }),
  ]);
  const pos = new Map(s.projectIds.map((id, i) => [id, i + 1]));
  const groups = [...new Set(TEXT_FIELDS.map((f) => f.group))];
  const en = defaultText("en"), ar = defaultText("ar");
  const radio = "mt-1 h-4 w-4 accent-[rgb(var(--brand))]";

  return (
    <form action={saveHome} className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">Home page</h1>
          <p className="mt-1 text-sm text-muted">Choose what the top of the home page shows, and edit its wording.</p>
        </div>
        <button className="btn">Save changes</button>
      </div>
      <Notice sp={sp} />

      <Card title="Hero">
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-medium">What should the top of the home page show?</legend>
          <label className="flex cursor-pointer items-start gap-3 border hairline p-4 has-[:checked]:border-brand has-[:checked]:bg-brand/5">
            <input type="radio" name="mode" value="model" defaultChecked={s.mode === "model"} className={radio} />
            <span><span className="font-medium">3D model</span><span className="block text-xs text-muted">The building that rotates as you scroll.</span></span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 border hairline p-4 has-[:checked]:border-brand has-[:checked]:bg-brand/5">
            <input type="radio" name="mode" value="cover" defaultChecked={s.mode === "cover"} className={radio} />
            <span><span className="font-medium">Cover page</span><span className="block text-xs text-muted">A full-screen project photo. Pick two or more projects and the photo changes by itself every {HERO_INTERVAL_MS / 1000} seconds.</span></span>
          </label>
        </fieldset>
      </Card>

      <Card title="Cover page: projects shown">
        <p className="text-sm text-muted">
          Tick the projects whose cover photo should appear. With more than one, they slide automatically every {HERO_INTERVAL_MS / 1000} seconds, in the order given by the small number.
          If nothing is ticked, the featured projects are used. Only published projects that have a cover photo are listed.
        </p>
        {projects.length === 0 ? <p className="text-sm text-muted">No published project has a cover photo yet.</p> : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <li key={p.id} className="border hairline bg-bg">
                <label className="block cursor-pointer has-[:checked]:outline has-[:checked]:outline-2 has-[:checked]:outline-brand">
                  <div className="relative aspect-[16/9] overflow-hidden bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.coverPath!} alt="" loading="lazy" className="h-full w-full object-cover" />
                    <input type="checkbox" name="hero" value={p.id} defaultChecked={pos.has(p.id)} className="absolute start-2 top-2 h-5 w-5 accent-[rgb(var(--brand))]" />
                  </div>
                  <div className="flex items-center justify-between gap-2 p-3 text-sm">
                    <span className="line-clamp-2 font-medium">{p.titleEn}{p.featured && <span className="ms-2 text-xs font-normal text-brand">Featured</span>}</span>
                  </div>
                </label>
                <div className="flex items-center gap-2 border-t hairline px-3 py-2 text-xs text-muted">
                  <label htmlFor={`o-${p.id}`}>Order</label>
                  <input id={`o-${p.id}`} type="number" min={1} max={99} name={`order_${p.id}`} defaultValue={pos.get(p.id) ?? ""} className="input !w-16 !px-2 !py-1" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="3D model (optional)">
        <p className="text-sm text-muted">Used when the hero is set to “3D model”. Without a file, the built-in demo building is shown. Upload a .glb (max 18 MB) to replace it.</p>
        {s.modelPath && <p className="text-sm">Current model: <code className="text-xs">{s.modelPath}</code></p>}
        <label className="block text-sm font-medium">Upload a .glb file<input type="file" name="model" accept=".glb" className="input mt-1" /></label>
        {s.modelPath && <Check label="Remove the uploaded model" name="removeModel" hint="Goes back to the built-in demo building." />}
      </Card>

      <Card title="Home page wording">
        <p className="text-sm text-muted">Leave a box empty to keep the default wording (shown in grey inside the box).</p>
        {groups.map((g) => (
          <div key={g} className="space-y-3 border-t hairline pt-4 first:border-t-0 first:pt-0">
            <h3 className="font-display text-lg">{g}</h3>
            {TEXT_FIELDS.filter((f) => f.group === g).map((f) => (
              <div key={f.key} id={`hf-${f.key}`} className="hf-row grid scroll-mt-6 gap-3 md:grid-cols-2">
                <Field label={`${f.label} (English)`} name={`en_${f.key}`} defaultValue={s.overrides.en[f.key]} placeholder={en[f.key]} rows={f.rows} />
                <Field label={`${f.label} (Arabic)`} name={`ar_${f.key}`} defaultValue={s.overrides.ar[f.key]} placeholder={ar[f.key]} rows={f.rows} rtl />
              </div>
            ))}
          </div>
        ))}
      </Card>

      <div className="flex justify-end"><button className="btn">Save changes</button></div>
    </form>
  );
}
