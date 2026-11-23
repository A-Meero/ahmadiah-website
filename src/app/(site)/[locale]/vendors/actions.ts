"use server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { VENDOR_KINDS } from "@/lib/vendors";

export type FormState = { ok: boolean; message: string };
const MAX = 10 * 1024 * 1024;
const text = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
/** "example.com" is accepted and becomes "https://example.com"; null = not a usable link */
const link = (v: string): string | null => {
  if (!v) return "";
  const u = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try { return new URL(u).hostname.includes(".") ? u.slice(0, 300) : null; } catch { return null; }
};

export async function vendorAction(_: FormState, fd: FormData): Promise<FormState> {
  const ar = fd.get("locale") === "ar";
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`vendor:${ip}`, 4, 3600_000)) return { ok: false, message: ar ? "محاولات كثيرة. حاول لاحقاً." : "Too many attempts. Try again later." };
  if (fd.get("website2")) return { ok: true, message: "" }; // honeypot
  const company = text(fd.get("company"), 160), contactName = text(fd.get("contactName"), 120), email = text(fd.get("email"), 200), kind = text(fd.get("kind"), 30);
  const need = (en: string, a: string) => ({ ok: false, message: ar ? a : en });
  if (company.length < 2) return need("Please enter your company name.", "يرجى إدخال اسم الشركة.");
  if (contactName.length < 2) return need("Please enter the contact person’s name.", "يرجى إدخال اسم الشخص المسؤول.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return need("Please enter a valid email address.", "يرجى إدخال بريد إلكتروني صحيح.");
  if (!VENDOR_KINDS.some((k) => k[0] === kind)) return need("Please choose what you offer.", "يرجى اختيار ما تقدمونه.");
  const website = link(text(fd.get("website"), 300)), portfolioUrl = link(text(fd.get("portfolioUrl"), 300));
  if (website === null) return need("The website address does not look right.", "عنوان الموقع غير صحيح.");
  if (portfolioUrl === null) return need("The portfolio link does not look right.", "رابط ملف الأعمال غير صحيح.");
  const d = { company, contactName, email, kind, website, portfolioUrl, phone: text(fd.get("phone"), 40), country: text(fd.get("country"), 80), offering: text(fd.get("offering"), 2000), message: text(fd.get("message"), 2000) };

  let portfolioFile: string | null = null;
  const f = fd.get("portfolio");
  if (f instanceof File && f.size > 0) {
    if (f.size > MAX) return { ok: false, message: ar ? "حجم الملف يتجاوز ١٠ ميجابايت." : "The file exceeds 10 MB." };
    const buf = Buffer.from(await f.arrayBuffer());
    if (buf.subarray(0, 4).toString("latin1") !== "%PDF") return { ok: false, message: ar ? "يُقبل ملف PDF فقط." : "Only PDF files are accepted." };
    const dir = path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "private", "vendors");
    await mkdir(dir, { recursive: true });
    portfolioFile = `${randomBytes(16).toString("hex")}.pdf`;
    await writeFile(path.join(dir, portfolioFile), buf);
  }
  if (!portfolioFile && !d.portfolioUrl) return { ok: false, message: ar ? "يرجى إرفاق ملف الأعمال أو رابط إليه." : "Please attach your portfolio or add a link to it." };
  await db.vendorSubmission.create({ data: { company: d.company, contactName: d.contactName, email: d.email, phone: d.phone, website: d.website, country: d.country, kind: d.kind, offering: d.offering, message: d.message, portfolioFile, portfolioUrl: d.portfolioUrl } });
  return { ok: true, message: ar ? "تم استلام طلبكم. شكراً لاهتمامكم." : "Your submission has been received. Thank you." };
}
