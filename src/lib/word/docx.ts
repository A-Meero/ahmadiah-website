/**
 * A small Word (.docx) writer and reader made for round trips: the admin exports an entry, someone edits it in Word,
 * and the same file is imported back.
 *
 * How the document stays machine-readable while people edit it freely:
 * - every value sits in a Word content control (the grey "box" around a field) whose tag names the field ("f:titleEn").
 *   The controls are locked against deletion, so clearing a value never removes the box itself.
 * - single pictures (cover, logo, photo) sit in a content control tagged "img:<field>".
 * - every exported picture carries a token in its alt text ("ahm:<ref>:<hash of the bytes>"), so on import an untouched
 *   picture is recognised and kept, while a new or replaced picture is uploaded. Any picture anywhere else in the body
 *   counts as a gallery picture, in document order.
 * - the entry's type, id and version are stored as custom document properties (and repeated in the document).
 * If a control is lost anyway (e.g. text pasted over a whole table), the reader falls back to the field label in the
 * first column of the row.
 */
import JSZip from "jszip";
import * as cheerio from "cheerio";
import { createHash } from "node:crypto";

// ───────────────────────────── writing ─────────────────────────────

export type Pic = { data: Buffer; ext: "jpeg" | "png"; w: number; h: number; token: string };
export type DocRow =
  | { type: "field"; key: string; label: string; hint?: string; value: string; mode: "line" | "multi" | "choice"; choices?: string[]; rtl?: boolean }
  | { type: "slot"; key: string; label: string; hint?: string; pic?: Pic | null; marker?: string }
  | { type: "info"; label: string; value: string; tag?: string };
export type GalleryItem = { pic: Pic } | { marker: string };
export type DocBlock =
  | { kind: "heading"; text: string }
  | { kind: "para"; text: string; muted?: boolean }
  | { kind: "table"; rows: DocRow[] }
  | { kind: "gallery"; items: GalleryItem[] };
export type DocSpec = { title: string; subtitle?: string; props: Record<string, string>; blocks: DocBlock[] };

export const keepMarker = (token: string) => `[[keep:${token}]]`;
export const hashBytes = (b: Buffer | Uint8Array) => createHash("sha1").update(b).digest("hex").slice(0, 12);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  // characters XML 1.0 does not allow
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");

const NS = [
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"',
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"',
  'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"',
].join(" ");

const RTL_P = "<w:bidi/>";
const RTL_R = "<w:rtl/>";

/** A run of text; new lines become line breaks, tabs become tabs. */
function runs(text: string, rPr = "") {
  const parts = text.split(/(\n|\t)/);
  let out = "";
  for (const p of parts) {
    if (p === "\n") out += `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ""}<w:br/></w:r>`;
    else if (p === "\t") out += `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ""}<w:tab/></w:r>`;
    else if (p) out += `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ""}<w:t xml:space="preserve">${esc(p)}</w:t></w:r>`;
  }
  return out || `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ""}<w:t xml:space="preserve"></w:t></w:r>`;
}
const para = (text: string, { style, pPr = "", rPr = "" }: { style?: string; pPr?: string; rPr?: string } = {}) =>
  `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ""}${pPr}</w:pPr>${runs(text, rPr)}</w:p>`;

const MUTED = '<w:color w:val="767676"/><w:sz w:val="18"/><w:szCs w:val="18"/>';
const PLACEHOLDER = '<w:color w:val="A6A6A6"/>';

class Writer {
  media: { name: string; data: Buffer; rid: string }[] = [];
  private nextPic = 1;

  picture(p: Pic, maxIn = 4, maxHIn = 3) {
    const rid = `rIdImg${this.media.length + 1}`;
    const name = `image${this.media.length + 1}.${p.ext === "jpeg" ? "jpg" : "png"}`;
    this.media.push({ name, data: p.data, rid });
    const EMU = 914400;
    let w = maxIn, h = (p.h / p.w) * w;
    if (h > maxHIn) { h = maxHIn; w = (p.w / p.h) * h; }
    const cx = Math.round(w * EMU), cy = Math.round(h * EMU), id = this.nextPic++;
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>`
      + `<wp:docPr id="${id}" name="Picture ${id}" descr="${esc(p.token)}" title="${esc(p.token)}"/>`
      + `<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>`
      + `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>`
      + `<pic:nvPicPr><pic:cNvPr id="${id}" name="${name}" descr="${esc(p.token)}"/><pic:cNvPicPr><a:picLocks noChangeAspect="1"/></pic:cNvPicPr></pic:nvPicPr>`
      + `<pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>`
      + `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>`
      + `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  }

  labelCell(label: string, hint?: string) {
    return `<w:tc><w:tcPr><w:tcW w:w="3100" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/></w:tcPr>`
      + para(label, { rPr: "<w:b/>" }) + (hint ? para(hint, { rPr: MUTED }) : "") + `</w:tc>`;
  }

  fieldCell(r: Extract<DocRow, { type: "field" }>) {
    const pPr = r.rtl ? RTL_P : "", rPr = r.rtl ? RTL_R : "";
    const empty = r.value === "";
    const common = `<w:alias w:val="${esc(r.label)}"/><w:tag w:val="f:${esc(r.key)}"/><w:lock w:val="sdtLocked"/>`;
    const tc = (inner: string) => `<w:tc><w:tcPr><w:tcW w:w="6260" w:type="dxa"/></w:tcPr>${inner}</w:tc>`;
    if (r.mode === "choice") {
      const items = (r.choices ?? []).map((c) => `<w:listItem w:displayText="${esc(c)}" w:value="${esc(c)}"/>`).join("");
      const shown = empty ? "Choose an item." : r.value;
      return tc(`<w:p><w:pPr>${pPr}</w:pPr><w:sdt><w:sdtPr>${common}${empty ? "<w:showingPlcHdr/>" : ""}<w:dropDownList>${items}</w:dropDownList></w:sdtPr>`
        + `<w:sdtContent>${runs(shown, empty ? PLACEHOLDER : rPr)}</w:sdtContent></w:sdt></w:p>`);
    }
    if (r.mode === "line") {
      return tc(`<w:p><w:pPr>${pPr}</w:pPr><w:sdt><w:sdtPr>${common}${empty ? "<w:showingPlcHdr/>" : ""}<w:text/></w:sdtPr>`
        + `<w:sdtContent>${runs(empty ? (r.rtl ? "اكتب هنا" : "Click to type.") : r.value, empty ? PLACEHOLDER + rPr : rPr)}</w:sdtContent></w:sdt></w:p>`);
    }
    // multi-line: a block control that may hold any number of paragraphs
    const paras = empty ? [para(r.rtl ? "اكتب هنا" : "Click to type.", { pPr, rPr: PLACEHOLDER + rPr })] : r.value.split("\n").map((l) => para(l, { pPr, rPr }));
    return tc(`<w:sdt><w:sdtPr>${common}${empty ? "<w:showingPlcHdr/>" : ""}</w:sdtPr><w:sdtContent>${paras.join("")}</w:sdtContent></w:sdt>`);
  }

  slotCell(r: Extract<DocRow, { type: "slot" }>) {
    let inner: string;
    if (r.pic) inner = `<w:p>${this.picture(r.pic, 3.2, 2.4)}</w:p>`;
    else if (r.marker) inner = para(`${r.marker} (current picture kept: it could not be shown here)`, { rPr: MUTED });
    else inner = para("No picture. Insert one here (Insert › Pictures) to add it.", { rPr: PLACEHOLDER });
    return `<w:tc><w:tcPr><w:tcW w:w="6260" w:type="dxa"/></w:tcPr><w:sdt><w:sdtPr><w:alias w:val="${esc(r.label)}"/><w:tag w:val="img:${esc(r.key)}"/><w:lock w:val="sdtLocked"/></w:sdtPr><w:sdtContent>${inner}</w:sdtContent></w:sdt></w:tc>`;
  }

  table(rows: DocRow[]) {
    const border = '<w:top w:val="single" w:sz="4" w:color="BFBFBF"/><w:left w:val="single" w:sz="4" w:color="BFBFBF"/><w:bottom w:val="single" w:sz="4" w:color="BFBFBF"/><w:right w:val="single" w:sz="4" w:color="BFBFBF"/><w:insideH w:val="single" w:sz="4" w:color="BFBFBF"/><w:insideV w:val="single" w:sz="4" w:color="BFBFBF"/>';
    const trs = rows.map((r) => {
      const cells = r.type === "field" ? this.labelCell(r.label, r.hint) + this.fieldCell(r)
        : r.type === "slot" ? this.labelCell(r.label, r.hint) + this.slotCell(r)
        : this.labelCell(r.label) + `<w:tc><w:tcPr><w:tcW w:w="6260" w:type="dxa"/></w:tcPr>${r.tag
          ? `<w:p><w:sdt><w:sdtPr><w:alias w:val="${esc(r.label)}"/><w:tag w:val="${esc(r.tag)}"/><w:lock w:val="sdtContentLocked"/><w:text/></w:sdtPr><w:sdtContent>${runs(r.value, '<w:color w:val="595959"/>')}</w:sdtContent></w:sdt></w:p>`
          : para(r.value, { rPr: '<w:color w:val="595959"/>' })}</w:tc>`;
      return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells}</w:tr>`;
    }).join("");
    return `<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblBorders>${border}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr>`
      + `<w:tblGrid><w:gridCol w:w="3100"/><w:gridCol w:w="6260"/></w:tblGrid>${trs}</w:tbl>${para("")}`;
  }

  gallery(items: GalleryItem[]) {
    const inner = items.length
      ? items.map((it) => "pic" in it ? `<w:p><w:pPr><w:spacing w:after="160"/></w:pPr>${this.picture(it.pic, 3.6, 2.6)}</w:p>` : para(`${it.marker} (picture kept: it could not be shown here)`, { rPr: MUTED })).join("")
      : para("No pictures yet. Insert pictures here (Insert › Pictures).", { rPr: PLACEHOLDER });
    return `<w:sdt><w:sdtPr><w:alias w:val="Gallery pictures"/><w:tag w:val="gallery"/><w:lock w:val="sdtLocked"/></w:sdtPr><w:sdtContent>${inner}</w:sdtContent></w:sdt>${para("")}`;
  }
}

export async function buildDocx(spec: DocSpec): Promise<Buffer> {
  const w = new Writer();
  let body = para(spec.title, { style: "Title" });
  if (spec.subtitle) body += para(spec.subtitle, { rPr: MUTED });
  for (const b of spec.blocks) {
    if (b.kind === "heading") body += para(b.text, { style: "Heading1" });
    else if (b.kind === "para") body += para(b.text, b.muted ? { rPr: MUTED } : {});
    else if (b.kind === "table") body += w.table(b.rows);
    else body += w.gallery(b.items);
  }
  body += `<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>`;
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document ${NS}><w:body>${body}</w:body></w:document>`;

  const zip = new JSZip();
  zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
    + `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>`
    + `<Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/>`
    + `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>`
    + `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>`
    + `<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>`
    + `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>`
    + `<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>`
    + `<Override PartName="/docProps/custom.xml" ContentType="application/vnd.openxmlformats-officedocument.custom-properties+xml"/></Types>`);
  zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
    + `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>`
    + `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>`
    + `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>`
    + `<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties" Target="docProps/custom.xml"/></Relationships>`);
  zip.file("docProps/core.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">`
    + `<dc:title>${esc(spec.title)}</dc:title><dc:creator>Ahmadiah admin</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`);
  zip.file("docProps/app.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Ahmadiah admin</Application></Properties>`);
  zip.file("docProps/custom.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">`
    + Object.entries(spec.props).map(([k, v], i) => `<property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="${i + 2}" name="${esc(k)}"><vt:lpwstr>${esc(v)}</vt:lpwstr></property>`).join("")
    + `</Properties>`);
  zip.file("word/document.xml", document);
  zip.file("word/styles.xml", STYLES);
  zip.file("word/settings.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
  zip.file("word/_rels/document.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
    + `<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`
    + `<Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>`
    + w.media.map((m) => `<Relationship Id="${m.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.name}"/>`).join("")
    + `</Relationships>`);
  for (const m of w.media) zip.file(`word/media/${m.name}`, m.data);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-GB" w:bidi="ar-KW"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="120"/></w:pPr><w:rPr><w:b/><w:color w:val="A11D21"/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="320" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="262626"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>
</w:styles>`;

// ───────────────────────────── reading ─────────────────────────────

/** A picture found in the document (or a "keep" marker standing in for one). */
export type FoundPic = {
  token: string;        // alt-text token of an exported picture, "" for a new one
  data?: Buffer; ext?: string; hash?: string;
  problem?: string;     // e.g. a linked (not embedded) picture
  tag?: string;         // the content control it sits in ("img:cover", "gallery", "f:descEn" …)
  rowLabel?: string;    // first-column label of the table row it sits in
  marker?: boolean;     // a [[keep:…]] text marker, not a real picture
};
export type ParsedDocx = {
  props: Record<string, string>;
  tagged: Map<string, { text: string; placeholder: boolean }>;
  rows: { label: string; text: string; tagged: boolean; tags: string[] }[];
  pics: FoundPic[];
};

type N = { type: string; name?: string; attribs?: Record<string, string>; children?: N[]; data?: string };
const kids = (n: N) => n.children ?? [];
const isEl = (n: N, name: string) => n.type !== "text" && n.name === name;
const find = (n: N, name: string): N | undefined => { for (const c of kids(n)) { if (isEl(c, name)) return c; const f = find(c, name); if (f) return f; } };
const child = (n: N, name: string) => kids(n).find((c) => isEl(c, name));
const SKIP = new Set(["w:delText", "w:instrText", "mc:Fallback", "w:sdtPr", "w:rPr", "w:pPr", "w:del", "w:moveFrom"]);

/** The text of a node: paragraphs separated by new lines. */
export function textOf(node: N): string {
  const lines: string[] = [];
  let cur: string[] = [];
  const rec = (n: N) => {
    if (n.type === "text") return;
    if (n.name && SKIP.has(n.name)) return;
    if (n.name === "w:p") {
      const saved = cur; cur = [];
      kids(n).forEach(rec);
      lines.push(cur.join("")); cur = saved;
      return;
    }
    if (n.name === "w:t") { cur.push(kids(n).map((c) => c.data ?? "").join("")); return; }
    if (n.name === "w:tab") { cur.push("\t"); return; }
    if (n.name === "w:br" || n.name === "w:cr") { cur.push("\n"); return; }
    kids(n).forEach(rec);
  };
  rec(node);
  if (cur.length) lines.push(cur.join(""));
  return lines.join("\n");
}

export async function readDocx(buf: Buffer): Promise<ParsedDocx> {
  let zip: JSZip;
  try { zip = await JSZip.loadAsync(buf); } catch { throw new Error("This is not a Word document (.docx). Save it in Word as “Word Document (*.docx)” and try again."); }
  const docXml = await zip.file("word/document.xml")?.async("string");
  if (!docXml) throw new Error("This file has no Word document inside. Save it in Word as “Word Document (*.docx)” and try again.");

  // custom properties (type, id, version)
  const props: Record<string, string> = {};
  const custom = await zip.file("docProps/custom.xml")?.async("string");
  if (custom) {
    const $c = cheerio.load(custom, { xml: true });
    $c("property").each((_, el) => { const name = $c(el).attr("name"); if (name) props[name] = $c(el).text().trim(); });
  }

  // picture relationships
  const rels = new Map<string, { target: string; external: boolean }>();
  const relXml = await zip.file("word/_rels/document.xml.rels")?.async("string");
  if (relXml) {
    const $r = cheerio.load(relXml, { xml: true });
    $r("Relationship").each((_, el) => { const a = $r(el); rels.set(a.attr("Id") ?? "", { target: a.attr("Target") ?? "", external: a.attr("TargetMode") === "External" }); });
  }
  const media = async (rid: string): Promise<Pick<FoundPic, "data" | "ext" | "hash" | "problem">> => {
    const rel = rels.get(rid);
    if (!rel) return { problem: "a picture whose file is missing from the document" };
    if (rel.external) return { problem: "a linked picture (it points to a file or web address instead of being inside the document). In Word, use Insert › Pictures › This Device" };
    const target = rel.target.startsWith("/") ? rel.target.slice(1) : `word/${rel.target}`;
    const f = zip.file(target.replace(/\/\.\//g, "/"));
    if (!f) return { problem: "a picture whose file is missing from the document" };
    const data = await f.async("nodebuffer");
    return { data, ext: (target.split(".").pop() ?? "").toLowerCase(), hash: hashBytes(data) };
  };

  const $ = cheerio.load(docXml, { xml: true });
  const root = $.root()[0] as unknown as N;
  const body = find(root, "w:body");
  if (!body) throw new Error("The Word document is empty.");

  const tagged = new Map<string, { text: string; placeholder: boolean }>();
  const rows: ParsedDocx["rows"] = [];
  const pending: (FoundPic & { rid?: string })[] = [];

  const visit = (n: N, ctx: { tag?: string; rowLabel?: string }) => {
    if (n.type === "text") return;
    const name = n.name ?? "";
    if (SKIP.has(name) && name !== "w:sdtPr") return;
    if (name === "w:sdt") {
      const pr = child(n, "w:sdtPr"), content = child(n, "w:sdtContent");
      const tag = pr && child(pr, "w:tag")?.attribs?.["w:val"];
      if (tag && content && !tagged.has(tag)) tagged.set(tag, { text: textOf(content), placeholder: !!(pr && child(pr, "w:showingPlcHdr")) });
      if (content) visit(content, tag ? { ...ctx, tag } : ctx);
      return;
    }
    if (name === "w:tr") {
      const cells = kids(n).filter((c) => isEl(c, "w:tc"));
      if (cells.length >= 2) {
        const label = textOf(cells[0]).split("\n")[0].trim();
        const rest = cells.slice(1);
        const tags: string[] = [];
        const collect = (x: N) => { if (isEl(x, "w:tag") && x.attribs?.["w:val"]) tags.push(x.attribs["w:val"]); kids(x).forEach(collect); };
        rest.forEach(collect);
        rows.push({ label, text: rest.map(textOf).join("\n"), tagged: tags.length > 0, tags });
        rest.forEach((c) => visit(c, { ...ctx, rowLabel: label }));
        return;
      }
    }
    if (name === "w:drawing" || name === "w:pict") {
      const blip = find(n, "a:blip"), vml = find(n, "v:imagedata");
      const docPr = find(n, "wp:docPr");
      const alt = [docPr?.attribs?.descr, docPr?.attribs?.title, docPr?.attribs?.name, find(n, "pic:cNvPr")?.attribs?.descr, vml?.attribs?.["o:title"]].filter(Boolean).join(" ");
      const token = /ahm:[A-Za-z0-9_.:-]+/.exec(alt)?.[0] ?? "";
      const rid = blip?.attribs?.["r:embed"] || blip?.attribs?.["r:link"] || vml?.attribs?.["r:id"];
      if (rid) pending.push({ token, rid, ...ctx });
      else if (name === "w:drawing" && find(n, "a:graphicData") && !find(n, "wps:txbx")) pending.push({ token, ...ctx, problem: "a drawing or chart that is not a picture" });
      return;
    }
    if (name === "w:p") {
      // read markers from the whole paragraph: Word often splits text into several runs (spelling marks, edits)
      for (const m of textOf(n).matchAll(/\[\[keep:(ahm:[A-Za-z0-9_.:-]+)\]\]/g)) pending.push({ token: m[1], marker: true, ...ctx });
    }
    if (name === "mc:AlternateContent") { const choice = child(n, "mc:Choice"); if (choice) visit(choice, ctx); return; }
    kids(n).forEach((c) => visit(c, ctx));
  };
  visit(body, {});

  const pics: FoundPic[] = [];
  for (const p of pending) {
    const { rid, ...rest } = p;
    pics.push(rid ? { ...rest, ...(await media(rid)) } : rest);
  }
  return { props, tagged, rows, pics };
}
