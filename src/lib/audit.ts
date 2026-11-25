import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { db } from "./db";
export async function audit(userId: string | null, action: string, entity: string, entityId = "", summary = "") {
  await db.auditLog.create({ data: { userId, action, entity, entityId, summary: summary.slice(0, 300) } });
  // every admin change goes through here: drop the cached data and cached public pages so the change shows immediately
  try { revalidateTag("home"); revalidatePath("/", "layout"); } catch { /* not inside a request that can revalidate */ }
}
