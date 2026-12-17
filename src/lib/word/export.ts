import "server-only";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { buildDocx, hashBytes, keepMarker, type DocBlock, type DocRow, type GalleryItem, type Pic } from "./docx";
import type { Loaded, WField, WordType } from "./types";

export const FORMAT = "1";

/** Picture tokens, kept in each exported picture's alt text. */
export const slotRef = (key: string, p: string) => `ahm:s:${key}:${hashBytes(Buffer.from(p))}`;
export const galleryRef = (id: string) => `ahm:g:${id}`;

/** Reads a stored picture (/media/… or a file under /public) and makes a Word-friendly JPEG/PNG of it. */
async function loadPic(p: string | null | undefined, ref: string): Promise<Pic | null> {
  if (!p || !p.startsWith("/") || p.startsWith("//")) return null;
  const file = p.startsWith("/media/")
    ? path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "public", ...p.slice(7).split("/"))
    : path.resolve("public", ...p.slice(1).split("/"));
  const root = p.startsWith("/media/") ? path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "public") : path.resolve("public");
  if (!file.startsWith(root + path.sep)) return null;
  try {
    const img = sharp(await readFile(file), { failOn: "none", density: 150 }).rotate().resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true });
    const meta = await img.metadata();
    const alpha = !!meta.hasAlpha;
    const { data, info } = await (alpha ? img.png({ compressionLevel: 9 }) : img.flatten({ background: "#ffffff" }).jpeg({ quality: 84, mozjpeg: true })).toBuffer({ resolveWithObject: true });
    return { data, ext: alpha ? "png" : "jpeg", w: info.width, h: info.height, token: `${ref}:${hashBytes(data)}` };
  } catch {
    return null;
  }
}

/** What a stored value looks like in Word. */
export function displayValue(f: WField, v: string) {
  if (f.kind === "check") return v === "on" ? "Yes" : "No";
  if (f.kind === "choice") return f.options?.find((o) => o[0] === v)?.[1] ?? v;
  if (f.kind === "datetime") return v.replace("T", " ");
  return v;
}

export async function buildEntryDocx(type: WordType, loaded: Loaded, fields: WField[]): Promise<Buffer> {
  const blocks: DocBlock[] = [];
  blocks.push({ kind: "para", muted: true, text:
    "How to use this document: change the text inside the boxes in the right-hand column, then save it as a Word document (.docx) and import it on the admin page of this "
    + `${type.singular.toLowerCase()} (or on the ${type.plural} list). Empty boxes are cleared on the website. `
    + (type.slots.length || type.gallery ? "To change a picture, click it, delete it and insert the new one (Insert › Pictures) in the same box. " : "")
    + (type.gallery ? `In “${type.gallery.label}”, insert, delete or move pictures; their order here becomes the order on the website. ` : "")
    + "Leave the labels in the left-hand column and the “About this document” part as they are." });

  // fields, grouped by section
  const sections: { name: string; rows: DocRow[] }[] = [];
  for (const f of fields) {
    const name = f.section ?? "Details";
    let sec = sections.find((x) => x.name === name);
    if (!sec) sections.push((sec = { name, rows: [] }));
    const value = displayValue(f, loaded.values[f.key] ?? "");
    const hint = [f.required ? "Required." : "", f.kind === "check" ? "Yes or No." : "", f.hint ?? ""].filter(Boolean).join(" ") || undefined;
    if (f.kind === "check") sec.rows.push({ type: "field", key: f.key, label: f.label, hint, value, mode: "choice", choices: ["Yes", "No"] });
    else if (f.kind === "choice") sec.rows.push({ type: "field", key: f.key, label: f.label, hint, value, mode: "choice", choices: (f.options ?? []).map((o) => o[1]) });
    else sec.rows.push({ type: "field", key: f.key, label: f.label, hint, value, mode: f.kind === "multi" ? "multi" : "line", rtl: f.rtl });
  }
  for (const sec of sections) blocks.push({ kind: "heading", text: sec.name }, { kind: "table", rows: sec.rows });

  if (type.slots.length) {
    const rows: DocRow[] = [];
    for (const sl of type.slots) {
      const current = loaded.images[sl.key];
      const ref = current ? slotRef(sl.key, current) : "";
      const pic = current ? await loadPic(current, ref) : null;
      rows.push({ type: "slot", key: sl.key, label: sl.label, hint: sl.hint, pic, marker: current && !pic ? keepMarker(ref) : undefined });
    }
    blocks.push({ kind: "heading", text: "Pictures" }, { kind: "table", rows });
  }

  if (type.gallery) {
    const items: GalleryItem[] = [];
    for (const g of loaded.gallery) {
      const pic = await loadPic(g.path, galleryRef(g.id));
      items.push(pic ? { pic } : { marker: keepMarker(galleryRef(g.id)) });
    }
    blocks.push({ kind: "heading", text: type.gallery.label }, { kind: "para", muted: true, text: type.gallery.hint }, { kind: "gallery", items });
  }

  blocks.push({ kind: "heading", text: "About this document" }, { kind: "table", rows: [
    { type: "info", label: "Kind of entry", value: type.key, tag: "meta:type" },
    { type: "info", label: "Entry ID", value: loaded.id ?? "new", tag: "meta:id" },
    ...loaded.info.map(([label, value]): DocRow => ({ type: "info", label, value })),
    { type: "info", label: "Downloaded", value: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC" },
  ] });

  return buildDocx({
    title: loaded.id ? loaded.title : `New ${type.singular.toLowerCase()}`,
    subtitle: `${type.singular} · Ahmadiah website admin`,
    props: { "ahm.format": FORMAT, "ahm.type": type.key, "ahm.id": loaded.id ?? "", "ahm.version": loaded.version },
    blocks,
  });
}

/** A safe download name such as "Project - Kuwait Towers.docx". */
export function fileName(type: WordType, loaded: Loaded) {
  const t = (loaded.id ? loaded.title : `New ${type.singular.toLowerCase()}`).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return `${type.singular} - ${t || loaded.id}.docx`;
}
