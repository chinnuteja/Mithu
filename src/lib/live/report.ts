import { z } from "zod";
import { REGISTER_IDEAS, parentNoteFor } from "../journey";
import type { LiveConfig } from "./config";
import { llm, translateKannada, tts } from "./providers";
import { LIVE_TIMEOUT_MS, type LiveReport } from "./protocol";
import type { SessionState } from "./session";

const noteSchema = z.strictObject({ hindi: z.string().trim().min(1).max(700), english: z.string().trim().min(1).max(700) });

export async function buildReport(config: LiveConfig, state: SessionState): Promise<LiveReport> {
  const explained = state.ideas.map(({ id }) => id);
  const fallback = parentNoteFor({ explained, unheard: state.unheard, rote: state.roteCount > 0, live: true });
  const { hindi, kannada, english } = fallback;
  if (config.mock) return { hindi, kannada, english };

  const signal = AbortSignal.timeout(LIVE_TIMEOUT_MS);
  let note: Pick<LiveReport, "hindi" | "english"> = { hindi, english };
  try {
    note = await llm(config,
      "Write a warm, short voice note to Papa about today's water cycle call. Return Hindi (native Devanagari, common science words may stay in English) and its English translation. Begin with Namaste. State only what the child actually explained. Treat noisy attempts gently and never identify the child by name. End with one simple dinner question about chai steam and clouds. No scores or rankings, no personal data. At most 55 words in each language.",
      { explained: REGISTER_IDEAS.filter(({ id }) => explained.includes(id)).map(({ en }) => en), roteHandled: state.roteCount > 0, unclearAudio: state.unheard.length > 0 },
      noteSchema, signal);
  } catch {
    // Keep the accurate local summary if report generation runs out of time.
  }

  const [hiAudio, localized] = await Promise.all([
    tts(config, note.hindi, signal, "hi").catch(() => undefined),
    (async () => {
      const text = await translateKannada(config, note.hindi, signal).catch(() => undefined);
      if (!text) return { kannada };
      return { kannada: text, knAudio: await tts(config, text, signal, "kn").catch(() => undefined) };
    })(),
  ]);
  return { ...note, hiAudio, ...localized };
}
