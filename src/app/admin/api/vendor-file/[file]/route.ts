import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getUser } from "@/lib/auth";

// Authenticated download of vendor portfolios (stored privately). The filename is validated, so there is no path traversal.
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const user = await getUser();
  if (!user || user.role === "DATA_ENTRY") return new NextResponse("Unauthorized", { status: 401 });
  const { file } = await params;
  if (!/^[a-f0-9]{32}\.pdf$/.test(file)) return new NextResponse("Not found", { status: 404 });
  try {
    const buf = await readFile(path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "private", "vendors", file));
    return new NextResponse(new Uint8Array(buf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="portfolio-${file}"`, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" } });
  } catch { return new NextResponse("Not found", { status: 404 }); }
}
