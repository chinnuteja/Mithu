"use client";

import { memo, type KeyboardEvent, type MouseEvent } from "react";
import { formatClock, type Timeline } from "@/lib/timeline";
import type { Speed } from "@/lib/useCallTimeline";

const CM = 30;

/** Static ruler artwork: wood, mm/cm ticks and numbers. */
const RulerArt = memo(function RulerArt({ width, marks }: { width: number; marks: number[] }) {
  const pad = 16;
  const span = width - pad * 2;
  const ticks = [];
  for (let mm = 0; mm <= CM * 10; mm++) {
    const x = pad + (mm / (CM * 10)) * span;
    const h = mm % 10 === 0 ? 16 : mm % 5 === 0 ? 11 : 6;
    ticks.push(<line key={mm} x1={x} x2={x} y1={0} y2={h} stroke="#3b2a18" strokeWidth={mm % 10 === 0 ? 1.3 : 0.8} />);
  }
  return (
    <svg viewBox={`0 0 ${width} 58`} className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="ruler-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d29b" />
          <stop offset="1" stopColor="#d9a866" />
        </linearGradient>
      </defs>
      <path d={`M2 1 L ${width - 2} 3 L ${width - 1} 56 L 1 55 Z`} fill="url(#ruler-wood)" stroke="#8a5a2b" strokeWidth={1.4} />
      <path d={`M4 46 L ${width - 4} 47`} stroke="#b9854a" strokeWidth={1} opacity={0.5} />
      {ticks}
      {Array.from({ length: CM + 1 }, (_, cm) => (
        <text key={cm} x={pad + (cm / CM) * span} y={30} fontSize={10} textAnchor="middle" fill="#3b2a18" className="ui">
          {cm}
        </text>
      ))}
      <text x={width - 30} y={50} fontSize={8} fill="#7a5a33" className="ui" textAnchor="end">
        cm
      </text>
      {/* Red-pen ticks at the moments judges should not miss */}
      {marks.map((f, i) => (
        <path key={i} d={`M${pad + f * span - 4} 40 l 4 7 l 7 -12`} fill="none" stroke="#D7263D" strokeWidth={1.8} strokeLinecap="round" />
      ))}
    </svg>
  );
});

function Pencil() {
  return (
    <svg viewBox="0 0 24 100" className="h-[100px] w-[24px]" aria-hidden>
      <path d="M5 0 L19 0 L19 70 L5 70 Z" fill="#f4c430" stroke="#5a4210" strokeWidth={1.2} />
      <path d="M9.5 0 L9.5 70 M14.5 0 L14.5 70" stroke="#d9a516" strokeWidth={1} />
      <path d="M5 0 L19 0 L19 8 L5 8 Z" fill="#c9c9c9" stroke="#5a4210" strokeWidth={1} />
      <path d="M5 -8 L19 -8 L19 0 L5 0 Z" fill="#ef8a9a" stroke="#5a4210" strokeWidth={1} />
      <path d="M5 70 L19 70 L12 92 Z" fill="#f2d3a2" stroke="#5a4210" strokeWidth={1.2} />
      <path d="M9.6 85 L14.4 85 L12 92 Z" fill="#333" />
    </svg>
  );
}

interface Props {
  timeline: Timeline;
  elapsed: number;
  playing: boolean;
  ended: boolean;
  speed: Speed;
  onToggle: () => void;
  onSpeed: (s: Speed) => void;
  onRestart: () => void;
  onSkip: () => void;
  onSeek: (ms: number) => void;
  compact?: boolean;
}

export function RulerControls(p: Props) {
  const { timeline, elapsed, compact } = p;
  const width = compact ? 360 : 752;
  const pad = 16;
  const frac = Math.min(1, elapsed / timeline.total);
  const marks = timeline.turns.flatMap((t, i) => (t.judgeNote ? [(timeline.starts[i] + 600) / timeline.total] : []));

  const seekFromClick = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    // r is in screen px (the stage is scaled); convert via the rendered width.
    const x = ((e.clientX - r.left) / r.width) * width;
    p.onSeek(((x - pad) / (width - pad * 2)) * timeline.total);
  };
  const nudge = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" ? 5000 : e.key === "ArrowLeft" ? -5000 : 0;
    if (!step) return;
    e.preventDefault();
    p.onSeek(elapsed + step);
  };

  return (
    <section className={compact ? "w-full" : "w-[752px]"} aria-label="Playback controls">
      <div className={`flex items-end ${compact ? "gap-2" : "gap-4"}`}>
        {/* Play / pause: an eraser */}
        <button
          type="button"
          onClick={p.onToggle}
          aria-label={p.playing ? "Pause" : p.ended ? "Replay" : "Play"}
          className="drop group flex shrink-0 overflow-hidden rounded-[7px] border-2 border-[#3b3b5a] transition hover:-translate-y-0.5"
          style={{ transform: "rotate(-2deg)" }}
        >
          <span className={`flex items-center bg-[#5b8de0] text-white ${compact ? "px-2" : "px-3"}`}>
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
              {p.playing ? <path d="M5 3 h3 v14 h-3 Z M12 3 h3 v14 h-3 Z" fill="currentColor" /> : <path d="M5 3 L17 10 L5 17 Z" fill="currentColor" />}
            </svg>
          </span>
          <span className={`hand flex items-center gap-2 bg-[#f6b9c4] font-bold text-[#3b3b5a] ${compact ? "px-2 py-1 text-[16px]" : "px-4 py-1.5 text-[21px]"}`}>
            {p.playing ? "Pause" : p.ended ? "Replay" : "Play"}
            {!compact && <kbd className="ui rounded border border-[#3b3b5a]/50 px-1.5 text-[11px] font-semibold">Space</kbd>}
          </span>
        </button>

        {/* Speed: sticky-note tabs */}
        <div className="flex shrink-0 items-end gap-1" role="group" aria-label="Playback speed">
          {([1, 1.5] as Speed[]).map((s) => {
            const on = p.speed === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => p.onSpeed(s)}
                aria-pressed={on}
                className={`hand font-bold transition ${compact ? "px-2 text-[15px]" : "px-3 text-[19px]"} ${on ? "-translate-y-1 bg-[#7fe0c8] text-ink" : "bg-[#d8f2ea] text-[#6a8a84]"}`}
                style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 88%, 0 100%)", paddingTop: 4, paddingBottom: compact ? 8 : 10 }}
              >
                {s}x
              </button>
            );
          })}
        </div>

        {/* Restart: a paper chit */}
        <button
          type="button"
          onClick={p.onRestart}
          aria-label="Restart call"
          className={`chit drop hand flex shrink-0 items-center gap-1 font-bold text-ink transition hover:-translate-y-0.5 ${compact ? "px-2 py-1 text-[15px]" : "px-3 py-1.5 text-[19px]"}`}
          style={{ transform: "rotate(1.5deg)" }}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
            <path d="M5 12 a 7 7 0 1 0 2.2 -5.1 M5 3.5 V 8 h 4.5" fill="none" stroke="#1B3FA0" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {!compact && "Restart"}
        </button>

        {/* The clever bit: a yellow sticky note */}
        <button
          type="button"
          onClick={p.onSkip}
          className={`sticky-note drop hand flex flex-1 items-center justify-center gap-1.5 font-bold text-ink transition hover:-translate-y-0.5 ${compact ? "px-2 py-1 text-[15px]" : "px-4 py-2 text-[21px]"}`}
          style={{ transform: "rotate(-1deg)" }}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
            <path d="M13 2 L 5 13 L 11 13 L 10 22 L 19 10 L 13 10 Z" fill="#f4c430" stroke="#D7263D" strokeWidth={1.8} strokeLinejoin="round" />
          </svg>
          {compact ? "Clever bit" : "Skip to the clever bit"}
        </button>

        {!compact && (
          <p className="hand shrink-0 pb-1 text-[19px] font-bold tabular-nums text-[#3b2a18]">
            {formatClock(elapsed)} / {formatClock(timeline.total)}
          </p>
        )}
      </div>

      {/* The ruler is the progress bar; the pencil is the playhead */}
      <div
        className={`relative cursor-pointer ${compact ? "mt-11 h-[40px]" : "mt-14 h-[58px]"}`}
        style={{ filter: "drop-shadow(0 4px 3px rgb(60 30 8 / .35))" }}
        onClick={seekFromClick}
        onKeyDown={nudge}
        role="slider"
        tabIndex={0}
        aria-label="Call position"
        aria-valuemin={0}
        aria-valuemax={Math.round(timeline.total / 1000)}
        aria-valuenow={Math.round(elapsed / 1000)}
        aria-valuetext={formatClock(elapsed)}
      >
        <RulerArt width={width} marks={marks} />
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${((pad + frac * (width - pad * 2)) / width) * 100}%`,
            bottom: compact ? 22 : 38,
            transform: `translateX(-50%) rotate(8deg) scale(${compact ? 0.5 : 0.66})`,
            transformOrigin: "bottom center",
          }}
        >
          <Pencil />
        </div>
      </div>
    </section>
  );
}
