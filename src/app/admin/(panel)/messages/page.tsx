import { db } from "@/lib/db";
import { requireManager } from "@/lib/auth";
import { toggleMessage } from "./actions";

export default async function Messages({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireManager();
  const { show } = await searchParams;
  const items = await db.contactSubmission.findMany({ where: show === "all" ? {} : { handled: false }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div>
      <div className="flex items-center justify-between"><h1 className="font-display text-3xl">Contact messages</h1>
        <a href={show === "all" ? "/admin/messages" : "/admin/messages?show=all"} className="text-sm text-brand">{show === "all" ? "Show new only" : "Show all"}</a></div>
      <p className="mt-2 text-sm text-muted">Email notification is not configured. New enquiries appear here.</p>
      <ul className="mt-6 divide-y hairline border-y hairline">
        {items.length === 0 && <li className="py-6 text-muted">Nothing to show.</li>}
        {items.map((m) => (
          <li key={m.id} className={`py-5 ${m.handled ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">{m.firstName} {m.lastName} <span className="font-normal text-muted">· {m.subject}{m.interest && ` · ${m.interest}`}</span></p><time className="text-sm text-muted">{m.createdAt.toLocaleString("en-GB")}</time></div>
            <p className="text-sm text-muted" dir="ltr" style={{ textAlign: "start" }}><a className="text-brand" href={`mailto:${m.email}`}>{m.email}</a>{m.phone && ` · ${m.phone}`}</p>
            <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p>
            <form action={toggleMessage} className="mt-2"><input type="hidden" name="id" value={m.id} /><button className="text-sm text-brand">{m.handled ? "Reopen" : "Mark handled"}</button></form>
          </li>))}
      </ul>
    </div>
  );
}
