"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import ProjectCard from "./ShowcaseCard";
import Reveal from "./ShowcaseReveal";
import type { Locale } from "@/lib/i18n";

type Proj = { id: string; slug: string; titleEn: string; titleAr: string; locationEn: string; locationAr: string; coverPath: string | null; groupSlug: string | null; category: { nameEn: string; nameAr: string } | null };
type Tab = { slug: string; nameEn: string; nameAr: string };

export default function ProjectsShowcase({ locale, projects, tabs, labels }: { locale: Locale; projects: Proj[]; tabs: Tab[]; labels: { all: string; viewAll: string; none: string } }) {
  const [cat, setCat] = useState("all");
  const used = useMemo(() => tabs.filter((c) => projects.some((p) => p.groupSlug === c.slug)), [tabs, projects]);
  const shown = projects.filter((p) => cat === "all" || p.groupSlug === cat).slice(0, 8);
  if (projects.length === 0) return <p className="mt-12 text-muted">{labels.none}</p>;
  const tab = (active: boolean) => `h-10 px-4 text-sm font-medium border transition-colors duration-300 ${active ? "bg-brand border-brand text-white" : "hairline hover:border-brand hover:text-brand"}`;
  return (
    <>
      <div role="tablist" className="mt-8 flex flex-wrap gap-2">
        <button role="tab" aria-selected={cat === "all"} onClick={() => setCat("all")} className={tab(cat === "all")}>{labels.all}</button>
        {used.map((c) => (
          <button key={c.slug} role="tab" aria-selected={cat === c.slug} onClick={() => setCat(c.slug)} className={tab(cat === c.slug)}>{locale === "ar" ? c.nameAr || c.nameEn : c.nameEn}</button>
        ))}
      </div>
      <div key={cat} className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {shown.map((p, i) => <Reveal key={p.id} delay={Math.min(i % 4, 3) * 0.08}><ProjectCard p={p} locale={locale} /></Reveal>)}
      </div>
      <div className="mt-12 flex justify-center">
        <Link href={`/${locale}/projects`} className="btn-v2 btn-v2-ghost group">{labels.viewAll} <span className="arrow">→</span></Link>
      </div>
    </>
  );
}
