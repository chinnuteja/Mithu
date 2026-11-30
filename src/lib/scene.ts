/**
 * Pure notebook-scene model. Like frameAt, everything is derived from elapsed
 * time, so seeking to any moment shows exactly what the page looks like then:
 * a half-drawn sun, a stamp that just landed, a strip already ripped off.
 */
import { featherTime, type Timeline } from "./timeline";
import type { IdeaId, SceneEffectType } from "./types";

export const SCENE_EFFECTS: readonly SceneEffectType[] = [
  "roteStrip",
  "roteStamp",
  "roteRip",
  "inkBlot",
  "inkFade",
  "sunScribble",
  "sunErase",
  "goldStarSun",
  "chaiGlass",
  "chaiSteam",
  "shabash",
];

const IDEAS: readonly IdeaId[] = ["sun", "vapour", "clouds", "rain"];

/** How long the drawing of one idea takes: outline, crayon fill, then the child's words. */
export const DRAW_MS = { outline: 800, fill: 700, label: 1400 } as const;
export const DRAW_TOTAL_MS = DRAW_MS.outline + DRAW_MS.fill + DRAW_MS.label;
/** How long the ripped strip takes to crumple and roll away; the ink blot to fade; the eraser to rub. */
export const RIP_MS = 1400;
export const FADE_MS = 900;
export const ERASE_MS = 900;
/** On a single-page (mobile) layout, how long the diagram page stays up after something is drawn on it. */
export const DIAGRAM_FOCUS_MS = 4200;

export interface SceneState {
  /** ms since each scene effect fired, or null if it has not fired yet. */
  since: Record<SceneEffectType, number | null>;
  /** ms since each idea was explained (and its drawing started), or null if not yet. */
  drawnSince: Record<IdeaId, number | null>;
}

export interface EffectTime {
  type: SceneEffectType;
  turnId: string;
  time: number;
}

/** Absolute time of every scene effect in the call, in order. */
export function effectTimes(tl: Timeline): EffectTime[] {
  const out: EffectTime[] = [];
  tl.turns.forEach((turn, i) => {
    for (const fx of turn.sceneEffects ?? []) {
      const at = Math.min(1, Math.max(0, fx.at));
      out.push({ type: fx.type, turnId: turn.id, time: tl.starts[i] + tl.durations[i] * at });
    }
  });
  return out.sort((a, b) => a.time - b.time);
}

export function sceneAt(tl: Timeline, rawTime: number): SceneState {
  const time = Number.isFinite(rawTime) ? Math.min(tl.total, Math.max(0, rawTime)) : 0;
  const since = Object.fromEntries(SCENE_EFFECTS.map((e) => [e, null])) as SceneState["since"];
  for (const fx of effectTimes(tl)) {
    if (fx.time <= time) since[fx.type] = time - fx.time;
  }
  const drawnSince = Object.fromEntries(IDEAS.map((id) => [id, null])) as SceneState["drawnSince"];
  tl.turns.forEach((turn, i) => {
    const ft = featherTime(tl, i);
    if (ft > time) return;
    for (const id of turn.featherUpdates) if (drawnSince[id] === null) drawnSince[id] = time - ft;
  });
  return { since, drawnSince };
}

/** A fired effect, optionally only within `forMs` of firing. */
export function fired(ms: number | null, forMs = Infinity): boolean {
  return ms !== null && ms < forMs;
}

/** 0..1 progress of an animation that started `ms` ago and lasts `duration`. */
export function progress(ms: number | null, duration: number, delay = 0): number {
  if (ms === null) return 0;
  return Math.min(1, Math.max(0, (ms - delay) / duration));
}

export type StripState = "none" | "taped" | "stamped" | "ripping" | "gone";

export function stripState(s: SceneState): StripState {
  const { roteStrip, roteStamp, roteRip } = s.since;
  if (roteStrip === null) return "none";
  if (roteRip !== null) return roteRip < RIP_MS ? "ripping" : "gone";
  return roteStamp !== null ? "stamped" : "taped";
}

/** The noisy turn's ink blot: 1 = fully visible, fading to 0 after Mithu asks again. */
export function inkOpacity(s: SceneState): number {
  if (s.since.inkBlot === null) return 0;
  return 1 - progress(s.since.inkFade, FADE_MS);
}

/** The what-if scribble over the sun: covering, being erased, or gone. */
export function sunCover(s: SceneState): "none" | "scribbled" | "erasing" {
  if (s.since.sunScribble === null) return "none";
  if (s.since.sunErase === null) return "scribbled";
  return s.since.sunErase < ERASE_MS ? "erasing" : "none";
}

/** Which page a single-page (mobile) layout should show right now. */
export function focusPage(s: SceneState): "mithu" | "diagram" {
  const recent = (ms: number | null) => fired(ms, DIAGRAM_FOCUS_MS);
  if (IDEAS.some((id) => recent(s.drawnSince[id]))) return "diagram";
  if (sunCover(s) !== "none" || recent(s.since.sunErase) || recent(s.since.goldStarSun)) return "diagram";
  if (recent(s.since.chaiGlass) || fired(s.since.chaiSteam) || fired(s.since.shabash)) return "diagram";
  return "mithu";
}
