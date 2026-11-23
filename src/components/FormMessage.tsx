"use client";
import { AnimatePresence, motion } from "framer-motion";

/** Status line for forms: slides in with an animated tick (success) or alert mark (error), and slides away when cleared. */
export default function FormMessage({ ok, message }: { ok: boolean; message: string }) {
  return (
    <div role="status" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        {message && (
          <motion.p key={message}
            initial={{ opacity: 0, y: 10, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, y: -8, height: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
            className={`flex items-start gap-2 overflow-hidden text-sm ${ok ? "text-green-700 dark:text-green-400" : "text-brand"}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="mt-px shrink-0">
              {ok ? (<><circle cx="12" cy="12" r="10" opacity=".35" /><motion.path d="M7 12.5l3.3 3.3L17 9" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.15, duration: 0.5 }} /></>)
                  : (<><circle cx="12" cy="12" r="10" opacity=".35" /><motion.path d="M12 7v6M12 16.5v.1" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.1, duration: 0.4 }} /></>)}
            </svg>
            <span>{message}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
