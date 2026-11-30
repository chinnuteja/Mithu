import { z } from "zod";
import { IDEA_IDS } from "../scene";

export const MAX_TURNS = 25;
export const MAX_CALL_MS = 5 * 60_000;
export const MAX_TURN_SECONDS = 25;
export const LIVE_TIMEOUT_MS = 12_000;
export const BUSY_LINE = "Mithu ki line busy hai, thodi der mein try karo!";
export const BUSY_AUDIO = "/demo/mithu_busy.mp3";

export const replySchema = z.strictObject({
  caption: z.string().trim().min(1).max(260),
  say: z.string().trim().min(1).max(300),
  english: z.string().trim().min(1).max(300),
  mood: z.enum(["talking", "confused", "happy", "mimic"]),
  isRote: z.boolean(),
  ideaUpdates: z.array(z.strictObject({ id: z.enum(IDEA_IDS), childLabel: z.string().trim().min(1).max(65) })).max(4),
  phase: z.enum(["greet", "probe", "whatif", "close"]),
  whatIfIdea: z.enum(IDEA_IDS).nullable(),
  audioQuality: z.enum(["ok", "bad"]),
  endCall: z.boolean(),
});

export type LiveReply = z.infer<typeof replySchema>;
export type IdeaUpdate = LiveReply["ideaUpdates"][number];

export type LiveTurn = {
  id: string;
  revision: number;
  transcript: string;
  reply: LiveReply;
  audio?: string;
  askedIdea: IdeaUpdate["id"] | null;
  eraseWhatIf: IdeaUpdate["id"] | null;
  result: {
    explained: IdeaUpdate[];
    unheard: IdeaUpdate["id"][];
    roteCount: number;
    noisyCount: number;
    whatIfSeen: IdeaUpdate["id"][];
  };
};

export type LiveReport = { hindi: string; kannada: string; english: string; hiAudio?: string; knAudio?: string };

export function reply(caption: string, say: string, english: string, changes: Partial<LiveReply> = {}): LiveReply {
  return {
    caption, say, english, mood: "talking", isRote: false, ideaUpdates: [],
    phase: "probe", whatIfIdea: null, audioQuality: "ok", endCall: false, ...changes,
  };
}

export const GREETING = reply("Namaste, main Mithu! Aaj water cycle mein kya seekha?", "नमस्ते, मैं मिठू! आज water cycle में क्या सीखा?", "Hi, I’m Mithu! What did you learn about the water cycle?", { phase: "greet" });
export const NOISE = reply("Mere pankh mein shor aa gaya, phir se bolo na?", "मेरे पंख में शोर आ गया, फिर से बोलो ना?", "There was noise in my feathers. Can you say that again?", { audioQuality: "bad", mood: "confused" });
export const ROTE_REPLY = reply("Par iska matlab kya hai? Apne words mein batao!", "पर इसका मतलब क्या है? अपने words में बताओ!", "But what does it mean? Tell me in your own words!", { isRote: true, mood: "mimic" });
export const GUESS = reply("Mujhe bhi nahi! Chalo guess karte hain.", "मुझे भी नहीं! चलो guess करते हैं।", "I don’t know either! Let’s guess.", { mood: "confused" });
