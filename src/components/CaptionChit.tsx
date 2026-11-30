"use client";

import { AnimatePresence, motion } from "framer-motion";
import { formatClock, type CallSummary } from "@/lib/timeline";
import type { SceneState } from "@/lib/scene";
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
  scene: SceneState;
  live?: boolean;
  enabled: boolean;
  onToggle: () => void;
  /** Once the call is over, the chit shows the summary instead. */
  ended: { summary: CallSummary; hungUp: boolean; rating: string | null; onReplay: () => void } | null;
  compact?: boolean;
}

export function CaptionChit({ scene, live = false, enabled, onToggle, ended, compact = false }: Props) {
  const { id, speaker, text: line, english: translation, shown: spoken, noisy: unclear } = scene.caption;
  const isMithu = speaker === "mithu";
  const words = line.split(/\s+/);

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
              {ended.hungUp ? "Call ended early" : "Call complete"} · {formatClock(scene.time)}
            </p>
            <p className={`hand mt-1 font-bold leading-tight text-redpen ${compact ? "text-[19px]" : "text-[25px]"}`}>
              {ended.summary.explained}/{ended.summary.totalIdeas} ideas in own words · {ended.summary.roteCaught} rote caught ·{" "}
              {ended.summary.noisyHandled} noisy moment handled fairly
            </p>
            <p className={`ui mt-1 text-[#5b6170] ${compact ? "text-[13px]" : "text-[15px]"}`}>
              {ended.rating ? `${live ? "Your" : "Meena's"} self-rating: “${ended.rating}”. No scores, no ranking.` : live ? "How did you do? Tap a face on Mithu's page." : "First, Meena rates the teaching. Tap a face on Mithu's page."}
            </p>
            <button type="button" onClick={ended.onReplay} className="hand mt-auto w-fit border-b-2 border-dashed border-ink text-[19px] font-bold text-ink hover:text-redpen">
              {live ? "Try another live call" : "Watch the call again"}
            </button>
          </div>
        ) : (
          <div className="relative h-full" aria-live="polite">
            <AnimatePresence initial={false}>
              <motion.div
                key={enabled ? id : "off"}
                className="absolute inset-0 flex flex-col"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                {enabled ? (
                  <>
                    {live && scene.recentTranscript && isMithu && (
                      <p className="ui line-clamp-2 shrink-0 text-sm leading-tight text-[#65564d]" title={scene.recentTranscript}><strong>You:</strong> {scene.recentTranscript}</p>
                    )}
                    <p className={`hand font-bold ${isMithu ? "text-[#2e8b4b]" : "text-redpen"} ${compact || live ? "text-[15px]" : "text-[18px]"}`}>
                      {isMithu ? "Mithu:" : live ? "You:" : "Meena (child):"}
                    </p>
                    <p
                      className={`hand leading-[1.12] ${unclear ? "italic text-[#8a8a8a]" : "text-ink"}`}
                      style={{ fontSize: captionSize(line.length, compact || live), overflowY: live ? "auto" : undefined }}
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
