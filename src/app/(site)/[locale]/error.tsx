"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { tr } from "@/lib/i18n";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const locale = (usePathname() || "").startsWith("/ar") ? "ar" : "en";
  const d = tr(locale);
  return (
    <section className="container-x grid min-h-[70vh] place-items-center pt-28 pb-16 text-center">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}>
        <h1 className="font-display text-3xl sm:text-5xl">{d.common.errorTitle}</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">{d.common.errorText}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn">{d.common.retry}</button>
          <Link href={`/${locale}`} className="btn btn-ghost">{d.common.home}</Link>
        </div>
      </motion.div>
    </section>
  );
}
