import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

/** Only the columns the home page needs (the full rows carry long descriptions that were being shipped to the browser). */
export const homeProjectSelect = {
  id: true, slug: true, titleEn: true, titleAr: true, locationEn: true, locationAr: true, coverPath: true, featured: true,
  category: { select: { slug: true, nameEn: true, nameAr: true, division: { select: { slug: true } } } },
} as const;

/**
 * The slow-changing home page data, kept in the server cache for 60 s.
 * Any admin save calls revalidateTag("home") (see lib/audit.ts), so edits still show up straight away.
 */
export const getHomeData = unstable_cache(async () => {
  const [projects, milestones, subs, clients, cats, divisions, leaders, projectCount, subCount, clientCount] = await Promise.all([
    db.project.findMany({ where: { status: "PUBLISHED" }, select: homeProjectSelect, orderBy: [{ featured: "desc" }, { sort: "asc" }, { titleEn: "asc" }], take: 60 }),
    db.milestone.findMany({ where: { status: "PUBLISHED" }, orderBy: { year: "asc" } }),
    db.subsidiary.findMany({ where: { status: "PUBLISHED" }, orderBy: { sort: "asc" }, take: 6, include: { images: { orderBy: { sort: "asc" }, take: 1 } } }),
    db.client.findMany({ where: { status: "PUBLISHED", showOnSite: true }, orderBy: { sort: "asc" }, take: 24 }),
    db.category.findMany({ orderBy: { sort: "asc" }, include: { _count: { select: { projects: { where: { status: "PUBLISHED" } } } } } }),
    db.division.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }], include: { categories: { orderBy: [{ sort: "asc" }, { nameEn: "asc" }], include: { _count: { select: { projects: { where: { status: "PUBLISHED" } } } } } } } }),
    db.person.findMany({ where: { status: "PUBLISHED", group: { in: ["CHAIRMAN", "BOARD", "EXECUTIVE"] } }, orderBy: [{ sort: "asc" }, { nameEn: "asc" }], take: 8 }),
    db.project.count({ where: { status: "PUBLISHED" } }),
    db.subsidiary.count({ where: { status: "PUBLISHED" } }),
    db.client.count({ where: { status: "PUBLISHED", showOnSite: true } }),
  ]);
  return { projects, milestones, subs, clients, cats, divisions, leaders, projectCount, subCount, clientCount };
}, ["home-data-v2"], { revalidate: 60, tags: ["home"] });
