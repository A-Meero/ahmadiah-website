/**
 * One-time data tidy-up after `npm run db:push` for the round-2 changes. Safe to run more than once.
 *   - vacancies: the old "deadline" becomes the closing time of the application window; old status CLOSED becomes
 *     "published, applications closed"
 *   - projects: a text period such as "24 months" / "2 years" becomes the construction period in months
 */
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

async function main() {
  const vacancies = await db.vacancy.findMany();
  let v = 0;
  for (const x of vacancies) {
    const data: Record<string, unknown> = {};
    if (x.deadline && !x.closesAt) { const d = new Date(x.deadline); d.setUTCHours(20, 59, 0, 0); data.closesAt = d; } // end of that day, Kuwait time
    if (x.status === "CLOSED") { data.status = "PUBLISHED"; data.applicationsClosed = true; }
    if (Object.keys(data).length) { await db.vacancy.update({ where: { id: x.id }, data }); v++; }
  }

  const projects = await db.project.findMany({ where: { durationMonths: null, NOT: { period: "" } }, select: { id: true, period: true } });
  let p = 0;
  for (const x of projects) {
    const t = x.period.toLowerCase();
    const num = (re: RegExp) => { const m = t.match(re); return m ? Number(m[1]) : null; };
    const months = num(/(\d+(?:\.\d+)?)\s*(?:months?|mos?\b)/) ?? (num(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?)/) !== null ? Math.round(num(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?)/)! * 12) : null);
    if (months && months > 0 && months < 600) { await db.project.update({ where: { id: x.id }, data: { durationMonths: Math.round(months) } }); p++; }
  }
  console.log(`Vacancies updated: ${v}. Projects given a construction period in months: ${p} of ${projects.length} with an old text period.`);
}
main().finally(() => db.$disconnect());
