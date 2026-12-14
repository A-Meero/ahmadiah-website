import type { ReactNode } from "react";

export function Field({ label, name, defaultValue, type = "text", rtl, required, rows, hint, placeholder }: {
  label: string; name: string; defaultValue?: string | number | null; type?: string; rtl?: boolean; required?: boolean; rows?: number; hint?: string; placeholder?: string;
}) {
  const common = { name, defaultValue: defaultValue ?? "", required, dir: rtl ? "rtl" : undefined, placeholder, className: "input mt-1" };
  return (
    <label className="block text-sm font-medium">
      {label}{required && <span className="text-brand"> *</span>}
      {rows ? <textarea {...common} rows={rows} /> : <input {...common} type={type} />}
      {hint && <span className="mt-1 block text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function Select({ label, name, defaultValue, options }: { label: string; name: string; defaultValue?: string | null; options: [string, string][] }) {
  return (
    <label className="block text-sm font-medium">{label}
      <select name={name} defaultValue={defaultValue ?? ""} className="input mt-1">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export function Check({ label, name, defaultChecked, hint }: { label: string; name: string; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex items-start gap-3 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 h-4 w-4 accent-[rgb(var(--brand))]" />
      <span><span className="font-medium">{label}</span>{hint && <span className="block text-xs text-muted">{hint}</span>}</span>
    </label>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return <section className="border hairline bg-raised p-6">{title && <h2 className="mb-4 font-display text-xl">{title}</h2>}<div className="space-y-4">{children}</div></section>;
}

const BADGE: Record<string, string> = { DRAFT: "bg-surface text-muted", REVIEW: "bg-amber-100 text-amber-900", PUBLISHED: "bg-green-100 text-green-900", ARCHIVED: "bg-neutral-200 text-neutral-700", CLOSED: "bg-neutral-200 text-neutral-700" };
export function Badge({ status }: { status: string }) {
  return <span className={`admin-badge inline-block px-2 py-0.5 text-xs font-semibold ${BADGE[status] ?? BADGE.DRAFT}`}>{status}</span>;
}

export function Notice({ sp }: { sp: Record<string, string | undefined> }) {
  if (sp.error) return <p role="alert" className="mb-4 border border-brand bg-brand/10 p-3 text-sm text-brand">{sp.error}</p>;
  if (sp.saved) return <p role="status" className="mb-4 border border-green-600 bg-green-600/10 p-3 text-sm text-green-700 dark:text-green-400">Saved.{sp.n ? ` ${sp.n} item${sp.n === "1" ? "" : "s"} updated.` : ""}{sp.msg ? ` ${sp.msg}` : ""}</p>;
  return null;
}

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
