import type { ElementType, ReactNode } from "react";

type Variant = "up" | "down" | "start" | "end" | "zoom" | "mask";

/**
 * Server-component friendly scroll reveal. Renders a plain element carrying data attributes;
 * <RevealObserver/> (mounted once in the layout) adds `.is-in` when it scrolls into view.
 * Without JavaScript the content is simply visible.
 */
export default function Reveal({ as, variant = "up", delay = 0, className = "", id, children }: {
  as?: ElementType; variant?: Variant; delay?: number; className?: string; id?: string; children: ReactNode;
}) {
  const Tag = (as ?? "div") as ElementType;
  return <Tag id={id} suppressHydrationWarning data-reveal={variant} style={delay ? ({ "--d": `${delay}ms` } as React.CSSProperties) : undefined} className={className}>{children}</Tag>;
}
