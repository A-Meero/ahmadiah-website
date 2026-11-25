import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { roleOf, type Role } from "@/lib/roles";
import { ADMIN_NAV } from "@/lib/admin-nav";
import { ENTITY_LIST } from "@/lib/admin-entities";
import { defaultText, getHomeSettings, TEXT_FIELDS } from "@/lib/home-settings";
import { Badge } from "@/components/admin/ui";

export const metadata = { title: "Search" };

type Hit = { href: string; title: string; sub?: string; status?: string };
type Group = { title: string; hits: Hit[] };

const PER_TYPE = 8;
const norm = (s: string) => s.toLocaleLowerCase().normalize("NFKD").replace(/[ً-ٰٟ]/g, ""); // ignore case and Arabic diacritics
/** every word of the query appears somewhere in the text */
const matches = (q: string, text: string) => { const t = norm(text); return norm(q).split(/\s+/).filter(Boolean).every((w) => t.includes(w)); };
/** a short piece of `text` around the first matching word */
function snippet(q: string, text: string) {
  const t = text.replace(/\s+/g, " ").trim();
  const w = norm(q).split(/\s+/).find((x) => norm(t).includes(x));
  if (!w) return t.slice(0, 120);
  const i = Math.max(0, norm(t).indexOf(w) - 50);
  return (i > 0 ? "…" : "") + t.slice(i, i + 140) + (i + 140 < t.length ? "…" : "");
}

export default async function AdminSearchPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const role = roleOf(user.role);
  const q = ((await searchParams).q ?? "").trim().slice(0, 100);
  const can = (href: string) => ADMIN_NAV.some((n) => n.href === href && n.roles.includes(role as Role));
  const groups: Group[] = [];

  if (q) {
    // 1. admin pages
    const pages = ADMIN_NAV.filter((n) => n.roles.includes(role) && matches(q, `${n.label} ${n.keywords ?? ""}`))
      .map((n) => ({ href: n.href, title: n.label }));
    if (pages.length) groups.push({ title: "Admin pages", hits: pages });

    // 2. Home page wording: field names and the wording itself (as currently shown on the site)
    if (can("/admin/home")) {
      const s = await getHomeSettings();
      const en = { ...defaultText("en"), ...s.overrides.en }, ar = { ...defaultText("ar"), ...s.overrides.ar };
      const hits = TEXT_FIELDS.filter((f) => matches(q, `${f.group} ${f.label}`) || matches(q, en[f.key]) || matches(q, ar[f.key]))
        .map((f) => ({ href: `/admin/home#hf-${f.key}`, title: `${f.group} › ${f.label}`, sub: snippet(q, matches(q, ar[f.key]) && !matches(q, en[f.key]) ? ar[f.key] : en[f.key]) }));
      if (hits.length) groups.push({ title: "Home page settings", hits });
    }

    // 3. content
    const c = { contains: q };
    const [projects, clients, vacancies] = await Promise.all([
      db.project.findMany({ where: { OR: [{ titleEn: c }, { titleAr: c }, { slug: c }, { locationEn: c }, { locationAr: c }, { summaryEn: c }, { descEn: c }, { descAr: c }, { clientNameRaw: c }] }, select: { id: true, titleEn: true, locationEn: true, status: true }, take: PER_TYPE, orderBy: { titleEn: "asc" } }),
      db.client.findMany({ where: { OR: [{ nameEn: c }, { nameAr: c }, { slug: c }] }, select: { id: true, nameEn: true, status: true }, take: PER_TYPE, orderBy: { nameEn: "asc" } }),
      db.vacancy.findMany({ where: { OR: [{ titleEn: c }, { titleAr: c }, { department: c }, { descEn: c }] }, select: { id: true, titleEn: true, department: true, status: true }, take: PER_TYPE, orderBy: { titleEn: "asc" } }),
    ]);
    if (projects.length) groups.push({ title: "Projects", hits: projects.map((p) => ({ href: `/admin/projects/${p.id}`, title: p.titleEn, sub: p.locationEn, status: p.status })) });
    if (clients.length) groups.push({ title: "Clients", hits: clients.map((x) => ({ href: `/admin/clients/${x.id}`, title: x.nameEn, status: x.status })) });
    if (vacancies.length) groups.push({ title: "Vacancies", hits: vacancies.map((v) => ({ href: `/admin/vacancies/${v.id}`, title: v.titleEn, sub: v.department, status: v.status })) });

    // the generic content types (Our story, People, News, …): every text field is searched
    const ents = await Promise.all(ENTITY_LIST.filter((e) => can(`/admin/content/${e.key}`)).map(async (e): Promise<Group | null> => {
      const cols = e.fields.filter((f) => f.kind === "text" || f.kind === "textarea" || f.kind === "email" || f.kind === "url").map((f) => f.col ?? f.name);
      if (!cols.length) return null;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rows: any[] = await (db as any)[e.model].findMany({ where: { OR: cols.map((col) => ({ [col]: c })) }, take: PER_TYPE, orderBy: e.orderBy });
      return rows.length ? { title: e.plural, hits: rows.map((r) => ({ href: `/admin/content/${e.key}/${r.id}`, title: String(r[e.titleField] ?? ""), sub: e.subtitle?.(r), status: r.status })) } : null;
    }));
    groups.push(...ents.filter((g): g is Group => !!g));

    if (can("/admin/divisions")) {
      const [divs, cats] = await Promise.all([
        db.division.findMany({ where: { OR: [{ nameEn: c }, { nameAr: c }] }, select: { id: true, nameEn: true }, take: PER_TYPE }),
        db.category.findMany({ where: { OR: [{ nameEn: c }, { nameAr: c }] }, select: { id: true, nameEn: true }, take: PER_TYPE }),
      ]);
      const hits = [...divs.map((d) => ({ href: "/admin/divisions", title: d.nameEn, sub: "Division" })), ...cats.map((x) => ({ href: "/admin/divisions", title: x.nameEn, sub: "Category" }))];
      if (hits.length) groups.push({ title: "Divisions & categories", hits });
    }
  }

  const total = groups.reduce((n, g) => n + g.hits.length, 0);
  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl">Search</h1>
      <form action="/admin/search" role="search" className="mt-5 flex gap-2">
        <input name="q" type="search" defaultValue={q} autoFocus={!q} placeholder="e.g. vision, Al Hamra, logo, phone number…" className="input" />
        <button className="btn shrink-0">Search</button>
      </form>
      {q && <p className="mt-4 text-sm text-muted">{total === 0 ? `Nothing found for “${q}”. Try a shorter or different word.` : `${total} result${total === 1 ? "" : "s"} for “${q}”`}</p>}
      {!q && <p className="mt-4 text-sm text-muted">Searches admin pages, Home page wording (including vision &amp; mission), projects, clients, vacancies, Our story, people, news and more, in English and Arabic. Tip: press <kbd className="border hairline px-1">/</kbd> or <kbd className="border hairline px-1">Ctrl K</kbd> anywhere in the admin to search.</p>}

      <div className="mt-8 space-y-8">
        {groups.map((g) => (
          <section key={g.title}>
            <h2 className="text-xs font-semibold uppercase tracking-[.18em] text-brand">{g.title} <span className="text-muted">({g.hits.length}{g.hits.length === PER_TYPE ? "+" : ""})</span></h2>
            <ul className="mt-3 divide-y border hairline bg-raised [&>li]:border-line">
              {g.hits.map((h, i) => (
                <li key={h.href + i}>
                  <Link href={h.href} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-surface hover:text-brand">
                    <span className="min-w-0"><span className="block truncate font-semibold">{h.title || "(untitled)"}</span>{h.sub && <span className="block truncate text-xs text-muted" dir="auto">{h.sub}</span>}</span>
                    {h.status && <Badge status={h.status} />}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
