"use server";
import { gate } from "@/lib/requests";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/slug";
import { fromKwInput } from "@/lib/dates";
import { hasOptions, splitLines } from "@/lib/vacancy";
import { str } from "@/components/admin/ui";

const TYPES = ["TEXT", "TEXTAREA", "NUMBER", "YES_NO", "SELECT", "MULTI"];
type QIn = { id?: string; labelEn?: string; labelAr?: string; type?: string; optionsEn?: string; optionsAr?: string; required?: boolean };

export async function saveVacancy(fd: FormData) {
  const user = await requireUser();
  await gate(user, "vacancy.save", fd);
  const id = str(fd, "id"); const intent = str(fd, "intent") || "save";
  const back = (q: string) => redirect(`/admin/vacancies/${id || "new"}?${q}`);
  const titleEn = str(fd, "titleEn");
  if (!titleEn) back("error=" + encodeURIComponent("English title is required"));

  // the questions the admin designed (sent as one JSON field)
  let raw: QIn[] = [];
  try { const j = JSON.parse(str(fd, "questions") || "[]"); if (Array.isArray(j)) raw = j.slice(0, 30); } catch { /* ignore */ }
  const questions = raw.map((q) => ({
    id: typeof q.id === "string" && q.id ? q.id : undefined,
    labelEn: String(q.labelEn ?? "").trim().slice(0, 300), labelAr: String(q.labelAr ?? "").trim().slice(0, 300),
    type: TYPES.includes(String(q.type)) ? String(q.type) : "TEXT",
    optionsEn: String(q.optionsEn ?? "").slice(0, 3000), optionsAr: String(q.optionsAr ?? "").slice(0, 3000), required: !!q.required,
  })).filter((q) => q.labelEn);
  for (const q of questions) if (hasOptions(q.type) && splitLines(q.optionsEn).length < 2) back("error=" + encodeURIComponent(`“${q.labelEn}” needs at least two choices (one per line).`));

  const opensAt = fromKwInput(str(fd, "opensAt")), closesAt = fromKwInput(str(fd, "closesAt"));
  if (opensAt && closesAt && closesAt <= opensAt) back("error=" + encodeURIComponent("The closing time must be after the opening time."));

  const existing = id ? await db.vacancy.findUnique({ where: { id } }) : null;
  let status = existing?.status === "CLOSED" ? "PUBLISHED" : existing?.status ?? "DRAFT";
  let applicationsClosed = fd.get("applicationsClosed") === "on";
  let msg = "";
  if (intent === "publish") { status = "PUBLISHED"; msg = "The vacancy is now live on the Careers page."; }
  else if (intent === "unpublish") status = "DRAFT";
  else if (intent === "archive") status = "ARCHIVED";
  else if (intent === "closeApps") { applicationsClosed = true; msg = "Applications are closed. The vacancy stays visible, marked as closed."; }
  else if (intent === "reopenApps") { applicationsClosed = false; msg = "Applications are open again."; }
  let closes = closesAt;
  if (intent === "reopenApps" && closes && closes <= new Date()) { closes = null; msg += " The old closing time had passed, so it was cleared: set a new one if you want."; }

  const data = {
    titleEn, titleAr: str(fd, "titleAr"), department: str(fd, "department"), locationEn: str(fd, "locationEn"), locationAr: str(fd, "locationAr"),
    employment: str(fd, "employment") || "FULL_TIME", descEn: str(fd, "descEn"), descAr: str(fd, "descAr"),
    requirementsEn: str(fd, "requirementsEn"), requirementsAr: str(fd, "requirementsAr"), howToApplyEn: str(fd, "howToApplyEn"), howToApplyAr: str(fd, "howToApplyAr"),
    opensAt, closesAt: closes, applicationsClosed, status,
  };
  let slug = slugify(titleEn), n = 2;
  while (await db.vacancy.findFirst({ where: { slug, NOT: id ? { id } : undefined } })) slug = `${slugify(titleEn)}-${n++}`;
  const v = existing ? await db.vacancy.update({ where: { id }, data: { ...data, slug: existing.slug } }) : await db.vacancy.create({ data: { ...data, slug } });

  // sync the questions: keep (update) the ones still in the list, remove the others, add the new ones.
  // Answers already received keep their own copy of the question text, so removing a question never loses them.
  const mine = new Set((await db.vacancyQuestion.findMany({ where: { vacancyId: v.id }, select: { id: true } })).map((x) => x.id));
  const keep = questions.filter((q) => q.id && mine.has(q.id)).map((q) => q.id!);
  await db.vacancyQuestion.deleteMany({ where: { vacancyId: v.id, id: { notIn: keep } } });
  for (const [i, q] of questions.entries()) {
    const { id: qid, ...fields } = q;
    if (qid && mine.has(qid)) await db.vacancyQuestion.update({ where: { id: qid }, data: { ...fields, sort: i } });
    else await db.vacancyQuestion.create({ data: { ...fields, sort: i, vacancyId: v.id } });
  }

  await audit(user.id, existing ? (intent === "save" ? "updated" : intent) : "created", "vacancy", v.id, titleEn);
  revalidatePath("/", "layout");
  redirect(`/admin/vacancies/${v.id}?saved=1${msg ? `&msg=${encodeURIComponent(msg)}` : ""}`);
}

/** One-click actions from the vacancies list. */
export async function quickVacancy(fd: FormData) {
  const user = await requireUser();
  await gate(user, "vacancy.quick", fd);
  const id = str(fd, "id"), intent = str(fd, "intent");
  const v = await db.vacancy.findUnique({ where: { id } });
  if (!v) redirect("/admin/vacancies");
  const data: Record<string, unknown> = {};
  if (intent === "publish") data.status = "PUBLISHED";
  else if (intent === "unpublish") data.status = "DRAFT";
  else if (intent === "closeApps") data.applicationsClosed = true;
  else if (intent === "reopenApps") { data.applicationsClosed = false; if (v.closesAt && v.closesAt <= new Date()) data.closesAt = null; }
  else redirect("/admin/vacancies");
  await db.vacancy.update({ where: { id }, data });
  await audit(user.id, intent, "vacancy", id, v.titleEn);
  revalidatePath("/", "layout");
  redirect("/admin/vacancies?saved=1");
}
