import "server-only";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

const MAX_BYTES = 15 * 1024 * 1024;

/** Validates the upload is a real image (sharp decodes it), resizes, converts to WebP. Returns a public URL path. */
export async function saveImage(file: File, subdir: string, maxWidth = 1920): Promise<string> {
  if (file.size === 0) throw new Error("Empty file");
  if (file.size > MAX_BYTES) throw new Error("Image is larger than 15 MB");
  const input = Buffer.from(await file.arrayBuffer());
  let out: Buffer;
  const run = (failOn: "error" | "none") =>
    sharp(input, { failOn, density: 300, limitInputPixels: 500e6 }).rotate().resize({ width: maxWidth, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  try {
    try { out = await run("error"); }
    catch { out = await run("none"); } // slightly damaged JPEGs (some phones / editors) still decode
  } catch (e) {
    console.error("[saveImage] could not process", file.name, file.type, file.size, e);
    throw new Error(`Could not process "${file.name}" (${file.type || "unknown type"}): ${(e as Error).message}. Use a JPG, PNG or WebP image.`);
  }
  const name = `${randomBytes(8).toString("hex")}.webp`;
  const dir = path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "public", subdir);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), out);
  return `/media/${subdir}/${name}`;
}

const MAX_MODEL = 18 * 1024 * 1024;

/** Stores a binary glTF (.glb) 3D model. Checks the extension and the "glTF" magic bytes. Returns a public URL path. */
export async function saveModel(file: File, subdir: string): Promise<string> {
  if (file.size === 0) throw new Error("Empty file");
  if (!/\.glb$/i.test(file.name)) throw new Error("3D model must be a .glb file");
  if (file.size > MAX_MODEL) throw new Error("3D model is larger than 18 MB. Compress it (e.g. with gltf-transform) and try again.");
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length < 12 || buf.toString("ascii", 0, 4) !== "glTF") throw new Error("File is not a valid .glb model");
  const name = `${randomBytes(8).toString("hex")}.glb`;
  const dir = path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "public", subdir);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  return `/media/${subdir}/${name}`;
}
