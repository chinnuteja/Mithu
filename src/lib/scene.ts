/**
 * Pure notebook-scene model. Like frameAt, everything is derived from elapsed
 * time, so seeking to any moment shows exactly what the page looks like then:
 * a half-drawn sun, a stamp that just landed, a strip already ripped off.
 */
import { demoCall } from "./content";
import { ROTE_QUESTION, ROTE_TRANSLATION } from "./rote";
import { featherTime, frameAt, type Frame, type JudgeNoteEntry, type MithuMood, type Timeline } from "./timeline";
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

export const IDEA_IDS = ["sun", "vapour", "clouds", "rain"] as const satisfies readonly IdeaId[];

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
  time: number;
  phase: "ringing" | "declined" | "opening" | "call" | "permission" | "listening" | "thinking" | "replying" | "ended" | "error";
  mood: MithuMood | "ears" | "thinking";
  bubble: { id: string; text: string; reveal: number } | null;
  caption: { id: string; speaker: "mithu" | "child"; text: string; english: string; shown: number; noisy?: boolean };
  childSpeaking: boolean;
  mithuTalking: boolean;
  noisy: boolean;
  roteText: string;
  labels: Record<IdeaId, string>;
  notes: readonly JudgeNoteEntry[];
  openingNote: string;
  whatIf: { idea: IdeaId; erasingSince: number | null } | null;
  recentTranscript?: string;
}

export function blankScene(): SceneState {
  return {
    since: Object.fromEntries(SCENE_EFFECTS.map((effect) => [effect, null])) as SceneState["since"],
    drawnSince: { sun: null, vapour: null, clouds: null, rain: null },
    time: 0, phase: "call", mood: "idle", bubble: null,
    caption: { id: "opening", speaker: "mithu", text: "", english: "", shown: 0 },
    childSpeaking: false, mithuTalking: false, noisy: false, roteText: "",
    labels: { sun: "", vapour: "", clouds: "", rain: "" }, notes: [],
    openingNote: demoCall.openingNote, whatIf: null,
  };
}

const DEMO_LABELS = Object.fromEntries(demoCall.ideas.map(({ id, childLabel }) => [id, childLabel])) as Record<IdeaId, string>;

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

export function sceneAt(tl: Timeline, rawTime: number, frame?: Frame): SceneState {
  const time = Number.isFinite(rawTime) ? Math.min(tl.total, Math.max(0, rawTime)) : 0;
  const scene = blankScene();
  const { since, drawnSince } = scene;
  for (const fx of effectTimes(tl)) {
    if (fx.time <= time) since[fx.type] = time - fx.time;
  }
  tl.turns.forEach((turn, i) => {
    const ft = featherTime(tl, i);
    if (ft > time) return;
    for (const id of turn.featherUpdates) if (drawnSince[id] === null) drawnSince[id] = time - ft;
  });
  const current = frame ?? frameAt(tl, time);
  const { turn } = current;
  const childSpeaking = current.speaking && turn.speaker === "child";
  const noisy = childSpeaking && turn.effect === "noisy";
  const mimic = turn.effect === "mimic";
  const asksWhy = mimic && stripState(scene) === "gone";
  const recited = turn.sceneEffects?.some(({ type }) => type === "roteStrip");
  const text = recited ? "Meena reads a line from her textbook." : mimic ? (asksWhy ? ROTE_QUESTION : "Mithu parrots the textbook line.") : turn.hinglish;
  const english = asksWhy ? ROTE_TRANSLATION : recited || mimic ? text : turn.english;
  const wordCount = text.split(/\s+/).length;
  const roster = tl.turns.findIndex(({ effect }) => effect === "mimic");
  return {
    ...scene, time, phase: current.finished ? "ended" : "call",
    mood: mimic ? (asksWhy ? "confused" : "mimic") : noisy ? "ears" : current.mood,
    bubble: turn.speaker === "mithu" ? {
      id: turn.id, text: mimic ? (asksWhy ? ROTE_QUESTION : "SQUAWK!") : turn.hinglish,
      reveal: !mimic && current.speaking ? current.turnProgress : 1,
    } : null,
    caption: {
      id: `${turn.id}-${asksWhy}`, speaker: turn.speaker, text, english, noisy: turn.effect === "noisy",
      shown: !recited && !mimic && current.speaking ? Math.floor(current.turnProgress * wordCount) + 1 : wordCount,
    },
    childSpeaking, noisy, mithuTalking: current.mithuTalking,
    roteText: roster > 0 ? tl.turns[roster - 1].hinglish : "",
    labels: DEMO_LABELS, notes: current.notes,
  };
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
  if (IDEA_IDS.some((id) => recent(s.drawnSince[id]))) return "diagram";
  if (s.whatIf && (s.whatIf.erasingSince === null || recent(s.whatIf.erasingSince))) return "diagram";
  if (sunCover(s) !== "none" || recent(s.since.sunErase) || recent(s.since.goldStarSun)) return "diagram";
  if (recent(s.since.chaiGlass) || fired(s.since.chaiSteam) || fired(s.since.shabash)) return "diagram";
  return "mithu";
}
