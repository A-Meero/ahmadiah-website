import Link from "next/link";
import Image from "next/image";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { roleOf, ROLE_LABEL, type Role } from "@/lib/roles";
import { logoutAction } from "../login/actions";

export default async function Panel({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const role = roleOf(user.role);
  const pending = await db.changeRequest.count({ where: { status: "PENDING", ...(role === "DATA_ENTRY" ? { requestedById: user.id } : {}) } });
  // [href, label, who can see it]
  const all: [string, string, Role[]][] = [
    ["/admin", "Dashboard", ["ADMIN", "MANAGER", "DATA_ENTRY"]],
    ["/admin/requests", role === "DATA_ENTRY" ? "My requests" : "Approvals", ["ADMIN", "MANAGER", "DATA_ENTRY"]],
    ["/admin/home", "Home page", ["ADMIN", "MANAGER", "DATA_ENTRY"]], ["/admin/branding", "Logo", ["ADMIN"]],
    ["/admin/projects", "Projects", ["ADMIN", "MANAGER", "DATA_ENTRY"]], ["/admin/divisions", "Divisions & categories", ["ADMIN"]], ["/admin/clients", "Clients", ["ADMIN", "MANAGER", "DATA_ENTRY"]],
    ["/admin/content/milestones", "Our story", ["ADMIN", "MANAGER", "DATA_ENTRY"]], ["/admin/content/subsidiaries", "Subsidiaries", ["ADMIN", "MANAGER", "DATA_ENTRY"]], ["/admin/content/subsidiary-groups", "Subsidiary groups", ["ADMIN", "MANAGER", "DATA_ENTRY"]],
    ["/admin/content/figures", "Key figures", ["ADMIN", "MANAGER", "DATA_ENTRY"]],
    ["/admin/content/people", "People", ["ADMIN", "MANAGER", "DATA_ENTRY"]], ["/admin/content/certifications", "Certifications", ["ADMIN", "MANAGER", "DATA_ENTRY"]],
    ["/admin/content/locations", "Locations", ["ADMIN", "MANAGER", "DATA_ENTRY"]], ["/admin/content/news", "News", ["ADMIN", "MANAGER", "DATA_ENTRY"]], ["/admin/vacancies", "Vacancies", ["ADMIN", "MANAGER", "DATA_ENTRY"]],
    ["/admin/applications", "Applications", ["ADMIN", "MANAGER"]], ["/admin/vendors", "Vendors", ["ADMIN", "MANAGER"]], ["/admin/messages", "Messages", ["ADMIN", "MANAGER"]], ["/admin/activity", "Activity log", ["ADMIN", "MANAGER"]],
    ["/admin/users", "Users", ["ADMIN"]],
  ];
  const nav = all.filter((n) => n[2].includes(role));
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b hairline bg-surface md:w-60 md:shrink-0 md:border-b-0 md:border-e">
        <div className="flex items-center gap-3 p-4">
          <Image src="/brand/logo-mark.png" alt="" width={36} height={36} />
          <span className="font-display text-lg">Ahmadiah</span>
        </div>
        <nav aria-label="Admin" className="flex flex-wrap gap-1 px-2 pb-3 md:block md:space-y-1">
          {nav.map(([h, l]) => <Link key={h} href={h} className="flex items-center justify-between px-3 py-2 text-sm hover:bg-bg hover:text-brand">{l}{h === "/admin/requests" && pending > 0 && <span className="ms-2 bg-brand px-1.5 text-xs font-semibold text-white">{pending}</span>}</Link>)}
        </nav>
        <div className="border-t hairline p-4 text-xs text-muted md:mt-6">
          <p className="font-semibold text-ink">{user.name}</p><p>{ROLE_LABEL[role]}</p>
          <div className="mt-3 flex gap-3"><a href="/en" target="_blank" className="text-brand">View site ↗</a>
            <form action={logoutAction}><button className="text-brand">Sign out</button></form></div>
        </div>
      </aside>
      <div className="min-w-0 flex-1 p-6 md:p-10">
        {role === "DATA_ENTRY" && <p className="mb-6 border border-amber-500/60 bg-amber-500/10 p-3 text-sm">You are signed in as <strong>data entry</strong>: everything you save or publish is sent as a request and goes live only after a manager approves it. <Link href="/admin/requests" className="font-semibold text-brand">See my requests</Link></p>}
        {children}
      </div>
    </div>
  );
}
