import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { Notice } from "@/components/admin/ui";
import { WordLink, WordList } from "@/components/admin/WordTools";
import { deleteCategory, deleteDivision, saveCategory, saveDivision } from "./actions";

type Cat = { id: string; nameEn: string; nameAr: string; sort: number; divisionId: string | null; _count: { projects: number } };

function CategoryRow({ c, divisionId, divisions }: { c?: Cat; divisionId: string | null; divisions: { id: string; nameEn: string }[] }) {
  return (
    <form action={saveCategory} className="grid items-end gap-2 md:grid-cols-[1.2fr_1.2fr_1fr_5rem_auto]">
      <input type="hidden" name="id" value={c?.id ?? ""} />
      <label className="text-xs text-muted">Name (English)<input name="nameEn" defaultValue={c?.nameEn} required className="input mt-1 !py-1.5" /></label>
      <label className="text-xs text-muted">Name (Arabic)<input name="nameAr" defaultValue={c?.nameAr} dir="rtl" className="input mt-1 !py-1.5" /></label>
      <label className="text-xs text-muted">Division
        <select name="divisionId" defaultValue={c?.divisionId ?? divisionId ?? ""} className="input mt-1 !py-1.5"><option value="">No division</option>{divisions.map((d) => <option key={d.id} value={d.id}>{d.nameEn}</option>)}</select>
      </label>
      <label className="text-xs text-muted">Order<input name="sort" type="number" defaultValue={c?.sort ?? 0} className="input mt-1 !py-1.5" /></label>
      <div className="flex items-center gap-3 pb-1.5 text-sm">
        <button className="text-brand font-semibold">{c ? "Save" : "Add category"}</button>
        {c && <button formAction={deleteCategory} className="text-muted hover:text-brand" title={c._count.projects ? `${c._count.projects} project(s) use this category` : ""}>Delete</button>}
        {c && <WordLink type="categories" id={c.id} />}
        {c && <span className="text-xs text-muted">{c._count.projects} project{c._count.projects === 1 ? "" : "s"}</span>}
      </div>
    </form>
  );
}

export default async function Divisions({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [divisions, loose] = await Promise.all([
    db.division.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }], include: { categories: { orderBy: [{ sort: "asc" }, { nameEn: "asc" }], include: { _count: { select: { projects: true } } } } } }),
    db.category.findMany({ where: { divisionId: null }, orderBy: [{ sort: "asc" }, { nameEn: "asc" }], include: { _count: { select: { projects: true } } } }),
  ]);
  const opts = divisions.map((d) => ({ id: d.id, nameEn: d.nameEn }));
  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="font-display text-3xl">Divisions & categories</h1>
        <p className="mt-2 text-sm text-muted">The company is split into divisions, and each division has its own project categories. A project picks one category (and so belongs to that category’s division). On the website, visitors filter projects by division, then by category.</p>
      </div>
      <WordList type="divisions" returnTo="/admin/divisions" allLabel="Download all divisions as Word (.zip)" blankLabel="Blank document for a new division"
        more={[{ type: "categories", allLabel: "Download all categories as Word (.zip)", blankLabel: "Blank document for a new category" }]} />
      <Notice sp={sp} />

      {divisions.map((d) => (
        <section key={d.id} className="border hairline bg-raised p-6">
          <form action={saveDivision} className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="id" value={d.id} />
            <label className="text-sm font-medium">Division name (English)<input name="nameEn" defaultValue={d.nameEn} required className="input mt-1" /></label>
            <label className="text-sm font-medium">Division name (Arabic)<input name="nameAr" defaultValue={d.nameAr} dir="rtl" className="input mt-1" /></label>
            <label className="text-sm font-medium">Description (English)<textarea name="descEn" defaultValue={d.descEn} rows={2} className="input mt-1" /></label>
            <label className="text-sm font-medium">Description (Arabic)<textarea name="descAr" defaultValue={d.descAr} rows={2} dir="rtl" className="input mt-1" /></label>
            <label className="w-28 text-sm font-medium">Order<input name="sort" type="number" defaultValue={d.sort} className="input mt-1" /></label>
            <div className="flex items-end gap-4 text-sm"><button className="btn">Save division</button><button formAction={deleteDivision} className="text-muted hover:text-brand">Delete division</button><WordLink type="divisions" id={d.id} /></div>
          </form>
          <div className="mt-6 space-y-3 border-t hairline pt-5">
            <h3 className="font-display text-lg">Categories in {d.nameEn}</h3>
            {d.categories.length === 0 && <p className="text-sm text-muted">No categories yet.</p>}
            {d.categories.map((c) => <CategoryRow key={c.id} c={c} divisionId={d.id} divisions={opts} />)}
            <div className="border-t hairline pt-3"><CategoryRow divisionId={d.id} divisions={opts} /></div>
          </div>
        </section>
      ))}

      <section className="border hairline bg-raised p-6">
        <h2 className="font-display text-xl">Add a division</h2>
        <form action={saveDivision} className="mt-4 grid gap-3 md:grid-cols-2">
          <input type="hidden" name="id" value="" />
          <label className="text-sm font-medium">Name (English)<input name="nameEn" required className="input mt-1" /></label>
          <label className="text-sm font-medium">Name (Arabic)<input name="nameAr" dir="rtl" className="input mt-1" /></label>
          <label className="text-sm font-medium">Description (English)<textarea name="descEn" rows={2} className="input mt-1" /></label>
          <label className="text-sm font-medium">Description (Arabic)<textarea name="descAr" rows={2} dir="rtl" className="input mt-1" /></label>
          <label className="w-28 text-sm font-medium">Order<input name="sort" type="number" defaultValue={divisions.length} className="input mt-1" /></label>
          <div className="flex items-end"><button className="btn">Add division</button></div>
        </form>
      </section>

      <section className="border hairline bg-raised p-6">
        <h2 className="font-display text-xl">Categories without a division</h2>
        <p className="mt-1 text-sm text-muted">Existing categories start here. Pick a division in the “Division” box and press Save to move one into a division.</p>
        <div className="mt-4 space-y-3">
          {loose.length === 0 && <p className="text-sm text-muted">None. Every category belongs to a division.</p>}
          {loose.map((c) => <CategoryRow key={c.id} c={c} divisionId={null} divisions={opts} />)}
          <div className="border-t hairline pt-3"><CategoryRow divisionId={null} divisions={opts} /></div>
        </div>
      </section>
    </div>
  );
}
