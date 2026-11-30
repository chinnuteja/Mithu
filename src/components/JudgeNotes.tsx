"use client";

import { AnimatePresence, motion } from "framer-motion";
import { formatClock, type CallSummary, type JudgeNoteEntry } from "@/lib/timeline";

interface JudgeNotesProps {
  notes: readonly JudgeNoteEntry[];
  /** Present once the call has ended. */
  summary: CallSummary | null;
  now: number;
  selfRating: string | null;
}

const FRESH_MS = 3500;

export function JudgeNotes({ notes, summary, now, selfRating }: JudgeNotesProps) {
  return (
    <section className="flex min-h-0 flex-col" aria-label="Judge notes">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-black">Judge notes</h2>
        <span className="text-xs font-bold uppercase tracking-wider text-ink-soft">What to notice</span>
      </div>

      <ol className="mt-3 flex min-h-0 flex-col gap-1.5 overflow-y-auto">
        <AnimatePresence initial={false}>
          {notes.length === 0 && (
            <motion.li
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, height: 0 }}
              className="rounded-2xl border-2 border-dashed border-ink/10 px-4 py-3 text-sm font-semibold text-ink/45"
            >
              Notes pop up here at the key moments of the call.
            </motion.li>
          )}
          {notes.map((n) => {
            const fresh = !summary && now - n.at < FRESH_MS;
            return (
              <motion.li
                key={n.turnId}
                layout
                initial={{ opacity: 0, x: -16, scale: 0.97 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 26 }}
                className={`flex items-start gap-3 rounded-2xl px-3 py-2 transition-colors duration-700 ${
                  fresh ? "bg-mango-soft ring-2 ring-mango/60" : "bg-white/80 ring-1 ring-ink/5"
                }`}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-base shadow-sm" aria-hidden>
                  {n.icon}
                </span>
                <span className="flex-1 pt-0.5 text-[0.92rem] font-bold leading-snug">{n.text}</span>
                <span className="pt-1 text-xs font-bold tabular-nums text-ink/40">{formatClock(n.at)}</span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>

      <AnimatePresence>
        {summary && (
          <motion.div
            key="summary"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-3 shrink-0 rounded-2xl bg-leaf px-4 py-3 text-white shadow-lift"
          >
            <p className="text-xs font-extrabold uppercase tracking-wider text-white/75">Call summary</p>
            <p className="mt-1 text-[1.05rem] font-extrabold leading-snug">
              {summary.explained}/{summary.totalIdeas} ideas explained in own words
              <span className="text-white/60"> · </span>
              {summary.roteCaught} rote answer{summary.roteCaught === 1 ? "" : "s"} caught
              <span className="text-white/60"> · </span>
              {summary.noisyHandled} noisy moment{summary.noisyHandled === 1 ? "" : "s"} handled fairly
            </p>
            <p className="mt-2 text-sm font-semibold text-white/80">
              {selfRating ? `Child's self-rating: ${selfRating} · ` : ""}No scores, no ranking. Just feathers.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
