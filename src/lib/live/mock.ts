import { TEXTBOOK_LINES } from "./mithuPrompt";
import { reply, type LiveReply } from "./protocol";
import type { SessionState } from "./session";

const scripted = [
  TEXTBOOK_LINES[4],
  "",
  "",
  "सूरज पानी गरम करता है और vapour बनकर ऊपर जाता है।",
  "ठंडी हवा से छोटी बूँदें मिलकर clouds बनाती हैं।",
  "सूरज नहीं तो पानी गरम नहीं होगा और भाप नहीं बनेगी।",
  "जब बूँदें भारी होती हैं तो rain गिरती है।",
  "गरम चाय की भाप ठंडी होकर पानी की बूँदें बन जाती है।",
];

export function mockTranscript(state: SessionState): string {
  return scripted[Math.min(state.turns, scripted.length - 1)];
}

export function mockReply(transcript: string): LiveReply {
  const base = reply("Aur phir kya hota hai?", "और फिर क्या होता है?", "What happens next?", { mood: "confused" });
  if (transcript.includes("vapour बनकर")) return {
    ...base, ideaUpdates: [{ id: "sun", childLabel: "सूरज पानी गरम करता है" }, { id: "vapour", childLabel: "vapour बनकर ऊपर जाता है" }],
  };
  if (transcript.includes("clouds बनाती")) return {
    ...base, ideaUpdates: [{ id: "clouds", childLabel: "बूँदें मिलकर clouds बनाती हैं" }], phase: "whatif", whatIfIdea: "sun",
  };
  if (transcript.includes("rain गिरती")) return {
    ...base, ideaUpdates: [{ id: "rain", childLabel: "rain गिरती है" }], phase: "whatif", whatIfIdea: "vapour",
  };
  return base;
}
