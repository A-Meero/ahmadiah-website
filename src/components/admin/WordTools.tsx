import { importWordDocs } from "@/app/admin/(panel)/word/actions";

const href = (type: string, q: Record<string, string | undefined>) =>
  `/admin/api/word/${type}?${new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => !!e[1]))}`;

function ImportForm({ returnTo, multiple, label }: { returnTo: string; multiple?: boolean; label: string }) {
  return (
    <form action={importWordDocs} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="returnTo" value={returnTo} />
      <input type="file" name="docs" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple={multiple} required className="max-w-full text-sm" />
      <button className="btn btn-ghost nav-cta">{label}</button>
      <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" name="force" /> Import even if the entry changed since the download</label>
    </form>
  );
}

/** On an entry's edit page: download it as Word, or import the edited document back. */
export function WordEntry({ type, id, returnTo }: { type: string; id: string; returnTo: string }) {
  return (
    <section className="word-tools mt-10 border hairline bg-raised p-5">
      <h2 className="font-display text-lg">Word document</h2>
      <p className="mt-1 text-sm text-muted">Download this entry as a Word document with all its text and pictures, edit it in Word (text, and adding, removing or moving pictures), then import it here to update the entry.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <a href={href(type, { id })} className="btn nav-cta">Download as Word</a>
      </div>
      <div className="mt-4 border-t hairline pt-4"><ImportForm returnTo={returnTo} label="Import edited Word document" /></div>
    </section>
  );
}

/** On a list page: download every entry (or a blank document for a new one), or import several edited documents at once. */
export function WordList({ type, returnTo, query, allLabel = "Download all as Word (.zip)", blankLabel = "Blank document for a new entry", more = [] }: {
  type: string; returnTo: string; query?: Record<string, string | undefined>; allLabel?: string; blankLabel?: string;
  more?: { type: string; allLabel: string; blankLabel: string }[]; // other kinds of entry managed on the same page
}) {
  return (
    <details className="word-tools mt-4 border hairline bg-surface p-3 text-sm">
      <summary className="cursor-pointer font-medium">Word documents: download and import</summary>
      <p className="mt-2 text-muted">Each entry becomes its own Word document with all its text and pictures. Edit them in Word, then import them here (several at once is fine). A blank document creates a new entry when imported.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <a href={href(type, { all: "1", ...query })} className="btn btn-ghost nav-cta">{allLabel}</a>
        <a href={href(type, { id: "new" })} className="btn btn-ghost nav-cta">{blankLabel}</a>
        {more.map((m) => [
          <a key={`${m.type}-all`} href={href(m.type, { all: "1" })} className="btn btn-ghost nav-cta">{m.allLabel}</a>,
          <a key={`${m.type}-new`} href={href(m.type, { id: "new" })} className="btn btn-ghost nav-cta">{m.blankLabel}</a>,
        ])}
      </div>
      <div className="mt-3 border-t hairline pt-3"><ImportForm returnTo={returnTo} multiple label="Import Word documents" /></div>
    </details>
  );
}

/** A small download link, for compact rows (divisions and categories). */
export function WordLink({ type, id }: { type: string; id: string }) {
  return <a href={href(type, { id })} className="text-muted hover:text-brand" title="Download as a Word document">Word</a>;
}
