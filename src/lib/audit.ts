import "server-only";
import { revalidateTag } from "next/cache";
import { db } from "./db";
export async function audit(userId: string | null, action: string, entity: string, entityId = "", summary = "") {
  await db.auditLog.create({ data: { userId, action, entity, entityId, summary: summary.slice(0, 300) } });
  // every admin change goes through here: drop the cached home page data so the change shows immediately
  try { revalidateTag("home"); } catch { /* not inside a request that can revalidate */ }
}
