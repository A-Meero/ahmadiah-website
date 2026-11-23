import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { Notice } from "@/components/admin/ui";
import { roleOf, ROLE_HELP, ROLE_LABEL, type Role } from "@/lib/roles";
import { createUser, resetPassword, setActive, setRole } from "./actions";

export default async function Users({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireAdmin(); const sp = await searchParams;
  const users = await db.user.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl">Users</h1><div className="mt-4"><Notice sp={sp} /></div>
      <ul className="divide-y hairline border-y hairline">
        {users.map((u) => (
          <li key={u.id} className="grid gap-3 py-5 md:grid-cols-12">
            <div className="md:col-span-5"><p className="font-semibold">{u.name} {!u.active && <span className="text-xs text-brand">(deactivated)</span>}</p><p className="text-sm text-muted">{u.email} · {ROLE_LABEL[roleOf(u.role)]}</p>
              <p className="text-xs text-muted">Last sign-in: {u.lastLoginAt?.toLocaleString("en-GB") ?? "never"}</p></div>
            <form action={resetPassword} className="flex gap-2 md:col-span-5"><input type="hidden" name="id" value={u.id} />
              <input name="password" type="password" placeholder="New password" autoComplete="new-password" className="input" /><button className="btn btn-ghost whitespace-nowrap">Reset</button></form>
            <form action={setRole} className="flex items-center gap-2 md:col-span-12"><input type="hidden" name="id" value={u.id} />
              {u.id !== me.id ? (<><select name="role" defaultValue={roleOf(u.role)} className="input !w-52 !py-1.5">{(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select><button className="btn btn-ghost !py-1.5">Change role</button></>) : <span className="text-xs text-muted">This is you.</span>}</form>
            <form action={setActive} className="md:col-span-2"><input type="hidden" name="id" value={u.id} /><input type="hidden" name="active" value={u.active ? "0" : "1"} />
              {u.id !== me.id && <button className="text-sm text-brand">{u.active ? "Deactivate" : "Activate"}</button>}</form>
          </li>))}
      </ul>
      <form action={createUser} className="mt-10 space-y-4 border hairline bg-raised p-6">
        <h2 className="font-display text-xl">Add user</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium">Name<input name="name" required className="input mt-1" /></label>
          <label className="text-sm font-medium">Email<input name="email" type="email" required className="input mt-1" /></label>
          <label className="text-sm font-medium">Temporary password<input name="password" type="password" autoComplete="new-password" required className="input mt-1" /></label>
          <label className="text-sm font-medium">Role<select name="role" defaultValue="DATA_ENTRY" className="input mt-1">{(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></label>
        </div>
        <ul className="space-y-1 text-xs text-muted">{(Object.keys(ROLE_LABEL) as Role[]).map((r) => <li key={r}><strong className="text-ink">{ROLE_LABEL[r]}:</strong> {ROLE_HELP[r]}</li>)}</ul>
        <p className="text-xs text-muted">Password: at least 10 characters with upper case, lower case and a number.</p>
        <button className="btn">Create user</button>
      </form>
    </div>
  );
}
