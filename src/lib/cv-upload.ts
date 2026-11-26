import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

export const CV_MAX = 5 * 1024 * 1024;

/** Saves an uploaded CV (PDF only, max 5 MB) to private storage. Returns the stored name, null when no file, or an error. */
export async function saveCv(file: FormDataEntryValue | null, ar: boolean): Promise<{ name: string | null } | { error: string }> {
  if (!(file instanceof File) || file.size === 0) return { name: null };
  if (file.size > CV_MAX) return { error: ar ? "حجم الملف يتجاوز ٥ ميجابايت." : "The file exceeds 5 MB." };
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.subarray(0, 4).toString("latin1") !== "%PDF") return { error: ar ? "يُقبل ملف PDF فقط." : "Only PDF files are accepted." };
  const dir = path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "private", "cv");
  await mkdir(dir, { recursive: true });
  const name = `${randomBytes(16).toString("hex")}.pdf`;
  await writeFile(path.join(dir, name), buf);
  return { name };
}
