/**
 * Pure call timeline. Everything the UI shows (current line, Mithu's mood,
 * earned feathers, judge notes) is derived from a single number: elapsed ms.
 * That is what makes seek / restart / hang-up always consistent.
 */
import type { IdeaId, NoteAnchor, Turn } from "./types";

/** How long Mithu stays "fluffed up" after a feather is earned. */
export const HAPPY_PULSE_MS = 1600;
/** Notes on turns without feathers appear a moment after the turn starts. */
const NOTE_DELAY_MS = 900;

export interface Timeline {
  turns: readonly Turn[];
  starts: number[];
  durations: number[];
  total: number;
}

export type MithuMood = "idle" | "talking" | "listening" | "confused" | "mimic" | "happy";

export interface JudgeNoteEntry {
  turnId: string;
  anchor?: NoteAnchor;
  text: string;
  at: number;
}

export interface Frame {
  time: number;
  index: number;
  turn: Turn;
  /** ms since the current turn started (keeps growing through the gap). */
  turnElapsed: number;
  /** 0..1 through the spoken part of the current turn. */
  turnProgress: number;
  /** True while the current turn is being spoken, false in the pause after it. */
  speaking: boolean;
  /** 0..1 through the whole call. */
  progress: number;
  earned: IdeaId[];
  notes: JudgeNoteEntry[];
  mood: MithuMood;
  /** Mithu's beak should move. */
  mithuTalking: boolean;
  /** The timeline reached its natural end. */
  finished: boolean;
}

export function buildTimeline(
  turns: readonly Turn[],
  gapMs: number,
  durationOverrides: Readonly<Record<string, number>> = {},
): Timeline {
  if (turns.length === 0) throw new Error("A call needs at least one turn");
  const starts: number[] = [];
  const durations: number[] = [];
  let t = 0;
  turns.forEach((turn, i) => {
    const d = Math.max(1, durationOverrides[turn.id] ?? turn.durationMs);
    starts.push(t);
    durations.push(d);
    t += d + (i < turns.length - 1 ? gapMs : 0);
  });
  return { turns, starts, durations, total: t };
}

export function clampTime(tl: Timeline, t: number): number {
  if (!Number.isFinite(t)) return 0;
  return Math.min(tl.total, Math.max(0, t));
}

export function indexAt(tl: Timeline, t: number): number {
  let i = 0;
  while (i + 1 < tl.starts.length && tl.starts[i + 1] <= t) i++;
  return i;
}

export function turnStart(tl: Timeline, turnId: string): number {
  const i = tl.turns.findIndex((turn) => turn.id === turnId);
  return i < 0 ? 0 : tl.starts[i];
}

/** When a turn's ideas are earned (drawn): the moment the child finishes the sentence. */
export function featherTime(tl: Timeline, i: number): number {
  return tl.starts[i] + tl.durations[i];
}

function noteTime(tl: Timeline, i: number): number {
  const turn = tl.turns[i];
  if (turn.featherUpdates.length > 0) return featherTime(tl, i);
  return tl.starts[i] + Math.min(NOTE_DELAY_MS, tl.durations[i] * 0.3);
}

/**
 * In a mimic turn Mithu first parrots the child's previous line (mimic face),
 * then asks what it means (confused face). Returns the 0..1 split point.
 */
export function mimicSplit(tl: Timeline, i: number): number {
  const turn = tl.turns[i];
  const prev = tl.turns[i - 1];
  if (turn.effect !== "mimic" || !prev) return 1;
  if (turn.audioSrc && turn.mimicEndFraction !== undefined) return Math.min(1, Math.max(0, turn.mimicEndFraction));
  return turn.hinglish.startsWith(prev.hinglish) ? prev.hinglish.length / turn.hinglish.length : 1;
}

export function frameAt(tl: Timeline, rawTime: number): Frame {
  const time = clampTime(tl, rawTime);
  const index = indexAt(tl, time);
  const turn = tl.turns[index];
  const turnElapsed = time - tl.starts[index];
  const duration = tl.durations[index];
  const finished = time >= tl.total;
  const speaking = !finished && turnElapsed < duration;
  const turnProgress = Math.min(1, turnElapsed / duration);

  const earned: IdeaId[] = [];
  const notes: JudgeNoteEntry[] = [];
  let lastEarnedAt = -Infinity;
  for (let i = 0; i <= index; i++) {
    const t = tl.turns[i];
    const ft = featherTime(tl, i);
    if (t.featherUpdates.length > 0 && ft <= time) {
      for (const id of t.featherUpdates) if (!earned.includes(id)) earned.push(id);
      lastEarnedAt = ft;
    }
    const nt = noteTime(tl, i);
    if (t.judgeNote && nt <= time) {
      notes.push({ turnId: t.id, anchor: t.noteAnchor, text: t.judgeNote, at: nt });
    }
  }

  const mood = moodAt(tl, index, { speaking, turnProgress, finished, celebrating: time - lastEarnedAt < HAPPY_PULSE_MS });

  return {
    time,
    index,
    turn,
    turnElapsed,
    turnProgress,
    speaking,
    progress: tl.total > 0 ? time / tl.total : 1,
    earned,
    notes,
    mood,
    mithuTalking: speaking && turn.speaker === "mithu",
    finished,
  };
}

function moodAt(
  tl: Timeline,
  index: number,
  s: { speaking: boolean; turnProgress: number; finished: boolean; celebrating: boolean },
): MithuMood {
  const turn = tl.turns[index];
  if (s.finished) return "happy";
  if (turn.speaker === "mithu" && s.speaking) {
    if (turn.effect === "mimic") return s.turnProgress < mimicSplit(tl, index) ? "mimic" : "confused";
    if (s.celebrating) return "happy";
    if (turn.effect === "confused") return "confused";
    if (turn.effect === "happy") return "happy";
    return "talking";
  }
  if (s.celebrating) return "happy";
  // Mithu listens while the child speaks, and in the pause after his own line.
  if (turn.speaker === "child") return s.speaking ? "listening" : "idle";
  return "listening";
}

export interface CallSummary {
  explained: number;
  totalIdeas: number;
  roteCaught: number;
  noisyHandled: number;
}

/** Facts for the judge summary, counting only what actually happened up to `frame`. */
export function summarize(tl: Timeline, frame: Frame, totalIdeas: number): CallSummary {
  let roteCaught = 0;
  let noisyHandled = 0;
  for (let i = 0; i <= frame.index; i++) {
    const t = tl.turns[i];
    if (t.effect === "mimic") roteCaught++;
    // A noisy turn counts as handled once Mithu's follow-up has started.
    if (t.effect === "noisy" && i < frame.index) noisyHandled++;
  }
  return { explained: frame.earned.length, totalIdeas, roteCaught, noisyHandled };
}

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
