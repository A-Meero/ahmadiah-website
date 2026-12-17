import { NextResponse, type NextRequest } from "next/server";
import JSZip from "jszip";
import { getUser } from "@/lib/auth";
import { roleOf } from "@/lib/roles";
import { WORD_TYPES } from "@/lib/word/types";
import { buildEntryDocx, fileName } from "@/lib/word/export";

export const dynamic = "force-dynamic";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const disposition = (name: string) => `attachment; filename="${name.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "'")}"; filename*=UTF-8''${encodeURIComponent(name)}`;

/**
 * Word export of admin entries.
 *   ?id=<id>   one entry as .docx      ?id=new   a blank document for a new entry
 *   ?all=1     every entry of the kind as a .zip of .docx files (projects: the list page being viewed, 25 at a time)
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  const user = await getUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });
  const type = WORD_TYPES[(await params).type];
  if (!type) return new NextResponse("Not found", { status: 404 });
  if (!type.roles.includes(roleOf(user.role))) return new NextResponse("Forbidden", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const fields = await type.fields();
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

  if (sp.get("all")) {
    const ids = await type.list({ q: sp.get("q") ?? undefined, status: sp.get("status") ?? undefined, page: Math.max(1, Number(sp.get("page")) || 1) });
    const zip = new JSZip(); const names = new Set<string>();
    for (const id of ids) {
      const loaded = await type.load(id);
      if (!loaded) continue;
      let name = fileName(type, loaded);
      for (let n = 2; names.has(name.toLowerCase()); n++) name = fileName(type, loaded).replace(/\.docx$/, ` (${n}).docx`);
      names.add(name.toLowerCase());
      zip.file(name, await buildEntryDocx(type, loaded, fields));
    }
    const buf = await zip.generateAsync({ type: "nodebuffer", compression: "STORE" }); // .docx files are already compressed
    const page = sp.get("page") && Number(sp.get("page")) > 1 ? ` (page ${sp.get("page")})` : "";
    return new NextResponse(new Uint8Array(buf), { headers: { ...headers, "Content-Type": "application/zip", "Content-Disposition": disposition(`${type.plural}${page} - Word.zip`) } });
  }

  const id = sp.get("id") ?? "";
  const loaded = await type.load(id && id !== "new" ? id : null);
  if (!loaded) return new NextResponse("Not found", { status: 404 });
  const buf = await buildEntryDocx(type, loaded, fields);
  return new NextResponse(new Uint8Array(buf), { headers: { ...headers, "Content-Type": DOCX, "Content-Disposition": disposition(fileName(type, loaded)) } });
}
