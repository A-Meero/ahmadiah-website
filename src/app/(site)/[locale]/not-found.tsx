"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { tr } from "@/lib/i18n";

export default function NotFound() {
  const locale = (usePathname() || "").startsWith("/ar") ? "ar" : "en";
  const d = tr(locale);
  const ease = [0.2, 0.7, 0.2, 1] as const;
  return (
    <section className="container-x grid min-h-[80vh] place-items-center pt-28 pb-16 text-center">
      <div>
        <p dir="ltr" className="font-display flex justify-center text-[clamp(6rem,24vw,14rem)] leading-none text-brand" aria-hidden>
          {"404".split("").map((c, i) => (
            <motion.span key={i} initial={{ y: "60%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 + i * 0.12, duration: 0.8, ease }} whileHover={{ y: -12, transition: { duration: 0.25 } }} className="inline-block">{c}</motion.span>
          ))}
        </p>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7, ease }} className="font-display mt-2 text-3xl sm:text-4xl">{d.common.notFoundTitle}</motion.h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.62, duration: 0.7, ease }} className="mx-auto mt-4 max-w-md text-muted">{d.common.notFoundText}</motion.p>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 0.7, ease }} className="mt-8"><Link href={`/${locale}`} className="btn">{d.common.home}</Link></motion.div>
      </div>
    </section>
  );
}
