import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { db } from "./db";
import { audit } from "./audit";
import { roleOf } from "./roles";
import { ENTITIES } from "./admin-entities";

type U = { id: string; role: string };
type Staged = { k: string; name: string; type: string; file: string };
const root = () => path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "private", "requests");
const MAX_FILE = 30 * 1024 * 1024;

const SIMPLE: Record<string, string> = {
  "project.save": "Project", "project.duplicate": "Project", "project.bulk": "Projects",
  "client.save": "Client", "client.bulk": "Clients",
  "vacancy.save": "Vacancy", "vacancy.quick": "Vacancy", "home.save": "Home page",
};
const get = (fd: FormData, k: string) => { const v = fd.get(k); return typeof v === "string" ? v.trim() : ""; };

/** A short human description of what is being requested. */
export function describe(handler: string, fd: FormData) {
  const ent = handler.startsWith("entity.") ? ENTITIES[get(fd, "entity")] : null;
  const entity = ent ? ent.singular.charAt(0).toUpperCase() + ent.singular.slice(1) : SIMPLE[handler] ?? "Content";
  const targetId = get(fd, "id");
  const intent = get(fd, "intent");
  const kind = handler.endsWith(".delete") ? "DELETE" : handler.endsWith(".bulk") ? "BULK" : targetId ? "UPDATE" : "CREATE";
  let title = ["titleEn", "nameEn", "company", "title", "name"].map((k) => get(fd, k)).find(Boolean) ?? "";
  if (kind === "BULK") title = `${fd.getAll("ids").length} selected: ${intent || "update"}`;
  else if (handler === "home.save") title = `Hero: ${get(fd, "mode") === "cover" ? "cover page" : "3D model"}`;
  else if (!title && kind === "DELETE") title = "Delete";
  if (intent && kind !== "BULK" && intent !== "save") title = `${title}${title ? " " : ""}(${intent})`;
  return { entity, kind, targetId, title: title.slice(0, 200) };
}

/**
 * Called at the top of every content action. Management and administrators pass straight through.
 * A data-entry user's submission is stored as a request (nothing changes yet) and they are sent to their requests page.
 */
export async function gate(user: U, handler: string, fd: FormData) {
  if (roleOf(user.role) !== "DATA_ENTRY") return;
  const d = describe(handler, fd);
  const req = await db.changeRequest.create({ data: { handler, entity: d.entity, kind: d.kind, targetId: d.targetId, title: d.title, requestedById: user.id } });
  const fields: [string, string][] = [], files: Staged[] = [];
  let n = 0;
  for (const [k, v] of fd.entries()) {
    if (typeof v === "string") { if (!k.startsWith("$ACTION")) fields.push([k, v]); continue; }
    if (v.size === 0) continue;
    if (v.size > MAX_FILE) { await db.changeRequest.delete({ where: { id: req.id } }); redirect(`/admin/requests?error=${encodeURIComponent("A file is larger than 30 MB.")}`); }
    const file = String(n++);
    await mkdir(path.join(root(), req.id), { recursive: true });
    await writeFile(path.join(root(), req.id, file), Buffer.from(await v.arrayBuffer()));
    files.push({ k, name: v.name, type: v.type, file });
  }
  await db.changeRequest.update({ where: { id: req.id }, data: { payload: JSON.stringify({ fields, files }) } });
  await audit(user.id, "requested", "request", req.id, `${d.entity}: ${d.title}`);
  redirect("/admin/requests?queued=1");
}

export type Payload = { fields: [string, string][]; files: Staged[] };
export const parsePayload = (s: string): Payload => { try { const p = JSON.parse(s); return { fields: p.fields ?? [], files: p.files ?? [] }; } catch { return { fields: [], files: [] }; } };

export async function rebuildFormData(req: { id: string; payload: string }) {
  const p = parsePayload(req.payload);
  const fd = new FormData();
  for (const [k, v] of p.fields) fd.append(k, v);
  for (const f of p.files) fd.append(f.k, new File([await readFile(path.join(root(), req.id, f.file))], f.name, { type: f.type }));
  return fd;
}
export const stagedFilePath = (id: string, file: string) => path.join(root(), id, file);
export const dropStaged = (id: string) => rm(path.join(root(), id), { recursive: true, force: true }).catch(() => {});
