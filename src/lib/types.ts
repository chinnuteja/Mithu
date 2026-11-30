export type IdeaId = "sun" | "vapour" | "clouds" | "rain";

export type Speaker = "mithu" | "child";

export type TurnEffect = "none" | "mimic" | "noisy" | "confused" | "happy";

export interface Turn {
  id: string;
  speaker: Speaker;
  hinglish: string;
  english: string;
  effect: TurnEffect;
  /** Ideas the child explained in this turn. A feather fills when the turn ends. */
  featherUpdates: IdeaId[];
  judgeNote?: string;
  /** Where the teacher's red-pen note sits on the notebook (see MarginNotes). */
  noteAnchor?: NoteAnchor;
  /** Things that happen on the notebook page during this turn. */
  sceneEffects?: SceneEffect[];
  /** This idea could not be heard until the child retried it successfully. */
  unheardIdea?: IdeaId;
  /** Reviewable text sent to the offline voice generator. */
  ttsText?: string;
  /** Measured length including the player’s short tail padding. */
  audioDurationMs?: number;
  /** For a recorded mimic, the point where Mithu stops parroting. */
  mimicEndFraction?: number;
  /** Optional recorded audio. When present its real length replaces durationMs. */
  audioSrc?: string;
  durationMs: number;
}

export type NoteAnchor = "left-strip" | "left-stamp" | "left-noise" | "right-ideas" | "right-whatif" | "right-chai";

export type SceneEffectType =
  | "roteStrip"
  | "roteStamp"
  | "roteRip"
  | "inkBlot"
  | "inkFade"
  | "sunScribble"
  | "sunErase"
  | "goldStarSun"
  | "chaiGlass"
  | "chaiSteam"
  | "shabash";

export interface SceneEffect {
  type: SceneEffectType;
  /** When it fires, as a fraction (0..1) of the turn's spoken duration. */
  at: number;
}

export interface DemoCall {
  id: string;
  chapterId: string;
  gapMs: number;
  /** "Skip to the clever bit" target: the rote answer. */
  skipToTurnId: string;
  /** The teacher's first red-pen note, shown from t=0. */
  openingNote: string;
  /** The child's own words that label each idea on the diagram. */
  ideas: { id: IdeaId; childLabel: string }[];
  turns: Turn[];
}

export interface Idea {
  id: IdeaId;
  icon: string;
  color: string;
  label: { hi: string; en: string };
  textbookLine: string;
}

export interface WhatIfQuestion {
  id: string;
  ideaIds: IdeaId[];
  hinglish: string;
  english: string;
}

export interface Chapter {
  id: string;
  subject: string;
  grade: string;
  title: { en: string; hi: string };
  ideas: Idea[];
  whatIfQuestions: WhatIfQuestion[];
}
