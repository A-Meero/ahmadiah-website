import { requireAdmin } from "@/lib/auth";
import { Card, Notice } from "@/components/admin/ui";
import { getBrandOverrides } from "@/lib/brand-settings";
import { saveBranding } from "./actions";

function Slot({ title, hint, field, url, dark }: { title: string; hint: string; field: string; url: string | null; dark?: boolean }) {
  return (
    <div className="border hairline p-4">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
      <div className={`mt-3 grid h-28 place-items-center ${dark ? "bg-[#141517]" : "bg-white"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url ? <img src={url} alt="" className="max-h-24 max-w-[90%] object-contain" /> : <span className={`text-xs ${dark ? "text-white/50" : "text-neutral-400"}`}>Using the built-in file</span>}
      </div>
      <input type="file" name={field} accept="image/*" className="mt-3 w-full text-sm" />
      {url && <label className="mt-2 flex items-center gap-2 text-xs text-muted"><input type="checkbox" name={`remove-${field}`} /> Remove it (go back to the built-in file)</label>}
    </div>
  );
}

export default async function Branding({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const o = await getBrandOverrides();
  return (
    <form action={saveBranding} className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-display text-3xl">Logo</h1><p className="mt-1 text-sm text-muted">Upload the logo shown on the website. Use a PNG, SVG or WebP with a transparent background.</p></div>
        <button className="btn">Save logos</button>
      </div>
      <Notice sp={sp} />
      <Card title="Navigation bar logo">
        <p className="text-sm text-muted">Shown at the top left of every page and on the loading screen. If you upload only one version, it is used in both light and dark mode. Leave both empty to keep the built-in logo.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <Slot title="Light mode version" hint="Shown on bright backgrounds, so use dark/coloured artwork." field="mark-light" url={o.markLight} />
          <Slot title="Dark mode version" hint="Shown on dark backgrounds, so use white or light artwork." field="mark-dark" url={o.markDark} dark />
        </div>
      </Card>
      <Card title="Large logo above the home page title (3D hero)">
        <p className="text-sm text-muted">The long logo shown above the headline when the home page uses the 3D model hero. Optional.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <Slot title="Light mode version" hint="For bright backgrounds." field="full-light" url={o.fullLight} />
          <Slot title="Dark mode version" hint="For dark backgrounds." field="full-dark" url={o.fullDark} dark />
        </div>
      </Card>
      <div className="flex justify-end"><button className="btn">Save logos</button></div>
    </form>
  );
}
