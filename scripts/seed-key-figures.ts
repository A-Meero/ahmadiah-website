/** Adds the starting key figures (from the 2026 company profile) once. Safe to re-run: does nothing if any figure exists. */
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const rows: [string, string, string, boolean, boolean][] = [
  // value, label EN, label AR, home, about
  ["{years}", "Years of experience", "عاماً من الخبرة", true, true],
  ["10,000+", "Employees", "موظف", true, true],
  ["3,100+", "Pieces of equipment", "معدة وآلية", true, true],
  ["236+", "Completed projects", "مشروعاً منجزاً", true, true],
  ["11", "Ongoing projects in Kuwait", "مشروعاً قيد التنفيذ في الكويت", false, true],
  ["KD 368M", "Biggest single project in Kuwait", "أكبر مشروع منفرد في الكويت", false, true],
  ["SAR 4B", "Biggest single project in KSA", "أكبر مشروع منفرد في السعودية", false, true],
  ["3,000+", "Employees in Saudi Arabia", "موظف في المملكة العربية السعودية", false, true],
  ["155M+", "Man-hours worked", "ساعة عمل", false, true],
];
(async () => {
  if (await db.keyFigure.count()) return console.log("key figures already exist, nothing added");
  for (const [i, [valueEn, labelEn, labelAr, showOnHome, showOnAbout]] of rows.entries())
    await db.keyFigure.create({ data: { valueEn, labelEn, labelAr, showOnHome, showOnAbout, sort: i * 10, status: "PUBLISHED", verified: true } });
  console.log("added", rows.length, "key figures");
})().finally(() => db.$disconnect());
