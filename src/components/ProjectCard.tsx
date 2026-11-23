import Link from "next/link";
import { LogoImgs } from "@/components/Logo";
import { t2, type Locale } from "@/lib/i18n";

type P = {
  slug: string; titleEn: string; titleAr: string; locationEn: string; locationAr: string; coverPath: string | null;
  summaryEn?: string; summaryAr?: string; descEn?: string; descAr?: string;
  category?: { nameEn: string; nameAr: string } | null;
};

/** Short blurb for the hover overlay: the summary, else the start of the description. */
function blurb(p: P, locale: Locale) {
  const text = (t2(p as any, "summary", locale) || t2(p as any, "desc", locale) || "").replace(/\s+/g, " ").trim();
  return text.length > 150 ? text.slice(0, 147).trimEnd() + "…" : text;
}

export default function ProjectCard({ p, locale }: { p: P; locale: Locale }) {
  const text = blurb(p, locale);
  return (
    <Link href={`/${locale}/projects/${p.slug}`} className="group block">
      <div className="card-media relative aspect-[4/3] overflow-hidden bg-surface border hairline">
        {p.coverPath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.coverPath} alt="" loading="lazy" className="h-full w-full object-cover group-hover:scale-[1.06] group-hover:opacity-60 group-focus-visible:opacity-60" />
        ) : (
          <div className="grid h-full place-items-center bg-gradient-to-br from-surface to-line/40">
            <span className="block h-14 w-14 opacity-25"><LogoImgs /></span>
          </div>
        )}
        {text && (
          <div className="pointer-events-none absolute inset-x-0 top-0 -translate-y-3 bg-black/60 p-4 text-sm leading-relaxed text-white opacity-0 backdrop-blur-[3px] transition-[opacity,transform] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
            <span aria-hidden className="mb-2 block h-0.5 w-8 bg-brand" />
            <p className="line-clamp-3 opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-hover:delay-300 group-focus-visible:opacity-100 group-focus-visible:delay-300">{text}</p>
          </div>
        )}
        <span aria-hidden className="absolute inset-x-0 bottom-0 z-10 h-[3px] bg-brand opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
        <span aria-hidden className="absolute bottom-3 end-3 z-10 grid h-9 w-9 translate-y-2 place-items-center bg-brand text-white opacity-0 transition-[opacity,transform] duration-700 ease-out group-hover:translate-y-0 group-hover:opacity-100 rtl:-scale-x-100">→</span>
      </div>
      <div className="mt-4">
        {p.category && <p className="eyebrow transition-[letter-spacing] duration-500 group-hover:tracking-[.3em]">{t2(p.category, "name", locale)}</p>}
        <h3 className="font-display mt-1 text-xl transition-[color,transform] duration-300 group-hover:translate-x-1 group-hover:text-brand rtl:group-hover:-translate-x-1">{t2(p, "title", locale)}</h3>
        {(p.locationEn || p.locationAr) && <p className="mt-1 text-sm text-muted">{t2(p, "location", locale)}</p>}
      </div>
    </Link>
  );
}
