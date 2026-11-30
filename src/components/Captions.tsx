"use client";

import { AnimatePresence, motion } from "framer-motion";
import { formatClock, type Frame, type Timeline } from "@/lib/timeline";
import { RestartIcon } from "./icons";

/** Replaces the captions once the call is over. */
export function CallEndedCard({
  time,
  hungUp,
  selfRating,
  onReplay,
}: {
  time: number;
  hungUp: boolean;
  selfRating: string | null;
  onReplay: () => void;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl bg-white/85 p-5 shadow-soft ring-1 ring-ink/5"
      aria-label="Call ended"
    >
      <p className="text-xs font-extrabold uppercase tracking-wider text-ink-soft">
        {hungUp ? "Call ended early" : "Call complete"} · {formatClock(time)}
      </p>
      <p className="mt-2 text-[1.35rem] font-extrabold leading-snug">
        {selfRating
          ? "The child sees which ideas they explained. Not a score."
          : "Now the child rates their own teaching, then sees their feathers."}
      </p>
      <p className="mt-2 text-[0.95rem] font-semibold leading-snug text-ink-soft">
        {selfRating
          ? "Next: what Papa hears tonight, and what the teacher sees tomorrow morning. Tap a button on the phone."
          : "Tap a face on the phone. Self-reflection comes before any result: no scores, no ranking."}
      </p>
      <button
        type="button"
        onClick={onReplay}
        className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-ink/6 px-4 text-sm font-extrabold transition hover:bg-ink/10"
      >
        <RestartIcon className="size-4" /> Watch the call again
      </button>
    </motion.section>
  );
}

interface CaptionsProps {
  timeline: Timeline;
  frame: Frame;
  enabled: boolean;
  onToggle: () => void;
}

/** Live captions for judges: Hinglish line (karaoke-style) with English translation underneath. */
export function Captions({ timeline, frame, enabled, onToggle }: CaptionsProps) {
  const { turn } = frame;
  const isMithu = turn.speaker === "mithu";
  const prev = timeline.turns[frame.index - 1];
  // In the mimic turn, mark the part Mithu is parroting word-for-word.
  const parroted = turn.effect === "mimic" && prev && turn.hinglish.startsWith(prev.hinglish) ? prev.hinglish : "";
  const words = turn.hinglish.slice(parroted.length).trim().split(/\s+/);
  const parrotWords = parroted ? parroted.split(/\s+/) : [];
  const allWords = [...parrotWords, ...words];
  const spoken = frame.speaking ? Math.floor(frame.turnProgress * allWords.length) + 1 : allWords.length;
  const unclear = turn.effect === "noisy";

  return (
    <section className="rounded-3xl bg-white/85 p-5 shadow-soft ring-1 ring-ink/5 backdrop-blur" aria-label="Captions">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold ${
              isMithu ? "bg-leaf-soft text-leaf-deep" : "bg-mango-soft text-[#9a5b00]"
            }`}
          >
            <span aria-hidden>{isMithu ? "🦜" : "🧒"}</span>
            {isMithu ? "Mithu" : "Child"}
          </span>
          {frame.speaking && (
            <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-ink-soft">
              <span className="size-1.5 animate-pulse rounded-full bg-berry" aria-hidden />
              Speaking
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={enabled}
          className={`rounded-lg border-2 px-2 py-0.5 text-xs font-black tracking-wider transition ${
            enabled ? "border-ink bg-ink text-white" : "border-ink/25 text-ink/50 hover:border-ink/50"
          }`}
          title={enabled ? "Hide captions" : "Show captions"}
        >
          CC
        </button>
      </div>

      <div className="relative mt-3 min-h-[9.5rem]" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {enabled ? (
            <motion.div
              key={turn.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {parroted && (
                <span className="mb-1.5 inline-flex items-center gap-1 rounded-md bg-berry/10 px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-berry">
                  🔁 Parroting the textbook
                </span>
              )}
              <p className={`text-[1.45rem] font-extrabold leading-snug ${unclear ? "italic text-ink/45" : ""}`}>
                {allWords.map((w, i) => (
                  <span
                    key={i}
                    className={`transition-opacity duration-200 ${i < spoken ? "opacity-100" : "opacity-25"} ${
                      i < parrotWords.length ? "font-mono text-[1.2rem] tracking-tight text-berry/90" : ""
                    }`}
                  >
                    {w}{" "}
                  </span>
                ))}
              </p>
              {turn.english !== turn.hinglish && (
                <p className="mt-2 text-[0.95rem] font-semibold leading-snug text-ink-soft">{turn.english}</p>
              )}
            </motion.div>
          ) : (
            <motion.p
              key="off"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pt-6 text-center text-sm font-semibold text-ink/40"
            >
              Captions are off. Press CC to show them.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
