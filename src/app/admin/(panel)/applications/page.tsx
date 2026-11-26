import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireManager } from "@/lib/auth";
import { splitLines } from "@/lib/vacancy";
import { toggleApplication } from "./actions";
import { CV_AREAS, CV_EXPERIENCE, CV_AREA_LABEL, CV_EXPERIENCE_LABEL } from "@/app/(site)/[locale]/careers/cv-options";

type SP = Record<string, string | undefined>;

export default async function Applications({ searchParams }: { searchParams: Promise<SP> }) {
  await requireManager();
  const sp = await searchParams;
  const vacancies = await db.vacancy.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, titleEn: true, _count: { select: { applications: true } } } });
  const general = sp.vacancy === "general"; // CVs sent through "Upload your CV" on the Careers page
  const generalCount = await db.application.count({ where: { general: true } });
  const vacancy = sp.vacancy && !general ? await db.vacancy.findUnique({ where: { id: sp.vacancy }, include: { questions: { orderBy: { sort: "asc" } } } }) : null;

  // filters: who / which vacancy / handled, plus one filter per question of the chosen vacancy (applied together)
  const and: Prisma.ApplicationWhereInput[] = [];
  const where: Prisma.ApplicationWhereInput = { AND: and };
  if (vacancy) and.push({ vacancyId: vacancy.id });
  if (general) {
    and.push({ general: true });
    if (sp.area) { and.push({ answers: { some: { label: CV_AREA_LABEL, value: sp.area } } }); }
    if (sp.exp) { and.push({ answers: { some: { label: CV_EXPERIENCE_LABEL, value: sp.exp } } }); }
  }
  if (sp.handled === "no") and.push({ handled: false }); else if (sp.handled === "yes") and.push({ handled: true });
  if (sp.q) and.push({ OR: [{ name: { contains: sp.q } }, { email: { contains: sp.q } }, { phone: { contains: sp.q } }, { message: { contains: sp.q } }, { answers: { some: { value: { contains: sp.q } } } }] });
  const active: string[] = [];
  for (const q of vacancy?.questions ?? []) {
    const v = (sp[`q_${q.id}`] ?? "").trim();
    if (q.type === "NUMBER") {
      const min = sp[`q_${q.id}_min`], max = sp[`q_${q.id}_max`];
      const num: Prisma.FloatNullableFilter = {};
      if (min && Number.isFinite(Number(min))) num.gte = Number(min);
      if (max && Number.isFinite(Number(max))) num.lte = Number(max);
      if (Object.keys(num).length) { and.push({ answers: { some: { questionId: q.id, num } } }); active.push(q.labelEn); }
    } else if (v) {
      and.push({ answers: { some: { questionId: q.id, value: q.type === "SELECT" || q.type === "YES_NO" ? v : { contains: v } } } });
      active.push(q.labelEn);
    }
  }
  const apps = await db.application.findMany({ where, orderBy: { createdAt: "desc" }, include: { vacancy: true, answers: true }, take: 300 });
  const filtered = !!(sp.q || sp.handled || active.length || (general && (sp.area || sp.exp)));

  return (
    <div>
      <h1 className="font-display text-3xl">Applications</h1>
      <p className="mt-2 text-sm text-muted">CVs are stored privately and only downloadable here, while signed in. No email notification is configured, so check this page regularly.</p>

      <form className="mt-6 space-y-4 border hairline bg-raised p-5" method="get">
        <div className="grid gap-4 md:grid-cols-4">
          <label className="block text-sm font-medium md:col-span-2">Vacancy
            <select name="vacancy" defaultValue={sp.vacancy ?? ""} className="input mt-1">
              <option value="">All vacancies</option>
              <option value="general">General CVs: “Upload your CV” ({generalCount})</option>
              {vacancies.map((v) => <option key={v.id} value={v.id}>{v.titleEn} ({v._count.applications})</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">Search (name, email, any answer)<input name="q" defaultValue={sp.q} className="input mt-1" /></label>
          <label className="block text-sm font-medium">Status
            <select name="handled" defaultValue={sp.handled ?? ""} className="input mt-1"><option value="">All</option><option value="no">Not handled yet</option><option value="yes">Handled</option></select>
          </label>
        </div>
        {vacancy && vacancy.questions.length > 0 && (
          <div>
            <p className="text-sm font-semibold">Filter by answers to “{vacancy.titleEn}”</p>
            <div className="mt-2 grid gap-4 md:grid-cols-3">
              {vacancy.questions.map((q) => {
                const key = `q_${q.id}`; const opts = splitLines(q.optionsEn);
                return (
                  <label key={q.id} className="block text-sm">{q.labelEn}
                    {q.type === "NUMBER" ? (
                      <span className="mt-1 flex items-center gap-2"><input name={`${key}_min`} type="number" step="any" placeholder="from" defaultValue={sp[`${key}_min`]} className="input" /><input name={`${key}_max`} type="number" step="any" placeholder="to" defaultValue={sp[`${key}_max`]} className="input" /></span>
                    ) : q.type === "YES_NO" ? (
                      <select name={key} defaultValue={sp[key] ?? ""} className="input mt-1"><option value="">Any</option><option value="YES">Yes</option><option value="NO">No</option></select>
                    ) : q.type === "SELECT" ? (
                      <select name={key} defaultValue={sp[key] ?? ""} className="input mt-1"><option value="">Any</option>{opts.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                    ) : q.type === "MULTI" ? (
                      <select name={key} defaultValue={sp[key] ?? ""} className="input mt-1"><option value="">Any</option>{opts.map((o) => <option key={o} value={o}>Includes: {o}</option>)}</select>
                    ) : (
                      <input name={key} defaultValue={sp[key]} placeholder="contains…" className="input mt-1" />
                    )}
                  </label>);
              })}
            </div>
          </div>
        )}
        {general && (
          <div className="grid gap-4 md:grid-cols-3">
            <label className="block text-sm">Area of interest
              <select name="area" defaultValue={sp.area ?? ""} className="input mt-1"><option value="">Any</option>{CV_AREAS.map((a) => <option key={a.en} value={a.en}>{a.en}</option>)}</select>
            </label>
            <label className="block text-sm">Years of experience
              <select name="exp" defaultValue={sp.exp ?? ""} className="input mt-1"><option value="">Any</option>{CV_EXPERIENCE.map((a) => <option key={a.en} value={a.en}>{a.en}</option>)}</select>
            </label>
          </div>
        )}
        {!vacancy && !general && <p className="text-xs text-muted">Pick one vacancy to filter by the answers to its extra questions, or “General CVs” to filter by area and experience.</p>}
        <div className="flex flex-wrap items-center gap-3"><button className="btn">Apply filters</button>{(filtered || sp.vacancy) && <Link href="/admin/applications" className="text-sm text-brand">Clear all</Link>}
          <span className="text-sm text-muted">{apps.length} applicant{apps.length === 1 ? "" : "s"}{apps.length === 300 ? " (first 300 shown)" : ""}</span></div>
      </form>

      <ul className="mt-6 divide-y hairline border-y hairline">
        {apps.length === 0 && <li className="py-6 text-muted">{filtered || sp.vacancy ? "No applicants match these filters." : "No applications yet."}</li>}
        {apps.map((a) => (
          <li key={a.id} className={`grid gap-2 py-5 md:grid-cols-12 ${a.handled ? "opacity-60" : ""}`}>
            <div className="md:col-span-4"><p className="font-semibold">{a.name}</p><p className="text-sm text-muted" dir="ltr" style={{ textAlign: "start" }}>{a.email}{a.phone && ` · ${a.phone}`}</p></div>
            <div className="md:col-span-5 text-sm">
              <p className="text-muted">{a.general ? <span className="font-semibold text-brand">General CV</span> : <>For: {a.vacancy?.titleEn ?? "(vacancy removed)"}</>} · {a.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Kuwait" })}</p>
              {a.message && <p className="mt-1 whitespace-pre-line">{a.message}</p>}
              {a.answers.length > 0 && (
                <dl className="mt-2 space-y-1 border-s-2 border-line ps-3">
                  {a.answers.map((x) => <div key={x.id}><dt className="text-xs text-muted">{x.label}</dt><dd>{x.type === "YES_NO" ? (x.value === "YES" ? "Yes" : "No") : x.value}</dd></div>)}
                </dl>
              )}
            </div>
            <div className="flex items-start gap-4 text-sm md:col-span-3">
              {a.cvFile && <a href={`/admin/api/cv/${a.cvFile}`} className="text-brand">Download CV</a>}
              <form action={toggleApplication}><input type="hidden" name="id" value={a.id} /><button className="text-brand">{a.handled ? "Reopen" : "Mark handled"}</button></form>
            </div>
          </li>))}
      </ul>
    </div>
  );
}
