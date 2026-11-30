import { blankScene, ERASE_MS, IDEA_IDS, type SceneState } from "../scene";
import type { JudgeNoteEntry } from "../timeline";
import type { IdeaId, SceneEffectType } from "../types";
import { GREETING, type LiveTurn } from "./protocol";

export type Activity = "permission" | "opening" | "listening" | "thinking" | "replying" | "ended" | "error";
export type LiveSceneEvents = {
  started: number;
  activity: Activity;
  last?: LiveTurn;
  transcript?: string;
  echo: boolean;
  talking: boolean;
  speaking: boolean;
  stamps: Partial<Record<SceneEffectType, number>>;
  drawnAt: Partial<Record<IdeaId, number>>;
  labels: Partial<Record<IdeaId, string>>;
  marks: JudgeNoteEntry[];
  whatIf: IdeaId | null;
  erasing: { idea: IdeaId; at: number } | null;
};

export const emptyLiveEvents = (): LiveSceneEvents => ({
  started: 0, activity: "permission", echo: false, talking: false, speaking: false, stamps: {}, drawnAt: {}, labels: {}, marks: [],
  whatIf: null, erasing: null,
});

export function applyLiveTurn(view: LiveSceneEvents, turn: LiveTurn, time: number): LiveSceneEvents {
  const stamps = { ...view.stamps };
  const drawnAt = { ...view.drawnAt };
  const labels = { ...view.labels };
  let marks = [...view.marks];
  const note = (anchor: JudgeNoteEntry["anchor"], text: string) => {
    marks = [...marks.filter((mark) => mark.anchor !== anchor), { anchor, text, at: time - view.started, turnId: `${turn.revision}-${anchor}` }];
  };
  let whatIf = view.whatIf;
  let erasing = view.erasing;

  for (const { id, childLabel } of turn.reply.ideaUpdates) {
    drawnAt[id] = time;
    labels[id] = childLabel;
  }
  if (turn.reply.ideaUpdates.length) note("right-ideas", "Own words ✓");
  if (turn.reply.isRote) {
    stamps.roteStrip = time;
    stamps.roteStamp = time + 230;
    delete stamps.roteRip;
    note("left-stamp", "Rote caught!");
  }
  if (turn.reply.audioQuality === "bad") {
    stamps.inkBlot = time;
    delete stamps.inkFade;
    note("left-noise", "A little noisy. Try again.");
  } else if (stamps.inkBlot !== undefined && stamps.inkFade === undefined) stamps.inkFade = time;

  if (turn.eraseWhatIf) {
    erasing = { idea: turn.eraseWhatIf, at: time };
    whatIf = null;
    if (turn.eraseWhatIf === "sun") {
      stamps.sunErase = time;
      if (turn.reply.audioQuality === "ok" && turn.transcript) stamps.goldStarSun = time + ERASE_MS;
    }
    if (turn.eraseWhatIf === "vapour") delete stamps.chaiGlass;
  }
  const asked = turn.reply.whatIfIdea;
  if (asked && whatIf !== asked) {
    whatIf = asked;
    if (asked === "sun") { stamps.sunScribble = time; delete stamps.sunErase; delete stamps.goldStarSun; }
    if (asked === "vapour") stamps.chaiGlass = time;
    note(asked === "vapour" ? "right-chai" : "right-whatif", "Try a what-if");
  }
  if (turn.reply.endCall) stamps.shabash = time;
  return { ...view, stamps, drawnAt, labels, marks: marks.slice(-6), whatIf, erasing, last: { ...turn, audio: undefined },
    transcript: turn.transcript || view.transcript, echo: turn.reply.isRote, activity: "replying", speaking: false, talking: false };
}

export function liveScene(events: LiveSceneEvents, now: number): SceneState {
  const scene = blankScene();
  const age = (start?: number) => start === undefined || start > now ? null : now - start;
  for (const effect of Object.keys(scene.since) as SceneEffectType[]) scene.since[effect] = age(events.stamps[effect]);
  for (const id of IDEA_IDS) {
    scene.drawnSince[id] = age(events.drawnAt[id]);
    scene.labels[id] = events.labels[id] ?? "";
  }

  const last = events.last?.reply ?? GREETING;
  const id = String(events.last?.revision ?? 0);
  const thinking = events.activity === "thinking";
  const listening = events.activity === "listening";
  const replying = events.activity === "replying";
  const noisy = replying && last.audioQuality === "bad" && scene.since.inkFade === null;
  scene.time = events.started ? Math.max(0, now - events.started) : 0;
  scene.phase = events.activity;
  scene.mood = thinking ? "thinking" : events.echo ? "mimic" : noisy ? "ears"
    : listening ? "listening" : last.mood === "mimic" ? "confused" : last.mood;
  const line = thinking ? "Hmm…" : events.echo ? "SQUAWK!" : last.caption;
  scene.bubble = listening && events.speaking ? null : { id, text: line, reveal: 1 };
  scene.caption = {
    id: `${id}-${events.activity}-${events.echo}`,
    speaker: "mithu", text: line, english: thinking || events.echo ? line : last.english,
    shown: Infinity,
  };
  scene.recentTranscript = events.transcript;
  scene.noisy = noisy;
  scene.childSpeaking = listening && events.speaking || noisy;
  scene.mithuTalking = replying && events.talking;
  scene.roteText = last.isRote ? events.last?.transcript ?? "" : "";
  // The stamp crumples before the next reply. Do not retain the current
  // transcript in the renderer beyond replacing it with the next turn.
  scene.notes = events.marks;
  const erasingSince = age(events.erasing?.at);
  if (events.erasing && erasingSince !== null && erasingSince < ERASE_MS) scene.whatIf = { idea: events.erasing.idea, erasingSince };
  else if (events.whatIf) scene.whatIf = { idea: events.whatIf, erasingSince: null };
  return scene;
}
