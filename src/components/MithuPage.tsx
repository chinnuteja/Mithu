"use client";

import type { CSSProperties } from "react";
import { inkOpacity, progress, RIP_MS, stripState, type SceneState } from "@/lib/scene";
import type { Frame, JudgeNoteEntry, Timeline } from "@/lib/timeline";
import { FaceDoodle, Stamp, Tape, type FaceKind } from "./Doodles";
import { MarginNotes } from "./MarginNotes";
import { MithuDoodle, type DoodleMood } from "./MithuDoodle";

export const FACES: { kind: FaceKind; label: string }[] = [
  { kind: "great", label: "Bahut achha!" },
  { kind: "okay", label: "Theek-thaak" },
  { kind: "unsure", label: "Pata nahi" },
];

const QUESTION = { hinglish: "Tumne mujhe kitna achha sikhaya?", english: "How well did you teach me?" };

/** The textbook line the child recited: the turn just before Mithu parrots it. */
function roteLine(tl: Timeline): string {
  const i = tl.turns.findIndex((t) => t.effect === "mimic");
  return i > 0 ? tl.turns[i - 1].hinglish : "";
}

function bubbleSize(chars: number): number {
  if (chars < 70) return 23;
  if (chars < 120) return 19.5;
  if (chars < 165) return 17;
  return 15.5;
}

/** Mithu's handwritten speech bubble; words appear as he says them. */
function Bubble({ text, parroted = "", reveal, sub }: { text: string; parroted?: string; reveal: number; sub?: string }) {
  const words = text.split(/\s+/);
  const parrotCount = parroted ? parroted.split(/\s+/).length : 0;
  const shown = Math.ceil(reveal * words.length);
  return (
    <>
      <svg viewBox="0 0 470 520" className="pointer-events-none inset-0 h-full w-full" aria-hidden>
        <path
          d="M98 70 C 180 62, 360 60, 448 70 C 458 100, 458 140, 446 166 C 420 172, 390 170, 366 170 L 358 226 L 336 170 C 220 172, 150 172, 100 166 C 90 136, 90 98, 98 70 Z"
          fill="#fffdf6"
          stroke="#1B3FA0"
          strokeWidth={2.2}
          strokeLinejoin="round"
          filter="url(#boil)"
        />
      </svg>
      <div className="left-[108px] top-[72px] flex h-[94px] w-[332px] flex-col justify-center" aria-live="polite">
        <p className="hand leading-[1.15] text-ink" style={{ fontSize: bubbleSize(text.length) }}>
          {words.map((w, i) => (
            <span
              key={i}
              className={i < parrotCount ? "typewriter text-[0.86em] text-[#3a3a3a]" : undefined}
              style={{ opacity: i < shown ? 1 : 0 }}
            >
              {w}{" "}
            </span>
          ))}
        </p>
        {sub && <p className="ui mt-0.5 text-[13px] text-[#6b7280]">{sub}</p>}
      </div>
    </>
  );
}

/** The printed textbook line, taped down, stamped, then ripped off and crumpled. */
function RoteStrip({ scene, text }: { scene: SceneState; text: string }) {
  const state = stripState(scene);
  if (state === "none") return null;
  const tapeIn = progress(scene.since.roteStrip, 320);
  const ripP = state === "ripping" ? progress(scene.since.roteRip, RIP_MS) : state === "gone" ? 1 : 0;
  const lift = Math.min(1, ripP / 0.3);
  const roll = Math.max(0, (ripP - 0.3) / 0.7);
  const stampP = progress(scene.since.roteStamp, 180);
  return (
    <>
      {/* The strip itself (gone once it has been ripped and crumpled) */}
      {lift < 1 && (
        <div
          className="left-[92px] top-[184px] w-[366px] px-3 py-2 shadow-[0_2px_3px_rgb(60_30_8/0.25)]"
          style={{
            background: "#f7f3ea",
            backgroundImage: "var(--paper-grain)",
            transform: `rotate(${-1.5 + lift * 10}deg) translateY(${(1 - tapeIn) * -24 - lift * 30}px) scale(${1 + (1 - tapeIn) * 0.06 - lift * 0.4}, ${1 - lift * 0.6})`,
            opacity: tapeIn * (1 - lift * 0.4),
          }}
        >
          <p className="ui mb-0.5 text-[9px] uppercase tracking-[0.18em] text-[#8b8b8b]">EVS · Chapter 5 · Page 47</p>
          <p className="typewriter text-[14px] leading-[1.3] text-[#2b2b2b]">{text}</p>
          {state !== "taped" && (
            <div className="absolute left-[96px] top-[6px]" style={{ transform: `scale(${2 - stampP})`, opacity: stampP, transformOrigin: "center" }}>
              <Stamp rotate={-11} size={34}>
                रट्टा! (rote!)
              </Stamp>
            </div>
          )}
        </div>
      )}
      {/* Masking tape at both ends stays behind, with a torn corner of paper */}
      <Tape style={{ left: 74, top: 178, transform: "rotate(-24deg)", opacity: tapeIn }} />
      <Tape style={{ left: 410, top: 214, transform: "rotate(-30deg)", opacity: tapeIn }} />
      {/* The crumpled paper ball rolling off the page */}
      {roll > 0 && roll < 1 && (
        <svg
          viewBox="-20 -20 40 40"
          className="h-[44px] w-[44px]"
          style={{ left: 250 - roll * 330, top: 200 + roll * roll * 380, transform: `rotate(${roll * 720}deg)` }}
          aria-hidden
        >
          <path d="M-16 -4 L-10 -15 L2 -17 L12 -12 L17 -1 L13 11 L3 17 L-9 15 L-17 6 Z" fill="#f2eee4" stroke="#7a7a7a" strokeWidth={1.4} />
          <path d="M-10 -8 L-2 -2 L8 -9 M-6 6 L2 -2 L10 8 M-14 2 L-6 0" fill="none" stroke="#9a9a9a" strokeWidth={1.2} />
        </svg>
      )}
    </>
  );
}

function InkBlot({ scene }: { scene: SceneState }) {
  const opacity = inkOpacity(scene);
  if (opacity <= 0) return null;
  const splash = progress(scene.since.inkBlot, 260);
  return (
    <svg
      viewBox="0 0 220 200"
      className="left-[238px] top-[118px] h-[200px] w-[220px]"
      style={{ opacity: opacity * 0.92, transform: `scale(${0.3 + 0.7 * splash}) rotate(-8deg)`, transformOrigin: "40% 40%", mixBlendMode: "multiply" }}
      aria-hidden
    >
      <path
        d="M96 30 C 120 22, 134 46, 150 40 C 172 32, 190 58, 176 80 C 166 96, 196 110, 182 130 C 168 150, 140 132, 128 152 C 116 172, 84 166, 80 146 C 76 126, 46 138, 40 116 C 34 94, 60 88, 58 70 C 56 50, 76 36, 96 30 Z"
        fill="#16236b"
      />
      <circle cx="196" cy="40" r="7" fill="#16236b" />
      <circle cx="30" cy="150" r="9" fill="#16236b" />
      <circle cx="160" cy="172" r="5" fill="#16236b" />
      <circle cx="58" cy="30" r="4" fill="#16236b" />
      <path d="M176 80 C 196 84, 206 92, 214 102" stroke="#16236b" strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** The child's voice: a ballpoint squiggle, or a jagged scribble when the TV is too loud. */
function VoiceScribble({ noisy }: { noisy: boolean }) {
  return (
    <svg viewBox="0 0 150 44" className={`left-[304px] top-[460px] h-[44px] w-[150px] ${noisy ? "jitter" : ""}`} aria-hidden>
      {noisy ? (
        <>
          <path d="M2 22 L10 6 L16 36 L24 10 L30 40 L38 4 L46 34 L52 12 L60 40 L68 6 L74 30 L82 2 L90 36 L96 14 L104 40 L112 8 L118 30 L126 4 L134 34 L142 12 L148 22" fill="none" stroke="#555" strokeWidth={2.2} strokeLinejoin="bevel" />
          <path d="M6 30 q 6 -10 12 0 t 12 0 M110 38 q 6 -8 12 0 t 12 0" fill="none" stroke="#888" strokeWidth={1.6} />
        </>
      ) : (
        <path
          className="squiggle"
          d="M2 22 C 10 10, 14 34, 22 22 S 34 6, 42 22 S 54 38, 62 22 S 74 4, 82 22 S 94 36, 102 22 S 114 10, 122 22 S 134 32, 148 22"
          fill="none"
          stroke="#1B3FA0"
          strokeWidth={2.4}
          strokeLinecap="round"
          filter="url(#boil)"
        />
      )}
    </svg>
  );
}

interface Props {
  frame: Frame;
  timeline: Timeline;
  scene: SceneState;
  notes: JudgeNoteEntry[];
  opening: string;
  /** Mithu draws himself onto the page (first moments of the call). */
  drawing: boolean;
  /** After the call: the self-rating. */
  rating: { chosen: FaceKind | null; onRate: (f: FaceKind) => void; allEarned: boolean } | null;
  shake?: boolean;
  style?: CSSProperties;
  className?: string;
}

export function MithuPage({ frame, timeline, scene, notes, opening, drawing, rating, shake, style, className }: Props) {
  const { turn } = frame;
  const prev = timeline.turns[frame.index - 1];
  const childSpeaking = frame.speaking && turn.speaker === "child";
  const noisy = childSpeaking && turn.effect === "noisy";
  const mood: DoodleMood = rating ? (rating.chosen ? "happy" : "listening") : noisy ? "ears" : frame.mood;
  const parroted = turn.effect === "mimic" && prev && turn.hinglish.startsWith(prev.hinglish) ? prev.hinglish : "";

  return (
    <div className={`nb-page ${shake ? "page-shake" : ""} ${className ?? ""}`} style={style} aria-label="Notebook page: Mithu">
      <div className="nb-header" aria-hidden>
        <span>Date</span>
        <span>Page No.</span>
      </div>

      {!rating && turn.speaker === "mithu" && (
        <Bubble
          key={turn.id}
          text={turn.hinglish}
          parroted={parroted}
          reveal={frame.speaking ? frame.turnProgress : 1}
        />
      )}
      {rating && <Bubble text={QUESTION.hinglish} reveal={1} sub={QUESTION.english} />}

      {!rating && <RoteStrip scene={scene} text={roteLine(timeline)} />}

      <MithuDoodle
        mood={mood}
        talking={!rating && frame.mithuTalking}
        drawing={drawing}
        className={rating ? "left-[176px] top-[268px] h-[248px] w-[216px]" : "left-[150px] top-[190px] h-[323px] w-[280px]"}
      />

      {!rating && <InkBlot scene={scene} />}
      {!rating && childSpeaking && <VoiceScribble noisy={noisy} />}

      {rating && (
        <div className="left-[96px] top-[176px] flex w-[364px] justify-between" role="group" aria-label="How well did you teach Mithu?">
          {FACES.map((f) => {
            const picked = rating.chosen === f.kind;
            return (
              <button
                key={f.kind}
                type="button"
                onClick={() => rating.onRate(f.kind)}
                disabled={rating.chosen !== null}
                aria-pressed={picked}
                aria-label={f.label}
                className="relative flex w-[110px] flex-col items-center gap-0.5 transition-opacity disabled:cursor-default"
                style={{ opacity: rating.chosen && !picked ? 0.35 : 1 }}
              >
                <FaceDoodle kind={f.kind} className="h-[64px] w-[64px] transition-transform hover:-rotate-6 hover:scale-110" />
                <span className="hand text-[17px] leading-none text-[#4a4a4a]">{f.label}</span>
                {picked && (
                  <svg viewBox="0 0 120 100" className="pointer-events-none absolute -left-1 -top-3 h-[100px] w-[120px]" aria-hidden>
                    <path d="M60 6 C 96 4, 116 30, 112 56 C 108 86, 70 96, 40 90 C 10 84, 2 52, 12 30 C 22 10, 46 4, 70 8" fill="none" stroke="#D7263D" strokeWidth={2.6} strokeLinecap="round" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}

      <MarginNotes page="left" notes={notes} now={frame.time} opening={opening} />
      <div className="nb-spine-shadow-left" aria-hidden />
    </div>
  );
}
