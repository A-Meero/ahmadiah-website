import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireManager } from "@/lib/auth";
import { VENDOR_KINDS } from "@/lib/vendors";
import { toggleVendor } from "./actions";

export default async function Vendors({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireManager();
  const sp = await searchParams;
  const where: Prisma.VendorSubmissionWhereInput = {};
  if (sp.kind) where.kind = sp.kind;
  if (sp.handled === "no") where.handled = false; else if (sp.handled === "yes") where.handled = true;
  if (sp.q) where.OR = [{ company: { contains: sp.q } }, { contactName: { contains: sp.q } }, { email: { contains: sp.q } }, { offering: { contains: sp.q } }, { country: { contains: sp.q } }, { message: { contains: sp.q } }];
  const items = await db.vendorSubmission.findMany({ where, orderBy: { createdAt: "desc" }, take: 300 });
  const kindName = (k: string) => VENDOR_KINDS.find((x) => x[0] === k)?.[1] ?? k;
  return (
    <div>
      <h1 className="font-display text-3xl">Vendors</h1>
      <p className="mt-2 text-sm text-muted">Companies that submitted their portfolio on the website’s Vendors page. Portfolio PDFs are stored privately and can only be downloaded here, while signed in.</p>
      <form method="get" className="mt-6 flex flex-wrap items-end gap-4 border hairline bg-raised p-5">
        <label className="block text-sm font-medium">Search<input name="q" defaultValue={sp.q} className="input mt-1" /></label>
        <label className="block text-sm font-medium">Type<select name="kind" defaultValue={sp.kind ?? ""} className="input mt-1"><option value="">All</option>{VENDOR_KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="block text-sm font-medium">Status<select name="handled" defaultValue={sp.handled ?? ""} className="input mt-1"><option value="">All</option><option value="no">Not reviewed</option><option value="yes">Reviewed</option></select></label>
        <button className="btn">Filter</button>{(sp.q || sp.kind || sp.handled) && <Link href="/admin/vendors" className="pb-2 text-sm text-brand">Clear</Link>}
        <span className="pb-2 text-sm text-muted">{items.length} result{items.length === 1 ? "" : "s"}</span>
      </form>
      <ul className="mt-6 divide-y hairline border-y hairline">
        {items.length === 0 && <li className="py-6 text-muted">Nothing to show.</li>}
        {items.map((v) => (
          <li key={v.id} className={`grid gap-3 py-5 md:grid-cols-12 ${v.handled ? "opacity-60" : ""}`}>
            <div className="md:col-span-4">
              <p className="font-semibold">{v.company}</p>
              <p className="text-sm text-muted">{kindName(v.kind)}{v.country && ` · ${v.country}`}</p>
              <p className="mt-1 text-sm" dir="ltr" style={{ textAlign: "start" }}>{v.contactName}<br /><a className="text-brand" href={`mailto:${v.email}`}>{v.email}</a>{v.phone && <><br />{v.phone}</>}</p>
            </div>
            <div className="text-sm md:col-span-5">
              <p className="text-xs text-muted">{v.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Kuwait" })}</p>
              {v.offering && <p className="mt-1 whitespace-pre-line">{v.offering}</p>}
              {v.message && <p className="mt-2 whitespace-pre-line text-muted">{v.message}</p>}
              {v.website && <p className="mt-2" dir="ltr" style={{ textAlign: "start" }}><a href={v.website} target="_blank" rel="noopener noreferrer" className="text-brand">{v.website.replace(/^https?:\/\//, "")} ↗</a></p>}
            </div>
            <div className="flex flex-wrap items-start gap-x-4 gap-y-1 text-sm md:col-span-3">
              {v.portfolioFile && <a href={`/admin/api/vendor-file/${v.portfolioFile}`} className="text-brand">Download portfolio</a>}
              {v.portfolioUrl && <a href={v.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-brand">Portfolio link ↗</a>}
              <form action={toggleVendor}><input type="hidden" name="id" value={v.id} /><button className="text-brand">{v.handled ? "Reopen" : "Mark reviewed"}</button></form>
            </div>
          </li>))}
      </ul>
    </div>
  );
}
