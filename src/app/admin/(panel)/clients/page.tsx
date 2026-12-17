import Link from "next/link";
import { WordList } from "@/components/admin/WordTools";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Badge, Notice } from "@/components/admin/ui";
import { IntentButton, ConfirmButton, SelectAll } from "@/components/admin/Bulk";
import { bulkClients } from "./actions";
import ClientMark from "@/components/ClientMark";

export default async function ClientsAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const clients = await db.client.findMany({ orderBy: { nameEn: "asc" }, include: { _count: { select: { projects: true } } } });
  return (
    <div>
      <div className="flex items-center justify-between"><h1 className="font-display text-3xl">Clients</h1><Link href="/admin/clients/new" className="btn">New client</Link></div>
      <WordList type="clients" returnTo="/admin/clients" />
      <div className="mt-4"><Notice sp={sp} /></div>
      <form action={bulkClients}>
        <div className="mt-2 flex flex-wrap items-center gap-2 border hairline bg-surface p-3 text-sm">
          <span className="me-2 text-muted">With selected:</span>
          <IntentButton intent="publish" className="btn nav-cta">Publish &amp; show on site</IntentButton>
          <IntentButton intent="unpublish" className="btn btn-ghost nav-cta">Unpublish</IntentButton>
          <IntentButton intent="hide" className="btn btn-ghost nav-cta">Hide from site</IntentButton>
          <span className="mx-2 hidden h-5 w-px bg-line sm:block" />
          <ConfirmButton name="intent" value="publishAllDrafts" message="Publish every draft client and show them on the public Clients page?" className="btn btn-ghost nav-cta">Publish all drafts</ConfirmButton>
        </div>
      <table className="mt-4 w-full text-sm"><thead className="text-xs uppercase tracking-wider text-muted"><tr><th className="w-8 py-2"><SelectAll /></th><th className="py-2 text-start">Client</th><th className="text-start">Projects</th><th className="text-start">On website</th><th className="text-start">Status</th></tr></thead>
        <tbody className="divide-y hairline">{clients.map((c) => (
          <tr key={c.id}><td className="w-8 py-3"><input type="checkbox" name="ids" value={c.id} aria-label={`Select ${c.nameEn}`} className="h-4 w-4 accent-[rgb(var(--brand))]" /></td><td className="py-3"><Link href={`/admin/clients/${c.id}`} className="flex items-center gap-3 font-semibold hover:text-brand"><ClientMark name={c.nameEn} src={c.logoPath} size={36} />{c.nameEn}</Link></td><td>{c._count.projects}</td><td>{c.showOnSite ? "Yes" : "No"}</td><td><Badge status={c.status} /></td></tr>))}
        </tbody></table>
      </form>
      {clients.length === 0 && <p className="mt-8 text-muted">No clients yet. Add one, or run the old-site import.</p>}
    </div>
  );
}
