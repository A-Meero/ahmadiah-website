/**
 * Re-links project images in the database to the files that actually exist on disk.
 *
 *   npm run fix:uploads            -> dry run, only prints what it would change
 *   npm run fix:uploads -- --apply -> writes the changes
 *
 * Expects the files in <UPLOAD_DIR>/public/projects/<projectId>/*.webp
 * Rules: records whose file exists are kept; records whose file is missing are pointed at an
 * unused file in the same project folder (same order); leftovers records are removed;
 * coverPath is repaired. Duplicate files (identical content) are treated as one.
 */
import { PrismaClient } from "@prisma/client";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const apply = process.argv.includes("--apply");
const root = path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "public");
const prisma = new PrismaClient();
const on = (rel: string) => existsSync(path.join(root, rel));

async function main() {
  console.log(`Looking in ${root}${apply ? "" : "  (dry run – add -- --apply to write)"}\n`);
  if (!existsSync(root)) { console.log("That folder does not exist. Put your uploads folder in the project root (or fix UPLOAD_DIR in .env)."); return; }
  const projects = await prisma.project.findMany({ include: { images: { orderBy: { sort: "asc" } } } });
  let relinked = 0, removed = 0, covers = 0; const noFiles: string[] = [];
  for (const p of projects) {
    const dir = path.join(root, "projects", p.id);
    const unique: string[] = []; const seen = new Set<string>();
    if (existsSync(dir)) for (const f of readdirSync(dir).sort()) {
      const h = createHash("sha1").update(readFileSync(path.join(dir, f))).digest("hex");
      if (!seen.has(h)) { seen.add(h); unique.push(`projects/${p.id}/${f}`); }
    }
    const used = new Set(p.images.filter((i) => on(i.path)).map((i) => i.path));
    const spare = unique.filter((u) => !used.has(u));
    const finalPaths: string[] = [];
    for (const img of p.images) {
      if (on(img.path)) { finalPaths.push(img.path); continue; }
      const next = spare.shift();
      if (next) { relinked++; finalPaths.push(next); if (apply) await prisma.projectImage.update({ where: { id: img.id }, data: { path: next } }); console.log(`relink  ${p.slug}: ${img.path} -> ${next}`); }
      else { removed++; if (apply) await prisma.projectImage.delete({ where: { id: img.id } }); console.log(`remove  ${p.slug}: ${img.path} (no file left)`); }
    }
    if (!p.images.length && unique.length) console.log(`note    ${p.slug}: has ${unique.length} file(s) but no image records (not added)`);
    if (!unique.length && p.images.length) noFiles.push(p.slug);
    if (p.coverPath && !on(p.coverPath)) {
      const c = finalPaths.find((x) => on(x)) ?? null;
      covers++; console.log(`cover   ${p.slug}: ${p.coverPath} -> ${c ?? "(none)"}`);
      if (apply) await prisma.project.update({ where: { id: p.id }, data: { coverPath: c } });
    }
  }
  console.log(`\n${relinked} relinked, ${removed} removed, ${covers} covers repaired.`);
  if (noFiles.length) console.log(`No files at all on disk for: ${noFiles.join(", ")} – re-upload these in the admin.`);
  if (!apply) console.log("Nothing was changed. Run again with: npm run fix:uploads -- --apply");
}
main().finally(() => prisma.$disconnect());
