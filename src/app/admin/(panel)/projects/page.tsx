import Link from "next/link";
import { WordList } from "@/components/admin/WordTools";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Badge, Notice } from "@/components/admin/ui";
import { IntentButton, ConfirmButton, SelectAll } from "@/components/admin/Bulk";
import { bulkProjects } from "./actions";

export default async function ProjectsAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = {
    ...(sp.q ? { OR: [{ titleEn: { contains: sp.q } }, { titleAr: { contains: sp.q } }] } : {}),
    ...(sp.status ? { status: sp.status } : {}),
  };
  const [items, total] = await Promise.all([
    db.project.findMany({ where, include: { category: true }, orderBy: { updatedAt: "desc" }, skip: (page - 1) * 25, take: 25 }),
    db.project.count({ where }),
  ]);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-3xl">Projects <span className="text-base text-muted">({total})</span></h1>
        <Link href="/admin/projects/new" className="btn">New project</Link></div>
      <form className="mt-6 flex flex-wrap gap-3">
        <input name="q" defaultValue={sp.q} placeholder="Search by title" className="input max-w-xs" />
        <select name="status" defaultValue={sp.status ?? ""} className="input w-auto"><option value="">All statuses</option>
          {["DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"].map((s) => <option key={s}>{s}</option>)}</select>
        <button className="btn btn-ghost">Filter</button>
      </form>
      <WordList type="projects" returnTo="/admin/projects" query={{ q: sp.q, status: sp.status, page: String(page) }} allLabel="Download the projects on this page as Word (.zip)" />
      <div className="mt-4"><Notice sp={sp} /></div>
      <form action={bulkProjects}>
      <div className="mt-2 flex flex-wrap items-center gap-2 border hairline bg-surface p-3 text-sm">
        <span className="me-2 text-muted">With selected:</span>
        <IntentButton intent="publish" className="btn nav-cta">Publish</IntentButton>
        <IntentButton intent="unpublish" className="btn btn-ghost nav-cta">Unpublish</IntentButton>
        <IntentButton intent="archive" className="btn btn-ghost nav-cta">Archive</IntentButton>
        <span className="mx-2 hidden h-5 w-px bg-line sm:block" />
        <ConfirmButton name="intent" value="publishAllDrafts" message="Publish every draft and in-review project?" className="btn btn-ghost nav-cta">Publish all drafts</ConfirmButton>
      </div>
      <table className="mt-4 w-full text-sm">
        <thead className="border-b hairline text-start text-xs uppercase tracking-wider text-muted"><tr><th className="w-8 py-2"><SelectAll /></th><th className="py-2 text-start">Title</th><th className="text-start">Category</th><th className="text-start">Status</th><th className="text-start">Updated</th></tr></thead>
        <tbody className="divide-y hairline">
          {items.map((p) => (
            <tr key={p.id} className="hover:bg-surface">
              <td className="w-8 py-3"><input type="checkbox" name="ids" value={p.id} aria-label={`Select ${p.titleEn}`} className="h-4 w-4 accent-[rgb(var(--brand))]" /></td>
              <td className="py-3"><Link href={`/admin/projects/${p.id}`} className="font-semibold hover:text-brand">{p.titleEn}</Link>{p.featured && <span className="ms-2 text-xs text-brand">★ featured</span>}</td>
              <td>{p.category?.nameEn ?? "—"}</td><td><Badge status={p.status} /></td><td className="text-muted">{p.updatedAt.toLocaleDateString("en-GB")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </form>
      {total > page * 25 && <p className="mt-6"><Link className="text-brand" href={`/admin/projects?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.status ? { status: sp.status } : {}), page: String(page + 1) })}`}>Next page →</Link></p>}
    </div>
  );
}
