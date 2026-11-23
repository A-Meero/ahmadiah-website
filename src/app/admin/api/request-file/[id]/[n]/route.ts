import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { roleOf } from "@/lib/roles";
import { parsePayload, stagedFilePath } from "@/lib/requests";

const INLINE = ["image/png", "image/jpeg", "image/webp", "image/gif"];

// Files attached to a pending request: only the person who made it and managers / administrators can open them.
export async function GET(_: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const user = await getUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });
  const { id, n } = await params;
  const req = await db.changeRequest.findUnique({ where: { id } });
  if (!req || (roleOf(user.role) === "DATA_ENTRY" && req.requestedById !== user.id)) return new NextResponse("Not found", { status: 404 });
  const f = parsePayload(req.payload).files.find((x) => x.file === n);
  if (!f) return new NextResponse("Not found", { status: 404 });
  try {
    const buf = await readFile(stagedFilePath(id, f.file));
    const inline = INLINE.includes(f.type);
    return new NextResponse(new Uint8Array(buf), { headers: { "Content-Type": inline ? f.type : "application/octet-stream", "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${encodeURIComponent(f.name)}"`, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" } });
  } catch { return new NextResponse("Not found", { status: 404 }); }
}
