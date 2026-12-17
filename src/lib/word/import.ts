import "server-only";
import { readDocx, type FoundPic } from "./docx";
import { displayValue, galleryRef, slotRef } from "./export";
import { WORD_TYPES, type WField, type WordType } from "./types";
import type { Role } from "@/lib/roles";

const PIC_TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", jpe: "image/jpeg", gif: "image/gif", webp: "image/webp", tif: "image/tiff", tiff: "image/tiff", svg: "image/svg+xml", avif: "image/avif" };

export type Prepared = {
  type: WordType; id: string | null; title: string;
  fd: FormData;
  changes: string[];   // human summary of what changes
};

const PLACEHOLDERS = new Set(["click to type.", "choose an item.", "click or tap here to enter text.", "اكتب هنا"]);
const clean = (t: string) => t.replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n").map((l) => l.replace(/\s+$/, "")).join("\n").trim();

/** Turns what was typed in Word into the value the edit form would send. Throws a readable message when it can't. */
function toFormValue(f: WField, raw: string): string {
  const t = clean(raw);
  const line = t.replace(/\s*\n\s*/g, " ");
  const bad = (what: string) => { throw new Error(`“${f.label}”: ${what}`); };
  switch (f.kind) {
    case "multi": return t;
    case "line": return line;
    case "check": {
      const v = line.toLowerCase();
      if (["yes", "y", "true", "on", "1", "✓", "✔", "x", "نعم"].includes(v)) return "on";
      if (["no", "n", "false", "off", "0", "", "لا", "choose an item."].includes(v)) return "";
      return bad(`write Yes or No (found “${line}”).`);
    }
    case "choice": {
      if (!line || line.toLowerCase() === "choose an item.") return f.options?.some((o) => o[0] === "") ? "" : f.options?.[0]?.[0] ?? "";
      const o = f.options?.find((x) => x[1].toLowerCase() === line.toLowerCase()) ?? f.options?.find((x) => x[0].toLowerCase() === line.toLowerCase());
      if (!o) return bad(`“${line}” is not one of the choices. Pick one from the box's drop-down list.`);
      return o[0];
    }
    case "int": case "float": {
      if (!line) return "";
      const n = Number(line.replace(/,/g, ""));
      if (!Number.isFinite(n) || (f.kind === "int" && !Number.isInteger(n))) return bad(`“${line}” is not a ${f.kind === "int" ? "whole " : ""}number.`);
      return String(n);
    }
    case "date": {
      if (!line) return "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(line) || isNaN(+new Date(`${line}T00:00:00Z`))) return bad(`write the date as YYYY-MM-DD (found “${line}”).`);
      return line;
    }
    case "datetime": {
      if (!line) return "";
      const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}):(\d{2}))?$/.exec(line);
      if (!m) return bad(`write it as YYYY-MM-DD HH:MM (found “${line}”).`);
      return `${m[1]}T${(m[2] ?? "00").padStart(2, "0")}:${m[3] ?? "00"}`;
    }
  }
}

const picName = (p: FoundPic, n: number) => `word-picture-${n}.${p.ext === "jpe" ? "jpg" : p.ext}`;
function picProblem(p: FoundPic, where: string) {
  if (p.problem) return `${where} has ${p.problem}.`;
  if (!p.marker && (!p.ext || !PIC_TYPES[p.ext])) return `${where} has a picture in a format the website can't use (.${p.ext}). Insert it as a JPG or PNG instead.`;
  return "";
}
/** Is this the very picture that was exported (same token, bytes untouched)? */
const sameAs = (p: FoundPic, ref: string) => {
  if (!p.token.startsWith(ref)) return false;
  const rest = p.token.slice(ref.length);
  if (p.marker) return rest === "";
  return rest === `:${p.hash}`;
};

/** Reads an edited Word document and works out the form to submit. Throws an Error with a readable message on any problem. */
export async function prepareImport(buf: Buffer, role: Role, { force = false } = {}): Promise<Prepared> {
  const doc = await readDocx(buf);
  const typeKey = doc.props["ahm.type"] || clean(doc.tagged.get("meta:type")?.text ?? "");
  const type = WORD_TYPES[typeKey];
  if (!type) throw new Error("This Word document was not downloaded from the admin, so it can't be imported. Download the entry as Word first and edit that file.");
  if (!type.roles.includes(role)) throw new Error(`Only administrators can import ${type.plural.toLowerCase()}.`);
  let id = doc.props["ahm.id"] ?? clean(doc.tagged.get("meta:id")?.text ?? "");
  if (id === "new") id = "";

  const loaded = await type.load(id || null);
  if (!loaded) throw new Error(`The ${type.singular.toLowerCase()} in this document no longer exists (it may have been deleted).`);
  const version = doc.props["ahm.version"];
  if (!force && version && loaded.version && version !== loaded.version)
    throw new Error(`“${loaded.title}” was changed in the admin after this document was downloaded. Download it again and redo your edits there, or tick “Import even if the entry changed since the download” to overwrite those changes.`);

  const fields = await type.fields();
  const fd = new FormData();
  for (const [k, v] of loaded.base) fd.set(k, v);
  const changes: string[] = [], errors: string[] = [];

  // ── fields: start from today's values, then take every field found in the document
  const values = { ...loaded.values };
  for (const f of fields) {
    const tag = `f:${f.key}`, tagged = doc.tagged.get(tag);
    let raw: string | undefined;
    if (tagged) {
      // Some editors (e.g. LibreOffice) keep only the first paragraph inside the box and put the rest after it in the same
      // cell, so when the box has a table cell to itself, the whole cell is the value.
      const own = doc.rows.find((r) => r.tags.includes(tag) && r.tags.filter((t) => t.startsWith("f:")).length === 1);
      raw = tagged.placeholder && (!own || clean(own.text) === clean(tagged.text)) ? "" : own ? own.text : tagged.text;
    } else raw = doc.rows.find((r) => r.label === f.label && !r.tagged)?.text;
    if (raw !== undefined && PLACEHOLDERS.has(clean(raw).toLowerCase())) raw = "";
    if (raw === undefined) continue; // the row was deleted: keep the current value
    try {
      const v = toFormValue(f, raw);
      if (f.required && !v) { errors.push(`“${f.label}” is required.`); continue; }
      if (v !== (loaded.values[f.key] ?? "")) changes.push(f.kind === "multi" ? f.label : `${f.label}: ${(displayValue(f, v) || "(empty)").slice(0, 60)}`);
      values[f.key] = v;
    } catch (e) { errors.push((e as Error).message); }
  }
  for (const f of fields) {
    const v = values[f.key] ?? "";
    if (f.kind === "check") { if (v === "on") fd.set(f.key, "on"); }
    else fd.set(f.key, v);
  }

  // ── pictures: sort every picture into its box (cover, logo …) or the gallery
  const slotOf = (p: FoundPic) => {
    if (p.tag?.startsWith("img:")) return type.slots.find((s) => s.key === p.tag!.slice(4));
    if (!p.tag && p.rowLabel) return type.slots.find((s) => s.label === p.rowLabel);
  };
  const inSlot = new Map<string, FoundPic[]>(); const loose: FoundPic[] = [];
  for (const p of doc.pics) { const sl = slotOf(p); if (sl) inSlot.set(sl.key, [...(inSlot.get(sl.key) ?? []), p]); else loose.push(p); }
  // no gallery and a single picture box left empty: a lone picture placed elsewhere is meant for that box
  const strays = loose.filter((p) => !p.marker && !p.token);
  if (!type.gallery && type.slots.length === 1 && strays.length === 1 && !(inSlot.get(type.slots[0].key)?.length)) {
    inSlot.set(type.slots[0].key, strays); loose.splice(loose.indexOf(strays[0]), 1);
  }
  let n = 0;
  for (const sl of type.slots) {
    const present = doc.tagged.has(`img:${sl.key}`) || doc.rows.some((r) => r.label === sl.label);
    if (!present) continue; // box removed from the document entirely: leave the picture alone
    const pics = inSlot.get(sl.key) ?? [];
    const current = loaded.images[sl.key];
    if (pics.length > 1) errors.push(`“${sl.label}” holds ${pics.length} pictures. Keep only one there.`);
    const p = pics[0];
    if (!p) { if (current) { fd.set(sl.remove, "on"); changes.push(`${sl.label}: removed`); } continue; }
    const problem = picProblem(p, `“${sl.label}”`);
    if (problem) { errors.push(problem); continue; }
    if (current && sameAs(p, slotRef(sl.key, current))) continue; // unchanged
    if (p.marker) continue; // a "keep" marker for a picture that is no longer there: nothing to do
    fd.set(sl.file, new File([new Uint8Array(p.data!)], picName(p, ++n), { type: PIC_TYPES[p.ext!] }));
    changes.push(`${sl.label}: ${current ? "replaced" : "added"}`);
  }

  if (type.gallery) {
    const byId = new Map(loaded.gallery.map((g) => [g.id, g]));
    const used = new Set<string>(); const order: string[] = []; let added = 0, k = 0;
    for (const p of loose) {
      const problem = picProblem(p, `“${type.gallery.label}”`);
      if (problem) { errors.push(problem); continue; }
      const gid = /^ahm:g:([A-Za-z0-9_-]+)/.exec(p.token)?.[1];
      if (gid && byId.has(gid) && !used.has(gid) && sameAs(p, galleryRef(gid))) { used.add(gid); order.push(`id:${gid}`); continue; }
      if (p.marker) continue;
      fd.append("gallery", new File([new Uint8Array(p.data!)], picName(p, ++n), { type: PIC_TYPES[p.ext!] }));
      order.push(`new:${k++}`); added++;
    }
    const removed = loaded.gallery.filter((g) => !used.has(g.id));
    for (const g of removed) fd.append("removeImage", g.id);
    fd.set("galleryOrder", order.join(","));
    const kept = loaded.gallery.filter((g) => used.has(g.id)).map((g) => `id:${g.id}`);
    const reordered = order.filter((o) => o.startsWith("id:")).join(",") !== kept.join(",");
    if (added) changes.push(`${type.gallery.label}: ${added} added`);
    if (removed.length) changes.push(`${type.gallery.label}: ${removed.length} removed`);
    const newBeforeOld = order.some((o, i) => o.startsWith("new:") && order.slice(i).some((x) => x.startsWith("id:")));
    if (reordered || newBeforeOld) changes.push(`${type.gallery.label}: new order`);
  } else if (loose.some((p) => !p.marker && !p.token)) {
    errors.push(`There are pictures outside the picture boxes. A ${type.singular.toLowerCase()} has no gallery, so put each picture in its box under “Pictures”, or remove the extra ones.`);
  }

  if (errors.length) throw new Error(errors.join(" "));
  return { type, id: loaded.id, title: values[fields.find((f) => f.required && f.kind === "line")?.key ?? ""] || loaded.title, fd, changes };
}
