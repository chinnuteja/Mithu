export const DEFAULT_MODELS = {
  gemini: "gemini-3.5-flash-lite",
  anthropic: "claude-haiku-5-5",
  openai: "gpt-5.6-luna",
} as const;

export function liveConfig() {
  const sarvamKey = process.env.SARVAM_API_KEY?.trim();
  const llmKey = process.env.LLM_API_KEY?.trim();
  const provider = process.env.LLM_PROVIDER?.trim() || "gemini";
  const mock = process.env.NODE_ENV !== "production" && process.env.MOCK_LIVE === "1";
  const configured = Boolean(sarvamKey && llmKey);
  const selected = provider === "gemini" || provider === "anthropic" || provider === "openai" ? provider : null;
  const model = process.env.LLM_MODEL?.trim() || (selected ? DEFAULT_MODELS[selected] : "");
  const limit = Number(process.env.MAX_SESSIONS_PER_DAY ?? 240);
  const dailyLimit = Number.isSafeInteger(limit) && limit >= 1 ? limit : 240;
  return { sarvamKey, llmKey, configured, mock, provider: selected, model, dailyLimit };
}

export type LiveConfig = ReturnType<typeof liveConfig>;

export function theatreCapabilities(config:LiveConfig) {
  // Set each flag only after the selected provider and account have been reviewed for this use.
  const modelAllowed=Boolean(config.llmKey&&config.provider&&config.provider!=="gemini");
  const transcription=Boolean(config.sarvamKey)||config.mock;
  return {
    transcription,
    modelRouting:transcription&&!config.mock&&modelAllowed&&process.env.MITHU_ENABLE_MODEL_ROUTING==="1",
    grading:transcription&&(config.mock||modelAllowed&&process.env.MITHU_ENABLE_MODEL_GRADING==="1"),
    mock:config.mock,
  };
}
