"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ParrotPortrait } from "./Parrot";

export function Toast({ message }: { message: string | null }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4" role="status" aria-live="polite">
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            className="flex items-center gap-2 border border-mango/50 bg-ink px-4 py-2 text-lg font-bold text-cream shadow-lift"
          >
            <ParrotPortrait className="h-7 w-9" />
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
