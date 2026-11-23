"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export type FormState = { ok: boolean; message: string };
const schema = z.object({
  subject: z.string().trim().min(2).max(80), firstName: z.string().trim().min(1).max(80), lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(200), phone: z.string().trim().max(40).optional(),
  interest: z.string().trim().max(60).optional(), message: z.string().trim().min(3).max(2000),
});

export async function contactAction(_: FormState, fd: FormData): Promise<FormState> {
  const ar = fd.get("locale") === "ar";
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`contact:${ip}`, 5, 3600_000)) return { ok: false, message: ar ? "محاولات كثيرة. حاول لاحقاً." : "Too many attempts. Try again later." };
  if (fd.get("website")) return { ok: true, message: "" }; // honeypot
  const p = schema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { ok: false, message: ar ? "يرجى مراجعة النموذج والمحاولة مرة أخرى." : "Please check the form and try again." };
  await db.contactSubmission.create({ data: { ...p.data, phone: p.data.phone ?? "", interest: p.data.interest ?? "", locale: ar ? "ar" : "en" } });
  // Email notification is NOT configured in this build: submissions are stored and shown in /admin.
  return { ok: true, message: ar ? "شكراً لك، تم استلام رسالتك." : "Thank you. Your message has been received." };
}
