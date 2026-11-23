"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireManager, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { dropStaged, rebuildFormData } from "@/lib/requests";
import { HANDLERS } from "@/lib/request-handlers";
import { str } from "@/components/admin/ui";

const back = (q: string) => redirect(`/admin/requests?${q}`);

/** Replays the stored form through the normal action, as the approver. Success or failure comes back as a redirect. */
export async function approveRequest(fd: FormData) {
  const me = await requireManager();
  const req = await db.changeRequest.findUnique({ where: { id: str(fd, "id") }, include: { requestedBy: true } });
  if (!req || req.status !== "PENDING") back("error=" + encodeURIComponent("That request is no longer pending."));
  const run = HANDLERS[req!.handler];
  if (!run) back("error=" + encodeURIComponent("This kind of request can no longer be approved automatically."));

  let failure = "";
  try { await run!(await rebuildFormData(req!)); }
  catch (e) {
    const digest = (e as { digest?: unknown })?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) {
      const m = /[?&]error=([^&;]*)/.exec(digest.split(";")[2] ?? "");
      if (m) failure = decodeURIComponent(m[1]);       // the action refused it (e.g. a required field is missing)
    } else failure = (e as Error).message || "Unexpected error";
  }
  if (failure) back("error=" + encodeURIComponent(`Could not apply the request: ${failure}`));

  await db.changeRequest.update({ where: { id: req!.id }, data: { status: "APPROVED", reviewedById: me.id, reviewedAt: new Date(), reviewNote: str(fd, "note") } });
  await dropStaged(req!.id);
  await audit(me.id, "approved", "request", req!.id, `${req!.entity}: ${req!.title} (requested by ${req!.requestedBy.name})`);
  revalidatePath("/", "layout");
  back("saved=1&msg=" + encodeURIComponent("Approved and applied."));
}

export async function rejectRequest(fd: FormData) {
  const me = await requireManager();
  const req = await db.changeRequest.findUnique({ where: { id: str(fd, "id") }, include: { requestedBy: true } });
  if (!req || req.status !== "PENDING") back("error=" + encodeURIComponent("That request is no longer pending."));
  await db.changeRequest.update({ where: { id: req!.id }, data: { status: "REJECTED", reviewedById: me.id, reviewedAt: new Date(), reviewNote: str(fd, "note") } });
  await dropStaged(req!.id);
  await audit(me.id, "rejected", "request", req!.id, `${req!.entity}: ${req!.title} (requested by ${req!.requestedBy.name})`);
  back("saved=1&msg=" + encodeURIComponent("Rejected. Nothing was changed."));
}

/** The person who made a pending request can take it back. */
export async function withdrawRequest(fd: FormData) {
  const me = await requireUser();
  const req = await db.changeRequest.findUnique({ where: { id: str(fd, "id") } });
  if (req && req.status === "PENDING" && req.requestedById === me.id) {
    await db.changeRequest.update({ where: { id: req.id }, data: { status: "WITHDRAWN", reviewedAt: new Date() } });
    await dropStaged(req.id);
    await audit(me.id, "withdrew", "request", req.id, `${req.entity}: ${req.title}`);
  }
  revalidatePath("/admin/requests");
  back("saved=1&msg=" + encodeURIComponent("Request withdrawn."));
}
