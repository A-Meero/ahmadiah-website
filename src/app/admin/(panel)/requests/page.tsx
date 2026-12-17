import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { roleOf } from "@/lib/roles";
import { ENTITIES } from "@/lib/admin-entities";
import { parsePayload } from "@/lib/requests";
import { Notice } from "@/components/admin/ui";
import { approveRequest, rejectRequest, withdrawRequest } from "./actions";

const HIDDEN = new Set(["id", "entity", "intent", "locale", "removeImage", "galleryOrder"]);
const pretty = (k: string) => k.replace(/^(en|ar)_/, (_, l) => `${l.toUpperCase()}: `).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
const KIND = { CREATE: "New", UPDATE: "Edit", DELETE: "Delete", BULK: "Bulk change" } as const;
const BADGE: Record<string, string> = { PENDING: "bg-amber-100 text-amber-900", APPROVED: "bg-green-100 text-green-900", REJECTED: "bg-red-100 text-red-900", WITHDRAWN: "bg-neutral-200 text-neutral-700" };

/** The record a request would change, so reviewers can see "now" next to "requested". */
async function current(handler: string, id: string, entity: string) {
  if (!id) return null;
  try {
    if (handler === "project.save") return await db.project.findUnique({ where: { id } });
    if (handler === "client.save") return await db.client.findUnique({ where: { id } });
    if (handler === "vacancy.save") return await db.vacancy.findUnique({ where: { id } });
    if (handler.startsWith("entity.")) { const e = ENTITIES[entity]; return e ? await (db as any)[e.model].findUnique({ where: { id } }) : null; }
  } catch { /* record gone */ }
  return null;
}
const norm = (x: unknown) => x instanceof Date ? x.toISOString().slice(0, 10) : x === true ? "on" : x == null || x === false ? "" : String(x);

export default async function Requests({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const manager = roleOf(me.role) !== "DATA_ENTRY";
  const status = ["PENDING", "APPROVED", "REJECTED", "WITHDRAWN"].includes(sp.status ?? "") ? sp.status! : "PENDING";
  const items = await db.changeRequest.findMany({
    where: { status, ...(manager && sp.mine !== "1" ? {} : { requestedById: me.id }) },
    orderBy: { createdAt: status === "PENDING" ? "asc" : "desc" }, include: { requestedBy: true, reviewedBy: true }, take: 100,
  });
  const counts = Object.fromEntries((await db.changeRequest.groupBy({ by: ["status"], where: manager && sp.mine !== "1" ? {} : { requestedById: me.id }, _count: true })).map((g) => [g.status, g._count]));
  const entityKeys = Object.values(ENTITIES);

  const rows = await Promise.all(items.map(async (r) => {
    const p = parsePayload(r.payload);
    const ent = entityKeys.find((e) => e.singular.toLowerCase() === r.entity.toLowerCase());
    const rec = await current(r.handler, r.targetId, ent?.key ?? "");
    const colOf = (k: string) => ent?.fields.find((f) => f.name === k)?.col ?? k;
    const grouped = new Map<string, string[]>();
    for (const [k, v] of p.fields) { if (HIDDEN.has(k) || !v.trim()) continue; grouped.set(k, [...(grouped.get(k) ?? []), v]); }
    const lines = [...grouped.entries()].map(([k, vs]) => {
      let value = vs.join(", ");
      if (k === "questions") { try { value = (JSON.parse(vs[0]) as { labelEn: string }[]).map((q) => q.labelEn).join(" · ") || "—"; } catch { /* keep raw */ } }
      const was = rec ? norm((rec as Record<string, unknown>)[colOf(k)]) : null;
      return { k, value, was, changed: rec != null && was !== null && was !== value && !(k === "intent") };
    });
    return { r, p, lines, isNew: !rec };
  }));

  const tab = (s: string, label: string) => (
    <Link href={`/admin/requests?status=${s}${sp.mine === "1" ? "&mine=1" : ""}`} className={`border hairline px-4 py-2 text-sm ${status === s ? "border-brand bg-brand text-white" : "hover:border-brand"}`}>{label} <span className="opacity-70">{counts[s] ?? 0}</span></Link>
  );

  return (
    <div className="max-w-5xl">
      <h1 className="font-display text-3xl">{manager ? "Approval requests" : "My requests"}</h1>
      <p className="mt-2 text-sm text-muted">{manager ? "Changes submitted by data-entry users wait here. Nothing goes live until you approve it." : "Everything you submit waits here for a manager’s approval. You can withdraw a request while it is pending."}</p>
      <div className="mt-4"><Notice sp={sp} /></div>
      {sp.queued && <p role="status" className="mb-4 border border-green-600 bg-green-600/10 p-3 text-sm text-green-700">Your change was sent for approval. It will go live once a manager approves it.</p>}
      <div className="flex flex-wrap items-center gap-2">
        {tab("PENDING", "Pending")}{tab("APPROVED", "Approved")}{tab("REJECTED", "Rejected")}{tab("WITHDRAWN", "Withdrawn")}
        {manager && <Link href={`/admin/requests?status=${status}${sp.mine === "1" ? "" : "&mine=1"}`} className="ms-auto text-sm text-brand">{sp.mine === "1" ? "Show everyone’s" : "Show only mine"}</Link>}
      </div>

      <ul className="mt-6 space-y-5">
        {rows.length === 0 && <li className="border hairline p-6 text-muted">Nothing here.</li>}
        {rows.map(({ r, p, lines, isNew }) => (
          <li key={r.id} className="border hairline bg-raised p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted">{r.entity} · {KIND[r.kind as keyof typeof KIND] ?? r.kind}</p>
                <p className="font-display mt-1 text-xl">{r.title || "(untitled)"}</p>
                <p className="mt-1 text-xs text-muted">By {r.requestedBy.name} · {r.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Kuwait" })}{r.reviewedBy && ` · ${r.status === "WITHDRAWN" ? "withdrawn" : "reviewed by " + r.reviewedBy.name}`}</p>
              </div>
              <span className={`px-2 py-0.5 text-xs font-semibold ${BADGE[r.status]}`}>{r.status.charAt(0) + r.status.slice(1).toLowerCase()}</span>
            </div>
            {r.reviewNote && <p className="mt-3 border-s-2 border-brand ps-3 text-sm">Note: {r.reviewNote}</p>}

            {r.status === "PENDING" && (
              <details className="mt-4" open={r.kind !== "BULK"}>
                <summary className="cursor-pointer text-sm font-semibold text-brand">Submitted details</summary>
                <table className="mt-3 w-full text-sm">
                  <thead className="text-xs uppercase tracking-wider text-muted"><tr><th className="py-1 text-start">Field</th><th className="text-start">Requested</th>{!isNew && <th className="text-start">Now</th>}</tr></thead>
                  <tbody className="divide-y hairline align-top">
                    {lines.map((l) => (
                      <tr key={l.k} className={l.changed ? "bg-amber-50 dark:bg-amber-500/10" : ""}>
                        <td className="py-1.5 pe-3 text-muted">{pretty(l.k)}</td>
                        <td className="py-1.5 pe-3 whitespace-pre-line break-words">{l.value.length > 400 ? l.value.slice(0, 400) + "…" : l.value}</td>
                        {!isNew && <td className="py-1.5 whitespace-pre-line break-words text-muted">{l.was ? (l.was.length > 400 ? l.was.slice(0, 400) + "…" : l.was) : "—"}</td>}
                      </tr>))}
                    {p.files.map((f) => (
                      <tr key={f.file}><td className="py-1.5 pe-3 text-muted">{pretty(f.k)} (file)</td>
                        <td className="py-1.5" colSpan={isNew ? 1 : 2}>{f.type.startsWith("image/") && f.type !== "image/svg+xml"
                          ? <a href={`/admin/api/request-file/${r.id}/${f.file}`} target="_blank"><img src={`/admin/api/request-file/${r.id}/${f.file}`} alt="" className="max-h-24 border hairline" /></a>
                          : <a href={`/admin/api/request-file/${r.id}/${f.file}`} className="text-brand">{f.name}</a>}</td></tr>))}
                    {lines.length === 0 && p.files.length === 0 && <tr><td className="py-2 text-muted" colSpan={3}>No details.</td></tr>}
                  </tbody>
                </table>
                {!isNew && <p className="mt-2 text-xs text-muted">Highlighted rows differ from what is on the website now.</p>}
              </details>
            )}

            {r.status === "PENDING" && (
              <div className="mt-4 flex flex-wrap items-end gap-3 border-t hairline pt-4">
                {manager && (<>
                  <form action={approveRequest}><input type="hidden" name="id" value={r.id} /><button className="btn">Approve &amp; apply</button></form>
                  <form action={rejectRequest} className="flex flex-wrap items-end gap-2"><input type="hidden" name="id" value={r.id} />
                    <input name="note" placeholder="Reason (optional, shown to the requester)" className="input !w-72" /><button className="btn btn-ghost">Reject</button></form>
                </>)}
                {r.requestedById === me.id && <form action={withdrawRequest} className="ms-auto"><input type="hidden" name="id" value={r.id} /><button className="text-sm text-brand">Withdraw</button></form>}
              </div>
            )}
          </li>))}
      </ul>
    </div>
  );
}
