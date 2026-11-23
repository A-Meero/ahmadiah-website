import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  const [projects, news, jobs, subs, clients] = await Promise.all([
    db.project.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    db.newsArticle.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    db.vacancy.findMany({ where: { status: { in: ["PUBLISHED", "CLOSED"] } }, select: { slug: true, updatedAt: true } }),
    db.subsidiary.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    db.client.findMany({ where: { status: "PUBLISHED", showOnSite: true }, select: { slug: true, updatedAt: true } }),
  ]);
  const both = (p: string, d?: Date) => (["en", "ar"] as const).map((l) => ({
    url: `${base}/${l}${p}`, lastModified: d,
    alternates: { languages: { en: `${base}/en${p}`, ar: `${base}/ar${p}` } },
  }));
  return [
    ...["", "/about", "/projects", "/subsidiaries", "/clients", "/news", "/careers", "/leadership", "/vendors", "/contact"].flatMap((p) => both(p)),
    ...projects.flatMap((p) => both(`/projects/${p.slug}`, p.updatedAt)),
    ...news.flatMap((n) => both(`/news/${n.slug}`, n.updatedAt)),
    ...jobs.flatMap((j) => both(`/careers/${j.slug}`, j.updatedAt)),
    ...subs.flatMap((s) => both(`/subsidiaries/${s.slug}`, s.updatedAt)),
    ...clients.flatMap((c) => both(`/clients/${c.slug}`, c.updatedAt)),
  ];
}
