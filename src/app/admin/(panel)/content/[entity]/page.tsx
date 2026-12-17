import Link from "next/link";
import { WordList } from "@/components/admin/WordTools";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Badge, Notice } from "@/components/admin/ui";
import { ENTITIES } from "@/lib/admin-entities";

export default async function ContentList({ params, searchParams }: { params: Promise<{ entity: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const { entity } = await params; const sp = await searchParams;
  const ent = ENTITIES[entity];
  if (!ent) notFound();
  const rows: any[] = await (db as any)[ent.model].findMany({ orderBy: ent.orderBy });
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">{ent.plural} <span className="text-base text-muted">({rows.length})</span></h1>
        <Link href={`/admin/content/${ent.key}/new`} className="btn">New {ent.singular}</Link>
      </div>
      <p className="mt-2 text-sm text-muted">{ent.blurb}</p>
      <WordList type={ent.key} returnTo={`/admin/content/${ent.key}`} />
      <div className="mt-4"><Notice sp={sp} /></div>
      <table className="mt-4 w-full text-sm">
        <thead className="border-b hairline text-xs uppercase tracking-wider text-muted"><tr><th className="py-2 text-start">Name</th><th className="text-start">Details</th><th className="text-start">Status</th></tr></thead>
        <tbody className="divide-y hairline">
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-surface">
              <td className="py-3"><Link href={`/admin/content/${ent.key}/${r.id}`} className="font-semibold hover:text-brand">{r[ent.titleField]}</Link></td>
              <td className="text-muted">{ent.subtitle?.(r)}</td>
              <td><Badge status={r.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="mt-8 text-muted">Nothing here yet.</p>}
    </div>
  );
}
