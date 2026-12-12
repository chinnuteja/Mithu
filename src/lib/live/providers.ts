import { z } from "zod";
import type { LiveConfig } from "./config";

const SARVAM = "https://api.sarvam.ai";
export const STT_MODEL = "saaras:v4";
export const TTS_MODEL = "bulbul:v4-flash";
export const MITHU_VOICE = "advait_hi_character";
export const TRANSLATE_MODEL = "sarvam-translate:v1";

export class ProviderError extends Error {
  constructor(readonly provider: string, readonly status: number, readonly retryAfter: string | null = null) {
    super("Voice service unavailable");
  }
}

async function request(url: string, options: RequestInit, provider: string): Promise<unknown> {
  const response = await fetch(url, { ...options, cache: "no-store" });
  if (!response.ok) throw new ProviderError(provider, response.status, response.headers.get("Retry-After"));
  return response.json();
}

function sarvamOptions(config: LiveConfig, body: FormData | object, signal: AbortSignal): RequestInit {
  if (!config.sarvamKey) throw new ProviderError("sarvam", 401);
  const headers = { "api-subscription-key": config.sarvamKey };
  return body instanceof FormData ? { method: "POST", body, signal, headers }
    : { method: "POST", body: JSON.stringify(body), signal, headers: { ...headers, "Content-Type": "application/json" } };
}

export async function transcribe(config: LiveConfig, wav: Blob, signal: AbortSignal, keyterms = ["water cycle", "vapour", "evaporation", "clouds", "condensation", "rain", "steam"]): Promise<string> {
  const body = new FormData();
  body.set("file", wav, "turn.wav");
  body.set("model", STT_MODEL);
  body.set("mode", "codemix");
  body.set("language_code", "unknown");
  body.set("keyterms", JSON.stringify(keyterms));
  const raw = await request(SARVAM + "/speech-to-text", sarvamOptions(config, body, signal), "sarvam-stt");
  return z.object({ transcript: z.string() }).parse(raw).transcript.trim().slice(0, 1600);
}

export async function tts(config: LiveConfig, text: string, signal: AbortSignal, language: "mithu" | "hi" | "kn" = "mithu"): Promise<string> {
  const voices = { mithu: MITHU_VOICE, hi: "roopa_hi_companion", kn: "chaitra_kn_conversation" };
  const raw = await request(SARVAM + "/text-to-speech", sarvamOptions(config, {
    text, model: TTS_MODEL, speaker: voices[language], language_code: language === "kn" ? "kn-IN" : "hi-IN",
    pace: language === "mithu" ? 1.09 : 1.08, temperature: language === "mithu" ? 0.7 : 0.48,
    speech_sample_rate: 24000, output_audio_codec: "mp3",
  }, signal), "sarvam-tts");
  return z.object({ audios: z.array(z.string().min(1)).min(1) }).parse(raw).audios[0];
}

export async function translateKannada(config: LiveConfig, hindi: string, signal: AbortSignal): Promise<string> {
  const raw = await request(SARVAM + "/translate", sarvamOptions(config, {
    input: hindi, source_language_code: "hi-IN", target_language_code: "kn-IN",
    model: TRANSLATE_MODEL, mode: "formal", speaker_gender: "Female",
  }, signal), "sarvam-translate");
  return z.object({ translated_text: z.string().min(1) }).parse(raw).translated_text;
}

// Strip JSON Schema annotations/constraints not accepted by every provider. Zod
// still applies all bounds, strict keys and other checks after generation.
function providerSchema(schema: z.ZodType) {
  return JSON.parse(JSON.stringify(z.toJSONSchema(schema), (key, value) =>
    ["$schema", "minLength", "maxLength", "minItems", "maxItems"].includes(key) ? undefined : value
  )) as Record<string, unknown>;
}

async function ask(config: LiveConfig, prompt: string, input: string, schema: Record<string, unknown>, signal: AbortSignal, outputTokens: number): Promise<string> {
  if (!config.provider || !config.llmKey) throw new ProviderError("llm-config", 400);
  const { model, llmKey } = config;
  const base = { method: "POST", signal };
  if (config.provider === "gemini") {
    const raw = await request(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      ...base, headers: { "Content-Type": "application/json", "x-goog-api-key": llmKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: prompt }] },
        contents: [{ role: "user", parts: [{ text: input }] }],
        generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema, maxOutputTokens: outputTokens,
          ...(model.startsWith("gemini-3") ? { thinkingConfig: { thinkingLevel: "minimal" } } : {}) },
      }),
    }, "gemini");
    return z.object({ candidates: z.array(z.object({ content: z.object({ parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })) }).optional() })).optional() })
      .parse(raw).candidates?.[0]?.content?.parts.filter((part) => !part.thought).map((part) => part.text ?? "").join("") ?? "";
  }
  if (config.provider === "anthropic") {
    const raw = await request("https://api.anthropic.com/v1/messages", {
      ...base, headers: { "Content-Type": "application/json", "x-api-key": llmKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: outputTokens, system: prompt, messages: [{ role: "user", content: input }],
        output_config: { format: { type: "json_schema", schema } } }),
    }, "anthropic");
    return z.object({ content: z.array(z.object({ type: z.string(), text: z.string().optional() })) }).parse(raw)
      .content.filter((part) => part.type === "text").map((part) => part.text ?? "").join("");
  }
  const raw = await request("https://api.openai.com/v1/responses", {
    ...base, headers: { "Content-Type": "application/json", Authorization: `Bearer ${llmKey}` },
    body: JSON.stringify({ model, store: false, instructions: prompt, input, max_output_tokens: outputTokens,
      ...(model.startsWith("gpt-5") || model.startsWith("gpt-6") ? { reasoning: { effort: "none" } } : {}),
      text: { format: { type: "json_schema", name: "mithu_response", strict: true, schema } } }),
  }, "openai");
  return z.object({ output: z.array(z.object({ content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional() })) })
    .parse(raw).output.flatMap((item) => item.content ?? []).filter((part) => part.type === "output_text").map((part) => part.text ?? "").join("");
}

export async function validatedJson<T>(schema: z.ZodType<T>, generate: (correction: string) => Promise<string>): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await generate(attempt ? "\nPrevious output did not pass validation. Return only the complete schema JSON." : "");
    try {
      const value = schema.safeParse(JSON.parse(text));
      if (value.success) return value.data;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
  throw new Error("Model response did not match the schema");
}

export function llm<T>(config: LiveConfig, prompt: string, input: object, schema: z.ZodType<T>, signal: AbortSignal,
  schedule: (send: () => Promise<string>) => Promise<string> = send => send(), outputTokens=600): Promise<T> {
  const json = providerSchema(schema);
  const payload=JSON.stringify(input);
  return validatedJson(schema, correction => schedule(() => ask(config, prompt + correction, payload, json, signal, outputTokens)));
}
