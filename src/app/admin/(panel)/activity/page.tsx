import { db } from "@/lib/db";
import { requireManager } from "@/lib/auth";
export default async function Activity() {
  await requireManager();
  const logs = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { user: true } });
  return (
    <div><h1 className="font-display text-3xl">Activity log</h1>
      <ul className="mt-6 divide-y hairline border-y hairline text-sm">
        {logs.length === 0 && <li className="py-6 text-muted">Nothing recorded yet.</li>}
        {logs.map((l) => <li key={l.id} className="flex flex-wrap justify-between gap-2 py-3"><span><b>{l.user?.name ?? "System"}</b> {l.action} {l.entity}{l.summary && ` “${l.summary}”`}</span><time className="text-muted">{l.createdAt.toLocaleString("en-GB")}</time></li>)}
      </ul></div>
  );
}
