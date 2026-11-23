import "server-only";
import { roleOf } from "./roles";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

const COOKIE = "ahm_session";
const MAX_AGE_DAYS = 7;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const verifyPassword = (p: string, h: string) => bcrypt.compare(p, h);

export function passwordProblem(p: string): string | null {
  if (p.length < 10) return "Password must be at least 10 characters.";
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/\d/.test(p))
    return "Use upper case, lower case and a number.";
  return null;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + MAX_AGE_DAYS * 864e5);
  await db.session.create({ data: { tokenHash: sha(token), userId, expiresAt } });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  await db.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha(token) } });
  jar.delete(COOKIE);
}

export async function getUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const s = await db.session.findUnique({
    where: { tokenHash: sha(token) },
    include: { user: true },
  });
  if (!s || s.expiresAt < new Date() || !s.user.active) return null;
  return s.user;
}

/** Use at the top of every admin page AND every server action. */
export async function requireUser() {
  const u = await getUser();
  if (!u) redirect("/admin/login");
  return u;
}

export async function requireAdmin() {
  const u = await requireUser();
  if (roleOf(u.role) !== "ADMIN") redirect("/admin?denied=1");
  return u;
}

/** Administrators and management. Data-entry users are sent back to the dashboard. */
export async function requireManager() {
  const u = await requireUser();
  if (roleOf(u.role) === "DATA_ENTRY") redirect("/admin?denied=1");
  return u;
}
