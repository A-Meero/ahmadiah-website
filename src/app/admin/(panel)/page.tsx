import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import WelcomeHero from "@/components/admin/WelcomeHero";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const drafts = await Promise.all([
    ["Our story milestones", "/admin/content/milestones", db.milestone.count({ where: { status: "DRAFT" } })],
    ["Subsidiaries", "/admin/content/subsidiaries", db.subsidiary.count({ where: { status: "DRAFT" } })],
    ["People", "/admin/content/people", db.person.count({ where: { status: "DRAFT" } })],
    ["Locations", "/admin/content/locations", db.location.count({ where: { status: "DRAFT" } })],
    ["News articles", "/admin/content/news", db.newsArticle.count({ where: { status: "DRAFT" } })],
    ["Clients", "/admin/clients", db.client.count({ where: { status: "DRAFT" } })],
  ].map(async ([l, h, n]) => [l, h, await (n as Promise<number>)] as [string, string, number]));
  const [pub, draft, review, news, jobs, locs, msgs, apps, vendors, pendingReq, logs] = await Promise.all([
    db.project.count({ where: { status: "PUBLISHED" } }), db.project.count({ where: { status: "DRAFT" } }), db.project.count({ where: { status: "REVIEW" } }),
    db.newsArticle.count({ where: { status: "PUBLISHED" } }), db.vacancy.count({ where: { status: { in: ["PUBLISHED", "CLOSED"] } } }), db.location.count({ where: { status: "PUBLISHED" } }),
    db.contactSubmission.count({ where: { handled: false } }), db.application.count({ where: { handled: false } }), db.vendorSubmission.count({ where: { handled: false } }), db.changeRequest.count({ where: { status: "PENDING" } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: true } }),
  ]);
  const stats: [string, number, string][] = [
    ["Published projects", pub, "/admin/projects"], ["Draft projects", draft, "/admin/projects"], ["Awaiting review", review, "/admin/projects"],
    ["Published news", news, "/admin/content/news"], ["Active vacancies", jobs, "/admin/vacancies"], ["Published locations", locs, "/admin/content/locations"],
    ["Waiting for approval", pendingReq, "/admin/requests"], ["New messages", msgs, "/admin/messages"], ["New applications", apps, "/admin/applications"], ["New vendor submissions", vendors, "/admin/vendors"],
  ];
  return (
    <div>
      <WelcomeHero name={user.name} />
      {sp.denied && <p role="alert" className="mt-4 border border-brand bg-brand/10 p-3 text-sm text-brand">You don't have permission to open that page.</p>}
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([l, n, h]) => <li key={l} className="lift overflow-hidden rounded-2xl border hairline bg-raised"><Link href={h} className="block p-5 hover:text-brand"><p className="font-display text-4xl">{n}</p><p className="mt-1 text-sm text-muted">{l}</p></Link></li>)}
      </ul>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/admin/projects/new" className="btn">New project</Link>
        <Link href="/admin/vacancies/new" className="btn btn-ghost">New vacancy</Link>
        <Link href="/admin/clients/new" className="btn btn-ghost">New client</Link>
        <Link href="/admin/content/milestones/new" className="btn btn-ghost">New milestone</Link>
        <Link href="/admin/content/news/new" className="btn btn-ghost">New article</Link>
      </div>
      {drafts.some(([, , n]) => n > 0) && (
        <div className="mt-10 border hairline bg-raised p-5">
          <h2 className="font-display text-xl">Waiting to be published</h2>
          <p className="mt-1 text-sm text-muted">Drafts are hidden from the public site. Open an item and press Publish.</p>
          <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            {drafts.filter(([, , n]) => n > 0).map(([l, h, n]) => <li key={l}><Link href={h} className="hover:text-brand"><span className="font-semibold text-brand">{n}</span> {l}</Link></li>)}
          </ul>
        </div>
      )}
      <h2 className="mt-12 font-display text-xl">Recent changes</h2>
      <ul className="mt-3 divide-y hairline border-y hairline text-sm">
        {logs.length === 0 && <li className="py-3 text-muted">No changes recorded yet.</li>}
        {logs.map((l) => <li key={l.id} className="flex justify-between gap-4 py-3"><span>{l.user?.name ?? "System"} · {l.action} {l.entity} {l.summary && `“${l.summary}”`}</span><time className="text-muted">{l.createdAt.toLocaleString("en-GB")}</time></li>)}
      </ul>
    </div>
  );
}
