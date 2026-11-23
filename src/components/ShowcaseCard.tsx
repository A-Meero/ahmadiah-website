import Link from "next/link";
import Image from "next/image";
import { t2, type Locale } from "@/lib/i18n";

type P = { slug: string; titleEn: string; titleAr: string; locationEn: string; locationAr: string; coverPath: string | null; category?: { nameEn: string; nameAr: string } | null };

/** Uniform image-led card: fixed 4:5 ratio, text overlaid, zoom + lift on hover. */
export default function ProjectCard({ p, locale }: { p: P; locale: Locale }) {
  return (
    <Link href={`/${locale}/projects/${p.slug}`} className="group card-lift relative block aspect-[4/5] overflow-hidden bg-surface">
      <div className="img-zoom absolute inset-0">
        {p.coverPath
          ? <Image src={p.coverPath} alt="" fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" quality={72} className="object-cover" />
          : <div className="grid h-full place-items-center bg-gradient-to-br from-[#2a2d31] to-[#15171a] text-[10px] uppercase tracking-[.3em] text-white/40">Image pending</div>}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent transition-opacity duration-500 group-hover:from-black/95" />
      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
        {p.category && <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-white/70">{t2(p.category, "name", locale)}</p>}
        <h3 className="font-display mt-1 line-clamp-2 text-xl leading-snug">{t2(p, "title", locale)}</h3>
        <div className="mt-2 flex h-5 items-center justify-between text-sm text-white/70">
          <span className="line-clamp-1">{t2(p, "location", locale)}</span>
          <span className="arrow text-brand">→</span>
        </div>
        <span className="mt-3 block h-0.5 w-8 bg-brand transition-all duration-500 group-hover:w-full" />
      </div>
    </Link>
  );
}
