"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { roleOf } from "@/lib/roles";
import { prepareImport } from "@/lib/word/import";
import { str } from "@/components/admin/ui";

const MAX_DOC = 40 * 1024 * 1024;

/** Where a save action sent us (its redirect), or the error it raised. */
function outcome(e: unknown): { url?: string; error?: string } {
  const digest = (e as { digest?: unknown })?.digest;
  if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) {
    const url = digest.split(";")[2] ?? "";
    const m = /[?&]error=([^&]*)/.exec(url);
    return m ? { error: decodeURIComponent(m[1].replace(/\+/g, " ")) } : { url };
  }
  return { error: (e as Error)?.message || "Unexpected error" };
}
const withQuery = (url: string, q: string) => `${url}${url.includes("?") ? "&" : "?"}${q}`;

/**
 * Imports one or more Word documents downloaded from the admin. Each one is replayed through the entry's normal save action,
 * so a data-entry user's import becomes an approval request, exactly like editing the form.
 */
export async function importWordDocs(fd: FormData) {
  const user = await requireUser();
  const role = roleOf(user.role);
  const back = str(fd, "returnTo").startsWith("/admin") ? str(fd, "returnTo") : "/admin";
  const force = fd.get("force") === "on";
  const files = fd.getAll("docs").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) redirect(withQuery(back, "error=" + encodeURIComponent("Choose a Word document (.docx) to import first.")));

  const done: string[] = [], queued: string[] = [], same: string[] = [], failed: string[] = [];
  let lastUrl = "", lastChanges: string[] = [];
  for (const file of files) {
    const label = file.name.replace(/\.docx$/i, "");
    if (file.size > MAX_DOC) { failed.push(`${label}: the file is larger than 40 MB`); continue; }
    if (/\.doc$/i.test(file.name)) { failed.push(`${label}: this is an old .doc file. In Word, use File › Save As › Word Document (.docx)`); continue; }
    let prepared;
    try { prepared = await prepareImport(Buffer.from(await file.arrayBuffer()), role, { force }); }
    catch (e) { failed.push(`${label}: ${(e as Error).message}`); continue; }
    if (prepared.id && prepared.changes.length === 0) { same.push(prepared.title); continue; }
    try {
      await prepared.type.save(prepared.fd);
      done.push(prepared.title);
    } catch (e) {
      const o = outcome(e);
      if (o.error) { failed.push(`${label}: ${o.error}`); continue; }
      if (o.url?.startsWith("/admin/requests")) queued.push(prepared.title);
      else { done.push(prepared.title); lastUrl = o.url ?? ""; lastChanges = prepared.changes; }
    }
  }

  const list = (xs: string[]) => xs.slice(0, 8).join(", ") + (xs.length > 8 ? ` and ${xs.length - 8} more` : "");
  const parts: string[] = [];
  if (done.length) parts.push(files.length === 1 ? `Imported from Word. Changed: ${lastChanges.slice(0, 12).join("; ")}${lastChanges.length > 12 ? " …" : ""}.` : `Imported ${done.length}: ${list(done)}.`);
  if (queued.length) parts.push(`Sent for approval: ${list(queued)}.`);
  if (same.length) parts.push(`No changes found in: ${list(same)}.`);

  if (failed.length) redirect(withQuery(back, "error=" + encodeURIComponent([`Could not import ${failed.length === files.length ? "" : `${failed.length} of ${files.length} documents`}`.trim() + ":", failed.join(" · "), ...parts].join(" "))));
  if (queued.length && !done.length && !same.length) redirect("/admin/requests?queued=1");
  if (files.length === 1 && done.length && lastUrl) {
    const u = new URL(lastUrl, "http://local");
    u.searchParams.set("saved", "1"); u.searchParams.set("msg", parts.join(" "));
    redirect(u.pathname + u.search);
  }
  redirect(withQuery(back, `saved=1&msg=${encodeURIComponent(parts.join(" "))}`));
}
