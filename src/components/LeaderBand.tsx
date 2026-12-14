import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import Image from "next/image";
import { t2, type Locale } from "@/lib/i18n";
import { initialsOf } from "./PersonCard";
import "./leader-band.css";

type P = { nameEn: string; nameAr: string; titleEn: string; titleAr: string; bioEn: string; bioAr: string; photoPath: string | null };

/** A background-free version of the portrait, if one has been prepared in /public/people-cutouts (same file name as the photo). */
export function cutoutFor(photoPath: string | null): string | null {
  if (!photoPath) return null;
  const name = path.basename(photoPath);
  try { return fs.existsSync(path.join(process.cwd(), "public", "people-cutouts", name)) ? `/people-cutouts/${name}` : null; } catch { return null; }
}

/** Leader in a soft grey band: the portrait stands on the band and rises above it, name, role and a short bio beside it. */
export default function LeaderBand({ p, locale, href, full = false }: { p: P; locale: Locale; href?: string; full?: boolean }) {
  const name = t2(p, "name", locale), title = t2(p, "title", locale), bio = t2(p, "bio", locale);
  const cut = cutoutFor(p.photoPath);
  const ar = locale === "ar";
  return (
    <article className={`leader-band group ${full ? "is-full" : ""}`}>
      <div className="leader-band__panel" aria-hidden />
      <div className="leader-band__photo">
        {cut ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cut} alt={name} loading="lazy" className="leader-band__cutout" />
        ) : p.photoPath ? (
          <span className="leader-band__framed"><Image src={p.photoPath} alt={name} fill sizes="200px" className="object-cover object-top" /></span>
        ) : (
          <span className="leader-band__framed grid place-items-center font-display text-4xl text-white/40">{initialsOf(name)}</span>
        )}
      </div>
      <div className="leader-band__text">
        <p className="leader-band__name">{name}</p>
        {title && <p className="leader-band__role">{title}</p>}
        {bio && <p className={`leader-band__bio ${full ? "is-full" : ""}`}>{bio}</p>}
        {href && !full && <Link href={href} className="leader-band__more">{ar ? "اكتشف المزيد" : "Read biography"} <span aria-hidden className="rtl-flip">▸</span></Link>}
      </div>
    </article>
  );
}
