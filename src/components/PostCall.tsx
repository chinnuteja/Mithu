"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import type { Idea, IdeaId } from "@/lib/types";
import { playCelebrate, playTap } from "@/lib/sounds";
import { IdeaMedallion } from "./Feather";
import { ParrotPortrait } from "./Parrot";
import { Rangoli } from "./Rangoli";
import { ArrowRightIcon, CheckIcon } from "./icons";

const FACES = [
  { mood: "happy", label: "Bahut achha!" },
  { mood: "idle", label: "Theek-thaak" },
  { mood: "confused", label: "Pata nahi" },
] as const;

export function PostCall({ ideas, earned, onRated }: {
  ideas: readonly Idea[];
  earned: readonly IdeaId[];
  onRated: (label: string) => void;
}) {
  const [rating, setRating] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const allEarned = ideas.every((idea) => earned.includes(idea.id));

  useEffect(() => {
    if (!rating) return;
    const timer = window.setTimeout(() => setShowResult(true), 850);
    return () => window.clearTimeout(timer);
  }, [rating]);

  useEffect(() => {
    if (showResult && allEarned) playCelebrate();
  }, [showResult, allEarned]);

  function choose(label: string) {
    if (rating) return;
    playTap();
    setRating(label);
    onRated(label);
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {!showResult ? (
        <motion.div key="rating" className="post-rating" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <div className="post-portrait">
            <ParrotPortrait mood={rating ? "happy" : "listening"} className="relative w-[66%]" />
          </div>
          <div className="rating-question">
            <p className="font-display text-[7.4cqw] leading-tight">Tumne mujhe kitna achha sikhaya?</p>
            <p className="mt-1 text-[4.6cqw] font-semibold text-ink-soft">How well did you teach me?</p>
          </div>
          <div className="mt-[3cqh] grid grid-cols-3 gap-[2cqw]">
            {FACES.map(({ mood, label }) => (
              <button key={label} type="button" className="rating-face" aria-pressed={rating === label} onClick={() => choose(label)}>
                <ParrotPortrait mood={mood} className="mx-auto w-[80%]" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </motion.div>
      ) : (
        <motion.div key="result" className="post-result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
          <div className="post-result-art">
            {allEarned && <Rangoli className="rangoli-bloom absolute left-1/2 top-1/2 w-[70%] -translate-1/2" />}
            <ParrotPortrait mood={allEarned ? "happy" : "idle"} className="relative w-[37%]" />
          </div>
          <div className="text-center text-[#FFF0CF]">
            <p className="font-display text-[8.5cqw] leading-none">Aaj ke pankh</p>
            <p className="mt-[.5cqh] text-[4.2cqw] font-semibold">Today&apos;s feathers</p>
          </div>
          <ul className="mt-[1.8cqh] grid gap-[.85cqh]">
            {ideas.map((idea) => {
              const filled = earned.includes(idea.id);
              return (
                <li key={idea.id} className="result-idea" data-earned={filled}>
                  <IdeaMedallion idea={idea.id} />
                  <span className="min-w-0 flex-1">{idea.label.en}</span>
                  <span className="result-status">{filled ? <>Samjha diya <CheckIcon className="size-[3.6cqw]" strokeWidth={3} /></> : "Abhi nahi"}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-auto flex flex-col gap-[1cqh] pt-[1.4cqh]">
            <Link href="/parent" className="result-link result-link-primary">
              See Papa&apos;s voice note <ArrowRightIcon className="size-[4.4cqw]" />
            </Link>
            <Link href="/teacher" className="result-link">
              See the teacher&apos;s morning <ArrowRightIcon className="size-[4.4cqw]" />
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
