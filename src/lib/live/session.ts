import { IDEA_IDS } from "../scene";
import type { IdeaId } from "../types";
import { GREETING, GUESS, NOISE, ROTE_REPLY, MAX_TURNS, reply, type IdeaUpdate, type LiveReply } from "./protocol";
import { isTextbookRote, literalChildLabel, words } from "./roteCheck";

export type SessionState = {
  revision: number;
  turns: number;
  ideas: IdeaUpdate[];
  unheard: IdeaId[];
  askedIdea: IdeaId | null;
  whatIf: IdeaId | null;
  whatIfSeen: IdeaId[];
  whatIfAnswered: number;
  noiseStreak: number;
  noisyCount: number;
  roteCount: number;
  lastRote: boolean;
  ended: boolean;
};

export const newSession = (): SessionState => ({
  revision: 0, turns: 0, ideas: [], unheard: [], askedIdea: "sun", whatIf: null, whatIfSeen: [],
  whatIfAnswered: 0, noiseStreak: 0, noisyCount: 0, roteCount: 0, lastRote: false, ended: false,
});

const PROBES: Record<IdeaId, LiveReply> = {
  sun: reply("Suraj paani ko kya karta hai?", "सूरज पानी को क्या करता है?", "What does the sun do to water?", { mood: "confused" }),
  vapour: reply("Paani upar kaise gaya? Uske pankh the?", "पानी ऊपर कैसे गया? उसके पंख थे?", "How did water get up there? Did it have wings?", { mood: "confused" }),
  clouds: reply("Upar jo bhaap gayi, usse baadal kaise banenge?", "ऊपर जो भाप गई, उससे बादल कैसे बनेंगे?", "How does the vapour up there make clouds?", { mood: "confused" }),
  rain: reply("Badal se baarish kab girti hai?", "बादल से बारिश कब गिरती है?", "When does rain fall from a cloud?", { mood: "confused" }),
};

const WHAT_IF: Record<IdeaId, LiveReply> = {
  sun: reply("Agar suraj na ho, toh baarish hogi kya?", "अगर सूरज ना हो, तो बारिश होगी क्या?", "Would there be rain without the sun?"),
  vapour: reply("Garam chai se jo dhuaan nikalta hai, woh bhi vapour hai kya?", "गरम चाय से जो धुआँ निकलता है, वो भी vapour है क्या?", "Is the steam from hot chai also vapour?"),
  clouds: reply("Thande glass ke bahar boondein kyun aa jaati hain?", "ठंडे glass के बाहर बूँदें क्यों आ जाती हैं?", "Why do drops appear outside a cold glass?"),
  rain: reply("Agar badal mein bahut kam drops hon, toh baarish hogi kya?", "अगर बादल में बहुत कम drops हों, तो बारिश होगी क्या?", "Would it rain if the clouds held very few drops?"),
};

const HINTS: Record<IdeaId, LiveReply> = {
  sun: reply("Dhoop mein rakhi geeli shirt ka kya hota hai?", "धूप में रखी गीली शर्ट का क्या होता है?", "What happens to a wet shirt left in the sun?"),
  vapour: reply("Garam chai ke upar dekho. Kya kuch upar jaata dikhta hai?", "गरम चाय के ऊपर देखो। क्या कुछ ऊपर जाता दिखता है?", "Look above a cup of hot chai. Can you see anything rising?"),
  clouds: reply("Thandi bottle bahar se geeli kyun ho gayi?", "ठंडी बोतल बाहर से गीली क्यों हो गई?", "Why did a cold bottle get wet on the outside?"),
  rain: reply("Badal ki boondein badi ho jaayein, toh kya hoga?", "बादल की बूँदें बड़ी हो जाएँ, तो क्या होगा?", "What might happen if the drops in a cloud got bigger?"),
};

function whatIf(idea: IdeaId): LiveReply {
  return { ...WHAT_IF[idea], phase: "whatif", whatIfIdea: idea, mood: "confused" };
}

const IDEA_NAMES = {
  sun: ["suraj", "सूरज", "sun"],
  vapour: ["bhaap", "भाप", "vapour"],
  clouds: ["baadal", "बादल", "clouds"],
  rain: ["baarish", "बारिश", "rain"],
} as const;

export function closeReply(state: SessionState): LiveReply {
  const names = (language: 0 | 1 | 2) => state.ideas.map(({ id }) => IDEA_NAMES[id][language]).join(", ");
  const changes = { phase: "close", endCall: true, mood: "happy" } as const;
  return state.ideas.length
    ? reply(`Shukriya! Tumne ${names(0)} waali drawings bana di.`, `शुक्रिया! तुमने ${names(1)} वाली drawings बना दीं।`, `Thank you! You drew ${names(2)}.`, changes)
    : reply("Shukriya! Agli baar phir saath mein try karenge.", "शुक्रिया! अगली बार फिर साथ में try करेंगे।", "Thank you! We’ll try together again next time.", changes);
}

function nextIdea(state: SessionState, skip?: IdeaId | null): IdeaId {
  const after = skip ? IDEA_IDS.indexOf(skip) + 1 : 0;
  const order = [...IDEA_IDS.slice(after), ...IDEA_IDS.slice(0, after)];
  return order.find((id) => id !== skip && !state.ideas.some((item) => item.id === id)) ?? skip ?? "sun";
}

function nextWhatIf(state: SessionState): IdeaId {
  return IDEA_IDS.find((id) => !state.whatIfSeen.includes(id)) ?? "sun";
}

export type TurnIntent = "start" | "audio" | "empty" | "finish";

function doesNotKnow(transcript: string) {
  return /^(?:(?:मुझे |मुझको )?(?:पता नहीं|नहीं पता)|pata nahi(?:n)?|(?:mujhe |mujhko )?nahi(?:n)? pata|i don.?t know|idk)[?.!। ]*$/iu.test(transcript);
}

export function needsModel(intent: TurnIntent, transcript: string): boolean {
  return intent === "audio" && words(transcript).length >= 3 && !doesNotKnow(transcript) && !isTextbookRote(transcript);
}

export function transition(state: SessionState, intent: TurnIntent, transcript: string, suggested?: LiveReply) {
  if (intent === "start") return { state, response: GREETING, erase: null };
  const next: SessionState = { ...state, revision: state.revision + 1, turns: state.turns + Number(intent !== "finish") };
  let response: LiveReply;
  let erase: IdeaId | null = null;
  const noKnowledge = doesNotKnow(transcript);
  const unclear = intent === "audio" && !noKnowledge && (words(transcript).length < 3 || suggested?.audioQuality === "bad");
  const rote = intent === "audio" && !unclear && (isTextbookRote(transcript) || suggested?.isRote);

  if (intent === "finish") {
    erase = next.whatIf;
    next.whatIf = null;
    response = closeReply(next);
  } else if (intent === "empty") {
    const hint = HINTS[state.whatIf ?? state.askedIdea ?? nextIdea(state)];
    response = state.whatIf ? { ...hint, phase: "whatif", whatIfIdea: state.whatIf, mood: "confused" } : hint;
  } else if (unclear) {
    next.noisyCount++;
    next.noiseStreak++;
    if (state.askedIdea && !state.ideas.some(({ id }) => id === state.askedIdea) && !state.unheard.includes(state.askedIdea)) {
      next.unheard = [...state.unheard, state.askedIdea];
    }
    if (next.noiseStreak < 2) response = NOISE;
    else {
      next.noiseStreak = 0;
      next.askedIdea = nextIdea(next, state.askedIdea);
      erase = next.whatIf;
      next.whatIf = null;
      response = { ...PROBES[next.askedIdea], audioQuality: "bad" };
    }
  } else if (rote) {
    next.noiseStreak = 0;
    next.roteCount++;
    next.lastRote = true;
    // A second recitation still gets the echo, followed by a new what-if.
    response = state.lastRote && state.whatIfSeen.length < 2
      ? { ...whatIf(nextWhatIf(next)), isRote: true, mood: "mimic" }
      : ROTE_REPLY;
  } else {
    next.noiseStreak = 0;
    next.lastRote = false;
    const ideas = [...state.ideas];
    const additions: IdeaUpdate[] = [];
    for (const update of suggested?.ideaUpdates ?? []) {
      const label = literalChildLabel(update.childLabel, transcript);
      if (!label || ideas.some(({ id }) => id === update.id)) continue;
      const awarded = { id: update.id, childLabel: label };
      ideas.push(awarded);
      additions.push(awarded);
    }
    next.ideas = ideas;
    next.unheard = state.unheard.filter((id) => !ideas.some((idea) => idea.id === id));
    if (state.whatIf) {
      erase = state.whatIf;
      next.whatIf = null;
      if (!noKnowledge) next.whatIfAnswered++;
    }
    const canAskWhatIf = ideas.length >= 3 && next.whatIfSeen.length < 2;
    const shouldAskWhatIf = canAskWhatIf && (next.whatIfSeen.length === 0 || suggested?.phase === "whatif" || ideas.length === 4 && next.whatIfAnswered === 1);
    if (next.whatIfAnswered > 0 && (ideas.length === 4 || suggested?.endCall) && !shouldAskWhatIf) response = closeReply(next);
    else if (shouldAskWhatIf) {
      const choice = suggested?.whatIfIdea;
      response = whatIf(choice && !next.whatIfSeen.includes(choice) ? choice : nextWhatIf(next));
    } else if (noKnowledge) {
      const guess = PROBES[state.askedIdea ?? nextIdea(next)];
      response = { ...GUESS,
        caption: `Mujhe bhi nahi, chalo guess karte hain! ${guess.caption.split("?")[0]}?`,
        say: `मुझे भी नहीं, चलो guess करते हैं! ${guess.say.split("?")[0]}?`,
        english: `I don’t know either, let’s guess! ${guess.english.split("?")[0]}?`,
      };
    } else {
      next.askedIdea = nextIdea(next);
      // The provider's child-facing reply stays useful for key-word clarification and off-topic redirection.
      response = suggested && suggested.phase === "probe" && !suggested.endCall ? suggested : PROBES[next.askedIdea];
    }
    response = { ...response, ideaUpdates: additions, isRote: false };
  }

  if (response.whatIfIdea) {
    const idea = response.whatIfIdea;
    next.whatIf = idea;
    next.askedIdea = idea;
    if (!state.whatIfSeen.includes(idea)) next.whatIfSeen = [...next.whatIfSeen, idea];
  }
  if (next.turns >= MAX_TURNS && !response.endCall) {
    erase = next.whatIf ?? erase;
    next.whatIf = null;
    response = { ...closeReply(next), ideaUpdates: response.ideaUpdates };
  }
  next.ended = response.endCall;
  return { state: next, response, erase };
}
