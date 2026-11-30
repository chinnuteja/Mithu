"use client";

import { memo, useLayoutEffect, useRef } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "framer-motion";
import { formatClock, type Frame, type Timeline } from "@/lib/timeline";
import { FolkIcon } from "./FolkArt";
import { ParrotPortrait } from "./Parrot";
import { RestartIcon } from "./icons";

export function CallEndedCard({ time, hungUp, selfRating, onReplay }: {
  time: number;
  hungUp: boolean;
  selfRating: string | null;
  onReplay: () => void;
}) {
  return (
    <section className="paper-panel ended-card" aria-label="Call ended">
      <p className="eyebrow text-coral-deep">{hungUp ? "Call ended early" : "Call complete"} · {formatClock(time)}</p>
      <p className="mt-3 font-display text-[1.75rem] leading-tight">
        {selfRating ? "The child sees which ideas they explained." : "How well did you teach Mithu?"}
      </p>
      <p className="mt-3 text-[1.05rem] font-semibold leading-snug text-ink-soft">
        {selfRating
          ? "Tap a button on the phone to see what Papa hears tonight or what the teacher sees tomorrow morning."
          : "Tap a face on the phone. The child reflects on their teaching before seeing their feathers."}
      </p>
      <button type="button" onClick={onReplay} className="mt-4 inline-flex min-h-11 items-center gap-2 border border-ink/25 px-3 font-bold hover:border-coral-deep">
        <RestartIcon className="size-4" /> Watch the call again
      </button>
    </section>
  );
}

const CaptionLine = memo(function CaptionLine({ text, translation, rote, spoken, noisy }: {
  text: string;
  translation: string;
  rote: string;
  spoken: number;
  noisy: boolean;
}) {
  const slotRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const roteWords = rote ? rote.split(/\s+/) : [];
  const words = [...roteWords, ...text.slice(rote.length).trim().split(/\s+/)];

  useLayoutEffect(() => {
    const slot = slotRef.current;
    const page = pageRef.current;
    if (!slot || !page) return;

    function fit() {
      if (!slot || !page || slot.clientHeight === 0) return;
      for (let size = 24; size >= 15; size--) {
        page.style.setProperty("--caption-size", `${size}px`);
        if (page.offsetHeight <= slot.clientHeight) break;
      }
    }

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(slot);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, []);

  return (
    <motion.div
      ref={slotRef}
      className="caption-slide"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.16 }}
      aria-hidden={!present}
      tabIndex={present ? 0 : -1}
    >
      <div ref={pageRef}>
        {rote && (
          <div className="caption-rote">
            <div className="rote-stamp"><span lang="hi">रट्टा!</span> <small>(rote!)</small></div>
          </div>
        )}
        <p className={`caption-primary ${noisy ? "italic" : ""}`}>
          {words.map((word, i) => (
            <span key={i} data-spoken={i < spoken} data-rote={i < roteWords.length}>{word}{" "}</span>
          ))}
        </p>
        {translation !== text && <p className="caption-translation">{translation}</p>}
      </div>
    </motion.div>
  );
});

export function Captions({ timeline, frame, enabled, onToggle }: {
  timeline: Timeline;
  frame: Frame;
  enabled: boolean;
  onToggle: () => void;
}) {
  const { turn } = frame;
  const isMithu = turn.speaker === "mithu";
  const prev = timeline.turns[frame.index - 1];
  const rote = turn.effect === "mimic" && prev && turn.hinglish.startsWith(prev.hinglish) ? prev.hinglish : "";
  const spoken = frame.speaking ? Math.floor(frame.turnProgress * turn.hinglish.split(/\s+/).length) + 1 : Infinity;

  return (
    <section className="paper-panel caption-card" aria-label="Captions">
      <div className="caption-top">
        <div className="flex items-center gap-2.5">
          <span className="speaker-label" data-speaker={turn.speaker}>
            {isMithu ? <ParrotPortrait className="h-5 w-6" /> : <FolkIcon kind="child" className="size-5" />}
            {isMithu ? "Mithu" : "Child"}
          </span>
          {frame.speaking && <span className="eyebrow hidden items-center gap-1.5 text-ink-soft sm:flex"><span className="size-1.5 rotate-45 bg-coral" aria-hidden="true" />Speaking</span>}
        </div>
        <button type="button" onClick={onToggle} aria-pressed={enabled} className="caption-toggle" title={enabled ? "Hide captions" : "Show captions"}>CC</button>
      </div>
      <div className="sr-only" role="status">{enabled ? `${isMithu ? "Mithu" : "Child"}. ${turn.hinglish}` : "Captions are off."}</div>

      <div className="caption-content">
        <AnimatePresence initial={false} mode="sync">
          {enabled
            ? <CaptionLine key={turn.id} text={turn.hinglish} translation={turn.english} rote={rote} spoken={spoken} noisy={turn.effect === "noisy"} />
            : <p key="off" className="pt-8 text-center font-semibold text-ink-soft">Captions are off. Press CC to show them.</p>}
        </AnimatePresence>
      </div>
    </section>
  );
}
