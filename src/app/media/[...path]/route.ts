import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

const TYPES: Record<string, string> = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".avif": "image/avif", ".svg": "image/svg+xml", ".pdf": "application/pdf", ".glb": "model/gltf-binary" };

// Serves ONLY <UPLOAD_DIR>/public. The private folder (CVs) is never reachable here.
export async function GET(_: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await params;
  const root = path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "public");
  const file = path.resolve(root, ...parts);
  const ext = path.extname(file).toLowerCase();
  if (!file.startsWith(root + path.sep) || !TYPES[ext]) return new NextResponse("Not found", { status: 404 });
  try {
    const buf = await readFile(file);
    return new NextResponse(new Uint8Array(buf), { headers: { "Content-Type": TYPES[ext], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  } catch { return new NextResponse("Not found", { status: 404 }); }
}
