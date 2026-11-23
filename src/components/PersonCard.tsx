import Image from "next/image";
import { t2, type Locale } from "@/lib/i18n";

type P = { nameEn: string; nameAr: string; titleEn: string; titleAr: string; bioEn: string; bioAr: string; photoPath: string | null };
type Tone = "color" | "mono" | "sepia";

export const initialsOf = (name: string) => name.replace(/^(dr|eng|mr|mrs)\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => Array.from(w)[0]).join("").toUpperCase();

const TONE: Record<Tone, string> = {
  color: "grayscale-[.25] group-hover:grayscale-0",
  mono: "grayscale group-hover:grayscale-[.4]",
  sepia: "sepia-[.55] group-hover:sepia-0",
};

/** Portrait card: photo (or monogram), name, job title and an expandable biography when there is one. */
export default function PersonCard({ p, locale, size = "md", tone = "color", featured = false }: { p: P; locale: Locale; size?: "lg" | "md"; tone?: Tone; featured?: boolean }) {
  const name = t2(p, "name", locale), bio = t2(p, "bio", locale), title = t2(p, "title", locale);
  return (
    <div className={`group person-tile relative h-full overflow-hidden border hairline bg-raised ${featured ? "border-t-2 border-t-brand" : ""}`}>
      <div className={`img-zoom relative overflow-hidden bg-surface ${size === "lg" ? "aspect-[4/5]" : "aspect-[1/1]"}`}>
        {p.photoPath
          ? <Image src={p.photoPath} alt={name} fill sizes={size === "lg" ? "(min-width:1024px) 25vw, 50vw" : "(min-width:1024px) 20vw, 50vw"} quality={80} className={`object-cover object-top transition-[filter] duration-700 ${TONE[tone]}`} />
          : <div aria-hidden className="grid h-full place-items-center bg-gradient-to-br from-[#2a2d31] to-[#15171a] font-display text-5xl text-white/30">{initialsOf(name)}</div>}
        <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-brand transition-transform duration-500 group-hover:scale-x-100 rtl:origin-right" />
      </div>
      <div className="p-5">
        <p className="font-display text-xl leading-snug">{name}</p>
        {title && <p className="mt-1 text-sm font-semibold text-brand">{title}</p>}
        {bio && (
          <details className="mt-3 text-sm text-muted">
            <summary className="cursor-pointer select-none text-xs font-semibold uppercase tracking-widest text-ink hover:text-brand">{locale === "ar" ? "نبذة" : "Biography"}</summary>
            <p className="mt-2 whitespace-pre-line leading-relaxed">{bio}</p>
          </details>
        )}
      </div>
    </div>
  );
}
