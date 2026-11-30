import { AnimatePresence, motion } from "framer-motion";
import { formatClock, type CallSummary, type JudgeNoteEntry } from "@/lib/timeline";
import { FolkIcon, type FolkKind } from "./FolkArt";

const NOTE_ART: Record<string, FolkKind> = {
  "📖": "book", "🦜": "rote", "🪶": "feather", "📺": "tv", "💡": "question", "☕": "chai",
};

export function JudgeNotes({ notes, summary, now, selfRating }: {
  notes: readonly JudgeNoteEntry[];
  summary: CallSummary | null;
  now: number;
  selfRating: string | null;
}) {
  return (
    <section className="judge-notes" aria-label="Judge notes">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-[1.8rem] leading-none">Judge notes</h2>
        <span className="eyebrow text-ink-soft">What to notice</span>
      </div>
      <ol className="mt-3 flex min-h-0 flex-col gap-1.5 overflow-y-auto pr-1">
        <li className="judge-entry judge-intro">
          <span className="judge-icon"><FolkIcon kind="watch" className="size-5" /></span>
          <p>Watch: the child must teach Mithu, not the other way round.</p>
        </li>
        <AnimatePresence initial={false}>
          {notes.map((note) => (
            <motion.li
              key={note.turnId}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="judge-entry"
              data-fresh={!summary && now - note.at < 3500}
            >
              <span className="judge-icon"><FolkIcon kind={NOTE_ART[note.icon] ?? "book"} className="size-5" /></span>
              <p>{note.text}</p>
              <time className="shrink-0 text-xs tabular-nums">{formatClock(note.at)}</time>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      {summary && (
        <div className="judge-summary">
          <p className="eyebrow text-[#FFD89A]">Call summary</p>
          <p className="mt-1 text-[1.02rem] font-bold leading-tight">
            {summary.explained}/{summary.totalIdeas} ideas explained in own words · {summary.roteCaught} rote answer{summary.roteCaught === 1 ? "" : "s"} caught · {summary.noisyHandled} noisy moment{summary.noisyHandled === 1 ? "" : "s"} handled fairly
          </p>
          {selfRating && <p className="mt-1 text-sm text-[#FFE9C5]">Child&apos;s self-rating: {selfRating}</p>}
        </div>
      )}
    </section>
  );
}
