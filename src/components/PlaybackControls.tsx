"use client";

import type { KeyboardEvent, MouseEvent } from "react";
import { formatClock, type Timeline } from "@/lib/timeline";
import type { Speed } from "@/lib/useCallTimeline";
import { BoltIcon, PauseIcon, PlayIcon, RestartIcon } from "./icons";

interface PlaybackControlsProps {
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
}

const SPEEDS: Speed[] = [1, 1.5];

export function PlaybackControls(p: PlaybackControlsProps) {
  const { timeline, elapsed } = p;
  const pct = Math.min(100, (elapsed / timeline.total) * 100);

  const scrub = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    p.onSeek(((e.clientX - rect.left) / rect.width) * timeline.total);
  };
  const nudge = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" ? 5000 : e.key === "ArrowLeft" ? -5000 : 0;
    if (!step) return;
    e.preventDefault();
    p.onSeek(elapsed + step);
  };

  return (
    <section className="rounded-3xl bg-white/85 p-4 shadow-soft ring-1 ring-ink/5 backdrop-blur" aria-label="Playback controls">
      {/* Progress: one segment per turn, coloured by speaker */}
      <div
        className="group relative h-3 cursor-pointer rounded-full bg-ink/8 py-1"
        onClick={scrub}
        onKeyDown={nudge}
        role="slider"
        aria-label="Call position"
        aria-valuemin={0}
        aria-valuemax={Math.round(timeline.total / 1000)}
        aria-valuenow={Math.round(elapsed / 1000)}
        aria-valuetext={formatClock(elapsed)}
        tabIndex={0}
      >
        <div className="absolute inset-0 flex overflow-hidden rounded-full">
          {timeline.turns.map((t, i) => (
            <span
              key={t.id}
              className={`h-full border-r border-white/80 ${t.speaker === "mithu" ? "bg-leaf/20" : "bg-mango/30"}`}
              style={{ width: `${(((timeline.starts[i + 1] ?? timeline.total) - timeline.starts[i]) / timeline.total) * 100}%` }}
            />
          ))}
        </div>
        <div className="absolute inset-y-0 left-0 rounded-full bg-leaf/80" style={{ width: `${pct}%` }} />
        <div
          className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-leaf shadow transition-transform group-hover:scale-125"
          style={{ left: `${pct}%` }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-xs font-bold tabular-nums text-ink/45">
        <span>{formatClock(elapsed)}</span>
        <span>{formatClock(timeline.total)}</span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={p.onToggle}
          className="flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-extrabold text-white transition hover:bg-ink/85"
          aria-label={p.playing ? "Pause" : "Play"}
        >
          {p.playing ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
          {p.playing ? "Pause" : p.ended ? "Replay" : "Play"}
          <kbd className="rounded-md bg-white/15 px-1.5 py-px font-sans text-[0.65rem] font-bold">Space</kbd>
        </button>

        <div className="flex h-11 rounded-xl bg-ink/6 p-1" role="group" aria-label="Playback speed">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => p.onSpeed(s)}
              aria-pressed={p.speed === s}
              className={`rounded-lg px-3 text-sm font-extrabold transition ${
                p.speed === s ? "bg-white text-ink shadow-sm" : "text-ink/50 hover:text-ink"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={p.onRestart}
          className="flex size-11 items-center justify-center rounded-xl bg-ink/6 text-ink transition hover:bg-ink/10"
          aria-label="Restart call"
          title="Restart"
        >
          <RestartIcon className="size-5" />
        </button>

        <button
          type="button"
          onClick={p.onSkip}
          className="flex h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-mango px-3 text-sm font-extrabold text-ink shadow-sm shadow-mango/40 transition hover:bg-[#ffc04a]"
        >
          <BoltIcon className="size-4" />
          Skip to the clever bit
        </button>
      </div>
    </section>
  );
}
