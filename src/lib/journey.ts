import students from "../data/students.json";
import report from "../data/parentNote.json";
import { sceneAt } from "./scene";
import type { Frame, Timeline } from "./timeline";
import type { IdeaId } from "./types";

export const REGISTER_IDEAS = [
  { id: "sun", en: "Sun", hi: "सूरज", kn: "ಸೂರ್ಯ", how: "एक धूप वाला और एक छाँव वाला कटोरा दिखाइए।", activity: "compare a bowl in sunlight with one in shade" },
  { id: "vapour", en: "Vapour", hi: "भाप", kn: "ನೀರಾವಿ", how: "गीले कपड़े को सूखते हुए दिखाइए।", activity: "show how a wet cloth dries" },
  { id: "clouds", en: "Clouds", hi: "बादल", kn: "ಮೋಡ", how: "गरम चाय के ऊपर ठंडी प्लेट रखकर बूँदें दिखाइए।", activity: "hold a cool plate above hot chai and show the drops" },
  { id: "rain", en: "Rain", hi: "बारिश", kn: "ಮಳೆ", how: "प्लेट पर बूँदों को जुड़कर गिरते हुए दिखाइए।", activity: "show how drops join and fall from a plate" },
] as const;

export type IdeaMark = "own" | "later" | "hear";
const ILLUSTRATIONS = ["goldStarSun", "chaiGlass", "chaiSteam", "shabash"] as const;
type Illustrations = Record<(typeof ILLUSTRATIONS)[number], boolean>;
export type CallResult = {
  explained: IdeaId[]; unheard: IdeaId[]; rote: boolean; illustrations?: Illustrations;
  live?: boolean; reportId?: string; labels?: Partial<Record<IdeaId, string>>;
};
export type Student = {
  roll: number;
  name: string;
  ideas: IdeaMark[] | null;
  followUp?: { idea: IdeaId; status: "later" | "hear"; days: number };
};

export const DEFAULT_RESULT: CallResult = { explained: REGISTER_IDEAS.map(({ id }) => id), unheard: [], rote: true };
export const STUDENTS = students as Student[];

export function resultFromCall(timeline: Timeline, frame: Frame): CallResult {
  const heardTurns = timeline.turns.slice(0, frame.index + 1).filter((_, i) => timeline.starts[i] < frame.time);
  const explained = [...frame.earned];
  const unheard = [...new Set(heardTurns.flatMap((turn) => turn.unheardIdea && !explained.includes(turn.unheardIdea) ? [turn.unheardIdea] : []))];
  const { since } = sceneAt(timeline, frame.time);
  const illustrations = Object.fromEntries(ILLUSTRATIONS.map((id) => [id, since[id] !== null])) as Illustrations;
  return { explained, unheard, rote: heardTurns.some((turn) => turn.effect === "mimic"), illustrations };
}

export function parseCallResult(raw: string): CallResult {
  try {
    const stored: Partial<CallResult> | null = JSON.parse(raw);
    if (!stored || !Array.isArray(stored.explained) || !Array.isArray(stored.unheard) || typeof stored.rote !== "boolean") return DEFAULT_RESULT;
    const { explained, unheard, rote, illustrations, live, reportId, labels } = stored;
    return {
      explained: REGISTER_IDEAS.map(({ id }) => id).filter((id) => explained.includes(id)),
      unheard: REGISTER_IDEAS.map(({ id }) => id).filter((id) => unheard.includes(id) && !explained.includes(id)),
      rote,
      illustrations: illustrations
        ? Object.fromEntries(ILLUSTRATIONS.map((id) => [id, illustrations[id] === true])) as Illustrations
        : undefined,
      ...(live === true ? {
        live: true,
        reportId: typeof reportId === "string" && /^[0-9a-f-]{36}$/i.test(reportId) ? reportId : undefined,
        labels: Object.fromEntries(REGISTER_IDEAS.flatMap(({ id }) =>
          explained.includes(id) && typeof labels?.[id] === "string" ? [[id, labels[id].slice(0, 65)]] : [])),
      } : {}),
    };
  } catch {
    return DEFAULT_RESULT;
  }
}

export function registerFor(result: CallResult): Student[] {
  const ideas = REGISTER_IDEAS.map<IdeaMark>(({ id }) => result.explained.includes(id) ? "own" : result.unheard.includes(id) ? "hear" : "later");
  if (result.live) return [...STUDENTS, { roll: STUDENTS.length + 1, name: "You (live)", ideas }];
  return STUDENTS.map((student) => student.name === "Meena" ? {
    ...student,
    ideas,
  } : student);
}

export function ideaCounts(register: readonly Student[]) {
  return REGISTER_IDEAS.map((idea, index) => {
    const counts = { own: 0, later: 0, hear: 0 };
    for (const row of register) if (row.ideas) counts[row.ideas[index]]++;
    return { ...idea, ...counts };
  });
}

export function teachingTip(counts: ReturnType<typeof ideaCounts>) {
  // Only audible attempts can identify a teaching gap.
  const gap = counts.reduce((weakest, idea) => idea.later > weakest.later ? idea : weakest);
  return {
    idea: gap.id,
    count: gap.later,
    hi: gap.later ? `कल क्लास में ${gap.how} ${gap.later} बच्चों को ${gap.hi} वाला विचार अभी समझाना है।` : "कल बच्चों से जलचक्र किसी दोस्त को समझाने को कहिए।",
    en: gap.later ? `In class tomorrow, ${gap.activity}. ${gap.later} children still need help with ${gap.en.toLowerCase()}.` : "Tomorrow, ask the children to explain the water cycle to a friend.",
  };
}

export function checkIns(register: readonly Student[]) {
  return register.flatMap((student) => {
    const followUp = student.followUp;
    if (!followUp || followUp.days < 2) return [];
    const ideaIndex = REGISTER_IDEAS.findIndex(({ id }) => id === followUp.idea);
    if (student.ideas?.[ideaIndex] !== followUp.status) return [];
    const { hi, en } = REGISTER_IDEAS[ideaIndex];
    return [{
      name: student.name,
      hi: followUp.status === "hear" ? `${followUp.days} दिन से आवाज़ साफ़ नहीं आई` : `${hi} वाला विचार अभी बाकी है (${followUp.days} दिन से)`,
      en: followUp.status === "hear" ? `Audio unclear for ${followUp.days} days` : `Still working on ${en.toLowerCase()} for ${followUp.days} days`,
      status: followUp.status,
    }];
  }).slice(0, 5);
}

export function parentNoteFor(result: CallResult) {
  if (!result.live && result.explained.length === REGISTER_IDEAS.length && result.rote) {
    return { hindi: report.hindi, kannada: report.kannada, english: report.english, recorded: true };
  }

  const ideas = REGISTER_IDEAS.filter(({ id }) => result.explained.includes(id));
  const ideasHi = ideas.length ? `उसने अपने शब्दों में समझाया: ${ideas.map(({ hi }) => hi).join(", ")}।` : "आज कोई बात अपने शब्दों में पूरी तरह समझाने का मौका नहीं मिला।";
  const ideasKn = ideas.length ? `ತನ್ನ ಮಾತುಗಳಲ್ಲಿ ಅವಳು ವಿವರಿಸಿದ್ದು: ${ideas.map(({ kn }) => kn).join(", ")}.` : "ಇಂದು ಅವಳಿಗೆ ತನ್ನ ಮಾತುಗಳಲ್ಲಿ ಯಾವುದೇ ವಿಷಯವನ್ನು ಪೂರ್ತಿಯಾಗಿ ವಿವರಿಸಲು ಅವಕಾಶ ಸಿಗಲಿಲ್ಲ.";
  const ideasEn = ideas.length ? `She explained ${ideas.map(({ en }) => en.toLowerCase()).join(", ")} in her own words.` : "She didn't finish explaining an idea in her own words today.";
  const roteHi = result.rote ? " एक बार उसने किताब की लाइन रट के बोली।" : "";
  const roteKn = result.rote ? " ಒಮ್ಮೆ ಅವಳು ಪುಸ್ತಕದ ಸಾಲನ್ನು ಕಂಠಪಾಠ ಮಾಡಿ ಹೇಳಿದಳು." : "";
  const roteEn = result.rote ? " She recited one textbook line." : "";
  const noiseHi = result.unheard.length ? " कुछ देर उसकी आवाज़ साफ़ नहीं आई।" : "";
  const noiseKn = result.unheard.length ? " ಸ್ವಲ್ಪ ಹೊತ್ತು ಅವಳ ಧ್ವನಿ ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ." : "";
  const noiseEn = result.unheard.length ? " Part of the call was hard to hear." : "";

  return {
    hindi: `नमस्ते! आज मैंने ${result.live ? "आपके बच्चे" : "मीना"} से water cycle पर बात की। ${ideasHi}${roteHi}${noiseHi} आज खाने पर उससे पूछिए: चाय की भाप और बादल में क्या रिश्ता है?`,
    kannada: `ನಮಸ್ಕಾರ! ಇಂದು ನಾನು ${result.live ? "ನಿಮ್ಮ ಮಗುವಿನ" : "ಮೀನಾಳ"} ಜೊತೆ ಜಲಚಕ್ರದ ಬಗ್ಗೆ ಮಾತನಾಡಿದೆ. ${ideasKn}${roteKn}${noiseKn} ಇಂದು ಊಟದ ಸಮಯದಲ್ಲಿ ಅವಳನ್ನು ಕೇಳಿ: ಚಹಾದ ಹಬೆಗೂ ಮೋಡಕ್ಕೂ ಏನು ಸಂಬಂಧ?`,
    english: `Hello! ${result.live ? "Your child" : "Meena"} and I talked about the water cycle today. ${ideasEn}${roteEn}${noiseEn} At dinner, ask ${result.live ? "them" : "her"}: what do steam from chai and clouds have in common?`,
    recorded: false,
  };
}
