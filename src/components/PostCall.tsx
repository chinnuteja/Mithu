"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import type { Idea, IdeaId } from "@/lib/types";
import { playCelebrate, playTap } from "@/lib/sounds";
import { Confetti } from "./Confetti";
import { Parrot } from "./Parrot";
import { ArrowRightIcon, CheckIcon } from "./icons";

const FACES = [
  { emoji: "😄", label: "Bahut achha!" },
  { emoji: "🙂", label: "Theek-thaak" },
  { emoji: "🤔", label: "Pata nahi" },
] as const;

interface PostCallProps {
  ideas: readonly Idea[];
  earned: readonly IdeaId[];
  /** Called when the child picks a face, so judges can see it. */
  onRated?: (emoji: string) => void;
}

/** After the call: the child rates their own teaching first, then sees which feathers they earned. */
export function PostCall({ ideas, earned, onRated }: PostCallProps) {
  const [rating, setRating] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const allEarned = ideas.every((i) => earned.includes(i.id));

  useEffect(() => {
    if (!rating) return;
    const t = setTimeout(() => setShowResult(true), 850);
    return () => clearTimeout(t);
  }, [rating]);

  useEffect(() => {
    if (showResult && allEarned) playCelebrate();
  }, [showResult, allEarned]);

  const choose = (emoji: string) => {
    if (rating) return;
    playTap();
    setRating(emoji);
    onRated?.(emoji);
  };

  return (
    <div className="relative h-full bg-gradient-to-b from-[#E6F6EA] via-cream to-[#FFF3DA]">
      <AnimatePresence mode="wait" initial={false}>
        {!showResult ? (
          <motion.div
            key="rating"
            className="flex h-full flex-col items-center px-[6cqw] pb-[7cqh] pt-[10cqh]"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.35 }}
          >
            <Parrot mood={rating ? "happy" : "listening"} className="w-[48cqw]" />
            <div className="relative mt-[1cqh] w-full rounded-[5cqw] bg-white px-[5cqw] py-[3cqh] text-center shadow-soft">
              <span className="absolute -top-[2cqw] left-1/2 size-[5cqw] -translate-x-1/2 rotate-45 bg-white" aria-hidden />
              <p className="relative text-[5.6cqw] font-black leading-snug">Tumne mujhe kitna achha sikhaya?</p>
              <p className="mt-[0.6cqh] text-[3.6cqw] font-semibold text-ink-soft">How well did you teach me?</p>
            </div>
            <div className="mt-auto flex w-full justify-between gap-[2cqw]">
              {FACES.map((f) => {
                const picked = rating === f.emoji;
                return (
                  <motion.button
                    key={f.emoji}
                    type="button"
                    onClick={() => choose(f.emoji)}
                    whileHover={rating ? undefined : { y: -4 }}
                    whileTap={{ scale: 0.9 }}
                    animate={rating ? { scale: picked ? 1.15 : 0.9, opacity: picked ? 1 : 0.35 } : { scale: 1, opacity: 1 }}
                    className={`flex flex-1 flex-col items-center gap-[1cqh] rounded-[5cqw] border-2 bg-white py-[2.2cqh] shadow-soft transition-colors ${
                      picked ? "border-leaf" : "border-transparent"
                    }`}
                    aria-label={`${f.label} ${f.emoji}`}
                    aria-pressed={picked}
                  >
                    <span className="text-[12cqw] leading-none">{f.emoji}</span>
                    <span className="text-[3.3cqw] font-bold text-ink-soft">{f.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="result"
            className="flex h-full flex-col px-[6cqw] pb-[5cqh] pt-[9cqh]"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div className="flex items-center gap-[3cqw]">
              <Parrot mood={allEarned ? "happy" : "idle"} className="w-[20cqw] shrink-0" />
              <div className="min-w-0">
                <p className="text-[6.4cqw] font-black leading-tight">Aaj ke pankh</p>
                <p className="text-[3.4cqw] font-semibold text-ink-soft">Today&apos;s feathers · You said {rating}</p>
              </div>
            </div>

            <ul className="mt-[2.4cqh] flex flex-col gap-[1.4cqh]">
              {ideas.map((idea, i) => {
                const done = earned.includes(idea.id);
                return (
                  <motion.li
                    key={idea.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.12 }}
                    className="flex items-center gap-[3cqw] rounded-[4cqw] bg-white px-[3cqw] py-[1.5cqh] shadow-soft"
                  >
                    <span
                      className={`flex size-[10cqw] shrink-0 items-center justify-center rounded-full text-[5.4cqw] ${done ? "" : "grayscale opacity-60"}`}
                      style={{ background: done ? `${idea.color}26` : "#EEF1EF" }}
                    >
                      {idea.icon}
                    </span>
                    <span className="min-w-0 flex-1 text-[3.9cqw] font-extrabold leading-tight">{idea.label.en}</span>
                    {done ? (
                      <span className="flex shrink-0 items-center gap-[0.8cqw] rounded-full bg-leaf-soft px-[2.4cqw] py-[0.6cqh] text-[3.1cqw] font-extrabold text-leaf-deep">
                        Samjha diya <CheckIcon className="size-[3.4cqw]" strokeWidth={3} />
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-[#EEF1EF] px-[2.4cqw] py-[0.6cqh] text-[3.1cqw] font-extrabold text-ink-soft">
                        Abhi nahi
                      </span>
                    )}
                  </motion.li>
                );
              })}
            </ul>

            <div className="mt-auto flex flex-col gap-[1.4cqh]">
              <Link
                href="/parent"
                className="flex min-h-11 items-center justify-center gap-[2cqw] rounded-[4cqw] bg-leaf py-[1.8cqh] text-[4cqw] font-extrabold text-white shadow-lg shadow-leaf/25 transition hover:bg-leaf-deep"
              >
                See Papa&apos;s voice note <ArrowRightIcon className="size-[4.4cqw]" />
              </Link>
              <Link
                href="/teacher"
                className="flex min-h-11 items-center justify-center gap-[2cqw] rounded-[4cqw] border-2 border-leaf/25 bg-white py-[1.6cqh] text-[4cqw] font-extrabold text-leaf-deep transition hover:border-leaf/60"
              >
                See the teacher&apos;s morning <ArrowRightIcon className="size-[4.4cqw]" />
              </Link>
            </div>
            {allEarned && <Confetti />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
