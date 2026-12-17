import "server-only";
import { db } from "./db";

/**
 * Optional exact order for a gallery after a save, sent by the Word import as "galleryOrder":
 * a comma list of "id:<existing picture id>" and "new:<n>" (the n-th picture uploaded in this save).
 * Pictures not in the list keep their place after the listed ones.
 */
export async function applyGalleryOrder(model: "projectImage" | "subsidiaryImage", fk: "projectId" | "subsidiaryId", ownerId: string, order: string, newIds: string[]) {
  if (!order.trim()) return;
  const table = (db as any)[model];
  const ids = order.split(",").map((t) => t.trim()).map((t) => (t.startsWith("id:") ? t.slice(3) : t.startsWith("new:") ? newIds[Number(t.slice(4))] : undefined)).filter((x): x is string => !!x);
  let sort = 0;
  for (const id of ids) await table.updateMany({ where: { id, [fk]: ownerId }, data: { sort: sort++ } });
  const rest = await table.findMany({ where: { [fk]: ownerId, id: { notIn: ids } }, orderBy: { sort: "asc" }, select: { id: true } });
  for (const r of rest) await table.update({ where: { id: r.id }, data: { sort: sort++ } });
}
