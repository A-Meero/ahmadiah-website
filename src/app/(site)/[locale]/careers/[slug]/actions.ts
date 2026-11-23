"use server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { appState, splitLines } from "@/lib/vacancy";

export type FormState = { ok: boolean; message: string };
const schema = z.object({
  name: z.string().trim().min(2).max(120), email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional(), message: z.string().trim().max(2000).optional(),
});
const MAX = 5 * 1024 * 1024;

export async function applyAction(_: FormState, fd: FormData): Promise<FormState> {
  const ar = fd.get("locale") === "ar";
  const bad = { ok: false, message: ar ? "يرجى مراجعة البيانات والمحاولة مرة أخرى." : "Please check the form and try again." };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`apply:${ip}`, 5, 3600_000)) return { ok: false, message: ar ? "محاولات كثيرة. حاول لاحقاً." : "Too many attempts. Try again later." };
  if (fd.get("website")) return { ok: true, message: "" }; // honeypot
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return bad;
  const vacancyId = String(fd.get("vacancyId") ?? "");
  const v = await db.vacancy.findFirst({ where: { id: vacancyId, status: { in: ["PUBLISHED", "CLOSED"] } }, include: { questions: { orderBy: { sort: "asc" } } } });
  if (!v) return bad;
  // the window is enforced here too, not only by hiding the form
  if (appState(v) !== "open") return { ok: false, message: ar ? "أُغلق باب التقديم لهذه الوظيفة." : "Applications for this position are closed." };

  // answers to the vacancy's extra questions
  const answers: { questionId: string; label: string; type: string; value: string; num: number | null }[] = [];
  for (const q of v.questions) {
    const key = `q_${q.id}`;
    const vals = fd.getAll(key).map((x) => String(x).trim()).filter(Boolean);
    const raw = vals.join(" | ");
    if (!raw) { if (q.required) return bad; continue; }
    let value = raw, num: number | null = null;
    const opts = splitLines(q.optionsEn);
    if (q.type === "NUMBER") { num = Number(raw); if (!Number.isFinite(num)) return bad; }
    else if (q.type === "YES_NO") { if (raw !== "YES" && raw !== "NO") return bad; }
    else if (q.type === "SELECT") { if (vals.length !== 1 || !opts.includes(raw)) return bad; }
    else if (q.type === "MULTI") { if (!vals.every((x) => opts.includes(x))) return bad; value = [...new Set(vals)].join(" | "); }
    else value = raw.slice(0, 2000);
    answers.push({ questionId: q.id, label: q.labelEn, type: q.type, value, num });
  }

  let cvFile: string | null = null;
  const cv = fd.get("cv");
  if (cv instanceof File && cv.size > 0) {
    if (cv.size > MAX) return { ok: false, message: ar ? "حجم الملف يتجاوز ٥ ميجابايت." : "The file exceeds 5 MB." };
    const buf = Buffer.from(await cv.arrayBuffer());
    if (buf.subarray(0, 4).toString("latin1") !== "%PDF") return { ok: false, message: ar ? "يُقبل ملف PDF فقط." : "Only PDF files are accepted." };
    const dir = path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "private", "cv");
    await mkdir(dir, { recursive: true });
    cvFile = `${randomBytes(16).toString("hex")}.pdf`;
    await writeFile(path.join(dir, cvFile), buf);
  }
  await db.application.create({ data: { vacancyId, name: parsed.data.name, email: parsed.data.email, phone: parsed.data.phone ?? "", message: parsed.data.message ?? "", cvFile, answers: { create: answers } } });
  return { ok: true, message: ar ? "تم استلام طلبك. شكراً لاهتمامك." : "Your application has been received. Thank you." };
}
