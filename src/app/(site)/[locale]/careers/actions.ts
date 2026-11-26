"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { saveCv } from "@/lib/cv-upload";
import { CV_AREAS, CV_EXPERIENCE, CV_AREA_LABEL, CV_EXPERIENCE_LABEL } from "./cv-options";

export type CvFormState = { ok: boolean; message: string };

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional(),
  area: z.enum(CV_AREAS.map((a) => a.en) as [string, ...string[]]),
  experience: z.enum(CV_EXPERIENCE.map((a) => a.en) as [string, ...string[]]),
  message: z.string().trim().max(1000).optional(),
});

/** "Upload your CV" on the Careers page: open at all times, not tied to a vacancy. Lands in Admin > Applications > General CVs. */
export async function uploadCvAction(_: CvFormState, fd: FormData): Promise<CvFormState> {
  const ar = fd.get("locale") === "ar";
  const bad = { ok: false, message: ar ? "يرجى مراجعة البيانات والمحاولة مرة أخرى." : "Please check the form and try again." };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`cv:${ip}`, 5, 3600_000)) return { ok: false, message: ar ? "محاولات كثيرة. حاول لاحقاً." : "Too many attempts. Try again later." };
  if (fd.get("website")) return { ok: true, message: "" }; // honeypot: pretend it worked
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return bad;
  const cv = fd.get("cv");
  if (!(cv instanceof File) || cv.size === 0) return { ok: false, message: ar ? "يرجى إرفاق سيرتك الذاتية (PDF)." : "Please attach your CV (PDF)." };
  const saved = await saveCv(cv, ar);
  if ("error" in saved) return { ok: false, message: saved.error };
  const { name, email, phone, area, experience, message } = parsed.data;
  await db.application.create({
    data: {
      general: true, name, email, phone: phone ?? "", message: message ?? "", cvFile: saved.name,
      answers: { create: [{ label: CV_AREA_LABEL, type: "SELECT", value: area }, { label: CV_EXPERIENCE_LABEL, type: "SELECT", value: experience }] },
    },
  });
  return { ok: true, message: ar ? "تم استلام سيرتك الذاتية. سنتواصل معك عند توفر فرصة مناسبة." : "Thank you, we have received your CV. We will contact you when a suitable opportunity comes up." };
}
