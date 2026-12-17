import Link from "next/link";
import { WordEntry } from "@/components/admin/WordTools";
import { IntentButton } from "@/components/admin/Bulk";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Badge, Card, Check, Field, Notice, Select } from "@/components/admin/ui";
import { appState } from "@/lib/vacancy";
import { fmtKw, toKwInput } from "@/lib/dates";
import { saveVacancy } from "../actions";
import QuestionBuilder from "../QuestionBuilder";

export default async function EditVacancy({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const { id } = await params; const sp = await searchParams;
  const v = id === "new" ? null : await db.vacancy.findUnique({ where: { id }, include: { questions: { orderBy: { sort: "asc" } }, _count: { select: { applications: true } } } });
  if (id !== "new" && !v) notFound();
  const live = v?.status === "PUBLISHED" || v?.status === "CLOSED";
  const st = v ? appState(v) : "open";
  return (
    <div className="max-w-4xl">
      <Link href="/admin/vacancies" className="text-sm text-brand">← All vacancies</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3"><h1 className="font-display text-3xl">{v ? v.titleEn : "New vacancy"}</h1>{v && <Badge status={v.status === "CLOSED" ? "PUBLISHED" : v.status} />}
        {live && v && <Link href={`/en/careers/${v.slug}`} target="_blank" className="text-sm text-brand">View on site ↗</Link>}</div>
      <div className="mt-4"><Notice sp={sp} /></div>
      <form action={saveVacancy} className="space-y-6">
        <input type="hidden" name="id" value={v?.id ?? ""} />
        <Card title="Job details">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Job title (English)" name="titleEn" defaultValue={v?.titleEn} required /><Field label="Job title (Arabic)" name="titleAr" defaultValue={v?.titleAr} rtl />
            <Field label="Department" name="department" defaultValue={v?.department} />
            <Select label="Employment type" name="employment" defaultValue={v?.employment} options={[["FULL_TIME", "Full time"], ["PART_TIME", "Part time"], ["CONTRACT", "Contract"]]} />
            <Field label="Location (English)" name="locationEn" defaultValue={v?.locationEn} /><Field label="Location (Arabic)" name="locationAr" defaultValue={v?.locationAr} rtl />
            <Field label="Description (English)" name="descEn" defaultValue={v?.descEn} rows={5} /><Field label="Description (Arabic)" name="descAr" defaultValue={v?.descAr} rows={5} rtl />
            <Field label="Requirements (English)" name="requirementsEn" defaultValue={v?.requirementsEn} rows={4} /><Field label="Requirements (Arabic)" name="requirementsAr" defaultValue={v?.requirementsAr} rows={4} rtl />
            <Field label="How to apply (English)" name="howToApplyEn" defaultValue={v?.howToApplyEn} rows={3} /><Field label="How to apply (Arabic)" name="howToApplyAr" defaultValue={v?.howToApplyAr} rows={3} rtl />
          </div>
        </Card>

        <Card title="Application window">
          <p className="text-sm text-muted">Applicants can apply only between these two moments (Kuwait time). Leave a box empty for “no limit”. You can also close applications by hand at any time. The vacancy itself stays visible on the website, marked as closed.</p>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Applications open from" name="opensAt" type="datetime-local" defaultValue={toKwInput(v?.opensAt)} hint="Empty = open as soon as the vacancy is published." />
            <Field label="Applications close at" name="closesAt" type="datetime-local" defaultValue={toKwInput(v?.closesAt)} hint="Empty = stays open until you close it by hand." />
          </div>
          <Check label="Close applications now (manual)" name="applicationsClosed" defaultChecked={v?.applicationsClosed} hint="Tick and save to stop new applications immediately; untick and save to accept them again." />
          {v && <p className="text-sm">Right now: <strong>{st === "open" ? "accepting applications" : st === "upcoming" ? `not open yet${v.opensAt ? ` (opens ${fmtKw(v.opensAt)})` : ""}` : "closed to new applications"}</strong>{!live && " (the vacancy is not published, so nobody can see it)"}. {v._count.applications} application{v._count.applications === 1 ? "" : "s"} received.</p>}
        </Card>

        <Card title="Extra questions (optional)">
          <p className="text-sm text-muted">Add questions applicants answer on top of the standard form. You choose the answer type for each one. Later you can filter applicants by their answers.</p>
          <QuestionBuilder initial={(v?.questions ?? []).map((q) => ({ id: q.id, labelEn: q.labelEn, labelAr: q.labelAr, type: q.type, optionsEn: q.optionsEn, optionsAr: q.optionsAr, required: q.required }))} />
        </Card>

        <div className="sticky bottom-0 flex flex-wrap gap-3 border-t hairline bg-bg py-4">
          <IntentButton intent="save" className="btn btn-ghost">{live ? "Save changes" : "Save draft"}</IntentButton>
          <IntentButton intent="publish" className="btn">{live ? "Save & keep published" : "Publish"}</IntentButton>
          {live && <IntentButton intent="unpublish" className="btn btn-ghost">Unpublish</IntentButton>}
          {live && (st === "closed" ? <IntentButton intent="reopenApps" className="btn btn-ghost">Reopen applications</IntentButton> : <IntentButton intent="closeApps" className="btn btn-ghost">Close applications</IntentButton>)}
          {v && v.status !== "ARCHIVED" && <IntentButton intent="archive" className="btn btn-ghost">Archive</IntentButton>}
        </div>
      </form>
      {v && <WordEntry type="vacancies" id={v.id} returnTo={`/admin/vacancies/${v.id}`} />}
    </div>
  );
}
