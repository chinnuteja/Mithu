"use client";

import { AnimatePresence, motion } from "framer-motion";
import { formatClock, type CallSummary, type Frame } from "@/lib/timeline";
import type { SceneState } from "@/lib/scene";
import { ROTE_QUESTION, ROTE_TRANSLATION, stripIsGone } from "@/lib/rote";
import { Tape } from "./Doodles";

/** Auto-fit: the chit has a fixed height, so long lines get a smaller hand. */
function captionSize(chars: number, compact: boolean): number {
  const base = compact ? 0.78 : 1;
  if (chars < 60) return 30 * base;
  if (chars < 100) return 26 * base;
  if (chars < 140) return 22 * base;
  return 18.5 * base;
}

interface Props {
  frame: Frame;
  scene: SceneState;
  enabled: boolean;
  onToggle: () => void;
  /** Once the call is over, the chit shows the summary instead. */
  ended: { summary: CallSummary; hungUp: boolean; rating: string | null; onReplay: () => void } | null;
  compact?: boolean;
}

export function CaptionChit({ frame, scene, enabled, onToggle, ended, compact = false }: Props) {
  const { turn } = frame;
  const isMithu = turn.speaker === "mithu";
  const unclear = turn.effect === "noisy";
  const recited = turn.sceneEffects?.some(({ type }) => type === "roteStrip");
  const mimic = turn.effect === "mimic";
  const asksWhy = mimic && stripIsGone(scene);
  const line = recited ? "Meena reads a line from her textbook." : mimic ? (asksWhy ? ROTE_QUESTION : "Mithu parrots the textbook line.") : turn.hinglish;
  const translation = asksWhy ? ROTE_TRANSLATION : recited || mimic ? line : turn.english;
  const words = line.split(/\s+/);
  const spoken = !recited && !mimic && frame.speaking ? Math.floor(frame.turnProgress * words.length) + 1 : words.length;

  return (
    <section className="drop relative" aria-label="Captions">
      {/* CC: a little paper tab sticking out of the chit */}
      {!ended && (
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={enabled}
          aria-label={enabled ? "Hide captions" : "Show captions"}
          className={`hand absolute -top-[26px] right-10 z-10 h-[34px] px-3 pt-0.5 text-[17px] font-bold transition ${
            enabled ? "bg-[#fff6d6] text-ink" : "bg-[#e9e4d8] text-[#8a8a8a] line-through"
          }`}
          style={{ clipPath: "polygon(6% 0, 94% 4%, 100% 100%, 0 100%)", boxShadow: "inset 0 -6px 6px -6px rgb(0 0 0 / .2)" }}
        >
          CC
        </button>
      )}
      <div className={`chit relative ${compact ? "h-[136px] w-full px-4 pb-3 pt-3" : "h-[214px] w-[494px] px-7 pb-5 pt-6"}`} style={{ transform: compact ? undefined : "rotate(-1.2deg)" }}>
        {ended ? (
          <div className="flex h-full flex-col">
            <p className="ui text-[12px] font-semibold uppercase tracking-[0.18em] text-[#8a7a5a]">
              {ended.hungUp ? "Call ended early" : "Call complete"} · {formatClock(frame.time)}
            </p>
            <p className={`hand mt-1 font-bold leading-tight text-redpen ${compact ? "text-[19px]" : "text-[25px]"}`}>
              {ended.summary.explained}/{ended.summary.totalIdeas} ideas in own words · {ended.summary.roteCaught} rote caught ·{" "}
              {ended.summary.noisyHandled} noisy moment handled fairly
            </p>
            <p className={`ui mt-1 text-[#5b6170] ${compact ? "text-[13px]" : "text-[15px]"}`}>
              {ended.rating ? `Meena's self-rating: “${ended.rating}”. No scores, no ranking.` : "First, Meena rates the teaching. Tap a face on Mithu's page."}
            </p>
            <button type="button" onClick={ended.onReplay} className="hand mt-auto w-fit border-b-2 border-dashed border-ink text-[19px] font-bold text-ink hover:text-redpen">
              Watch the call again
            </button>
          </div>
        ) : (
          <div className="relative h-full" aria-live="polite">
            <AnimatePresence initial={false}>
              <motion.div
                key={enabled ? `${turn.id}-${asksWhy}` : "off"}
                className="absolute inset-0 flex flex-col"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                {enabled ? (
                  <>
                    <p className={`hand font-bold ${isMithu ? "text-[#2e8b4b]" : "text-redpen"} ${compact ? "text-[15px]" : "text-[18px]"}`}>
                      {isMithu ? "Mithu:" : "Meena (child):"}
                    </p>
                    <p
                      className={`hand leading-[1.12] ${unclear ? "italic text-[#8a8a8a]" : "text-ink"}`}
                      style={{ fontSize: captionSize(line.length, compact) }}
                    >
                      {words.map((w, i) => (
                        <span key={i} style={{ opacity: i < spoken ? 1 : 0.28, transition: "opacity .15s" }}>
                          {w}{" "}
                        </span>
                      ))}
                    </p>
                    {translation !== line && (
                      <p className={`ui mt-auto leading-snug text-[#6b7280] ${compact ? "text-[12.5px]" : "text-[15px]"}`}>{translation}</p>
                    )}
                  </>
                ) : (
                  <p className="hand m-auto text-[20px] text-[#9a9a9a]">Captions are off. Tap CC to show them.</p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </div>
      {!compact && <Tape style={{ left: -18, top: 16, transform: "rotate(-38deg)" }} />}
    </section>
  );
}
