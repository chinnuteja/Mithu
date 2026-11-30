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
  judgeIcon?: string;
  /** Optional recorded audio. When present its real length replaces durationMs. */
  audioSrc?: string;
  durationMs: number;
}

export interface DemoCall {
  id: string;
  chapterId: string;
  gapMs: number;
  /** "Skip to the clever bit" target: the rote answer. */
  skipToTurnId: string;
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
