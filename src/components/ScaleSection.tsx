"use client";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { reduceMotion } from "@/lib/motion";

/** Exit animation: as the section scrolls out it scales down and fades (transform + opacity only). */
export default function ScaleSection({ id, className = "", children }: { id?: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["end end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.92]);
  const opacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.2]);
  const off = reduceMotion();
  return (
    <motion.section ref={ref} id={id} style={off ? undefined : { scale, opacity, transformOrigin: "50% 100%" }} className={`relative ${className}`}>
      {children}
    </motion.section>
  );
}
