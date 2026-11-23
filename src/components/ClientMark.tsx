/** Client icon: the uploaded icon/logo when there is one, otherwise a monogram. */
export default function ClientMark({ name, src, size = 48, className = "" }: { name: string; src?: string | null; size?: number; className?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => Array.from(w)[0]).join("").toUpperCase();
  const style = { width: size, height: size } as const;
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" style={style} className={`shrink-0 object-contain ${className}`} />;
  }
  return (
    <span aria-hidden style={{ ...style, fontSize: size * 0.36 }} className={`inline-grid shrink-0 place-items-center rounded-full border border-line bg-surface font-display text-brand ${className}`}>{initials}</span>
  );
}
