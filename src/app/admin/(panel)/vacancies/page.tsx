import Link from "next/link";
import { WordList } from "@/components/admin/WordTools";
import { IntentButton } from "@/components/admin/Bulk";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Badge, Notice } from "@/components/admin/ui";
import { appState } from "@/lib/vacancy";
import { fmtKw } from "@/lib/dates";
import { quickVacancy } from "./actions";

const PILL = { open: "bg-green-100 text-green-900", upcoming: "bg-amber-100 text-amber-900", closed: "bg-neutral-200 text-neutral-700" } as const;
const WORD = { open: "Applications open", upcoming: "Opens later", closed: "Applications closed" } as const;

export default async function Vacancies({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const jobs = await db.vacancy.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { applications: true, questions: true } } } });
  const btn = "text-brand hover:underline";
  return (
    <div>
      <div className="flex items-center justify-between"><h1 className="font-display text-3xl">Vacancies</h1><Link href="/admin/vacancies/new" className="btn">New vacancy</Link></div>
      <p className="mt-2 text-sm text-muted">A vacancy is visible on the website while its status is <strong>Published</strong>. Applications are accepted only inside its application window (and until you close them by hand).</p>
      <WordList type="vacancies" returnTo="/admin/vacancies" />
      <div className="mt-4"><Notice sp={sp} /></div>
      <table className="mt-4 w-full text-sm"><thead className="text-xs uppercase tracking-wider text-muted"><tr><th className="py-2 text-start">Title</th><th className="text-start">Applications</th><th className="text-start">Application window</th><th className="text-start">Status</th><th /></tr></thead>
        <tbody className="divide-y hairline align-top">{jobs.map((j) => {
          const st = appState(j);
          return (
            <tr key={j.id}>
              <td className="py-3"><Link href={`/admin/vacancies/${j.id}`} className="font-semibold hover:text-brand">{j.titleEn}</Link><p className="text-xs text-muted">{j.department || "—"}{j._count.questions > 0 && ` · ${j._count.questions} extra question${j._count.questions === 1 ? "" : "s"}`}</p></td>
              <td className="py-3"><Link href={`/admin/applications?vacancy=${j.id}`} className="hover:text-brand">{j._count.applications}</Link></td>
              <td className="py-3 text-xs text-muted">
                {j.opensAt ? <>From {fmtKw(j.opensAt)}<br /></> : null}{j.closesAt ? <>Until {fmtKw(j.closesAt)}</> : !j.opensAt ? "No dates (open until closed by hand)" : "No closing time"}
                {j.status === "PUBLISHED" && <p className="mt-1"><span className={`inline-block px-2 py-0.5 text-xs font-semibold ${PILL[st]}`}>{WORD[st]}</span></p>}
              </td>
              <td className="py-3"><Badge status={j.status === "CLOSED" ? "PUBLISHED" : j.status} /></td>
              <td className="py-3">
                <form action={quickVacancy} className="flex flex-wrap justify-end gap-x-4 gap-y-1"><input type="hidden" name="id" value={j.id} />
                  {j.status === "PUBLISHED" ? <IntentButton intent="unpublish" className={btn}>Unpublish</IntentButton> : j.status !== "ARCHIVED" && <IntentButton intent="publish" className={btn}>Publish</IntentButton>}
                  {j.status === "PUBLISHED" && (st === "closed" ? <IntentButton intent="reopenApps" className={btn}>Reopen applications</IntentButton> : <IntentButton intent="closeApps" className={btn}>Close applications</IntentButton>)}
                </form>
              </td>
            </tr>);
        })}</tbody></table>
      {jobs.length === 0 && <p className="mt-8 text-muted">No vacancies yet.</p>}
    </div>
  );
}
