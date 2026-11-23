"use client";
import { useState } from "react";

export type QDraft = { id?: string; labelEn: string; labelAr: string; type: string; optionsEn: string; optionsAr: string; required: boolean };
const TYPES: [string, string][] = [["TEXT", "Short answer"], ["TEXTAREA", "Long answer"], ["NUMBER", "Number"], ["YES_NO", "Yes / No"], ["SELECT", "Choose one (list)"], ["MULTI", "Choose several (tick boxes)"]];
const blank = (): QDraft => ({ labelEn: "", labelAr: "", type: "TEXT", optionsEn: "", optionsAr: "", required: false });

/** Lets the admin design the optional extra questions of a vacancy. The result travels to the server as one JSON field. */
export default function QuestionBuilder({ initial }: { initial: QDraft[] }) {
  const [qs, setQs] = useState<QDraft[]>(initial);
  const set = (i: number, patch: Partial<QDraft>) => setQs((a) => a.map((q, n) => (n === i ? { ...q, ...patch } : q)));
  const move = (i: number, d: -1 | 1) => setQs((a) => { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return a; [b[i], b[j]] = [b[j], b[i]]; return b; });
  const del = (i: number) => setQs((a) => a.filter((_, n) => n !== i));

  return (
    <div className="space-y-4">
      <input type="hidden" name="questions" value={JSON.stringify(qs)} />
      {qs.length === 0 && <p className="text-sm text-muted">No extra questions. Applicants only fill in the standard form (name, email, phone, message, CV).</p>}
      {qs.map((q, i) => (
        <div key={q.id ?? `new-${i}`} className="border hairline bg-bg p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">Question {i + 1}</p>
            <div className="flex gap-1 text-sm">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="px-2 py-1 hover:text-brand disabled:opacity-30">↑</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === qs.length - 1} aria-label="Move down" className="px-2 py-1 hover:text-brand disabled:opacity-30">↓</button>
              <button type="button" onClick={() => del(i)} className="px-2 py-1 text-brand">Remove</button>
            </div>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <label className="block text-sm font-medium">Question (English)<input value={q.labelEn} onChange={(e) => set(i, { labelEn: e.target.value })} className="input mt-1" /></label>
            <label className="block text-sm font-medium">Question (Arabic)<input dir="rtl" value={q.labelAr} onChange={(e) => set(i, { labelAr: e.target.value })} className="input mt-1" /></label>
            <label className="block text-sm font-medium">Answer type
              <select value={q.type} onChange={(e) => set(i, { type: e.target.value })} className="input mt-1">{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </label>
            <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={q.required} onChange={(e) => set(i, { required: e.target.checked })} className="h-4 w-4 accent-[rgb(var(--brand))]" /> Applicant must answer</label>
            {(q.type === "SELECT" || q.type === "MULTI") && (<>
              <label className="block text-sm font-medium">Choices (English), one per line<textarea rows={4} value={q.optionsEn} onChange={(e) => set(i, { optionsEn: e.target.value })} className="input mt-1" /></label>
              <label className="block text-sm font-medium">Choices (Arabic), same order<textarea dir="rtl" rows={4} value={q.optionsAr} onChange={(e) => set(i, { optionsAr: e.target.value })} className="input mt-1" /></label>
            </>)}
          </div>
        </div>
      ))}
      <button type="button" onClick={() => setQs((a) => [...a, blank()])} className="btn btn-ghost">+ Add a question</button>
    </div>
  );
}
