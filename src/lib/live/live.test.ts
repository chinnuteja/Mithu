import { describe, expect, it, vi } from "vitest";
import { ERASE_MS } from "../scene";
import { VoiceDetector } from "./capture";
import { applyLiveTurn, emptyLiveEvents, liveScene } from "./liveScene";
import { mockReply, mockTranscript } from "./mock";
import { TEXTBOOK_LINES } from "./mithuPrompt";
import { MAX_TURNS, NOISE, replySchema, type LiveTurn } from "./protocol";
import { validatedJson } from "./providers";
import { isTextbookRote, literalChildLabel, overlap } from "./roteCheck";
import { needsModel, newSession, transition } from "./session";
import { durationOfWav, encodeWav } from "./wav";

describe("textbook matching", () => {
  it("counts words once, ignores case and punctuation, and forces rote at 60 percent", () => {
    expect(overlap("RAIN rain sun", "Rain, sun, clouds, vapour, water")).toBe(0.4);
    expect(overlap("rain, CLOUDS! sun", "Rain, sun, clouds, vapour, water")).toBe(0.6);
    for (const line of TEXTBOOK_LINES) expect(isTextbookRote(line)).toBe(true);
    const partial = TEXTBOOK_LINES[4].split(" ");
    expect(isTextbookRote(partial.slice(0, Math.ceil(partial.length * 0.6)).join(" "))).toBe(true);
    const turn = transition(newSession(), "audio", TEXTBOOK_LINES[4], mockReply("rain गिरती"));
    expect(turn.response).toMatchObject({ isRote: true, mood: "mimic", ideaUpdates: [] });
    expect(needsModel("audio", TEXTBOOK_LINES[4])).toBe(false);
  });

  it("keeps the exact words of a short, uninterrupted label", () => {
    expect(literalChildLabel("vapour बनकर ऊपर", "फिर Vapour बनकर ऊपर जाता है।")).toBe("Vapour बनकर ऊपर");
    expect(literalChildLabel("vapour ऊपर", "फिर Vapour बनकर ऊपर जाता है।")).toBeNull();
    expect(literalChildLabel("vapour", "फिर Vapour बनकर ऊपर जाता है।")).toBeNull();
  });
});

describe("provider reply validation", () => {
  it("retries invalid JSON or an invalid schema only once", async () => {
    const valid = JSON.stringify(NOISE);
    for (const initial of ["I forgot JSON", JSON.stringify({ ...NOISE, mood: "wrong" })]) {
      const generate = vi.fn().mockResolvedValueOnce(initial).mockResolvedValueOnce(valid);
      await expect(validatedJson(replySchema, generate)).resolves.toEqual(NOISE);
      expect(generate).toHaveBeenCalledTimes(2);
      expect(generate).toHaveBeenLastCalledWith(expect.stringContaining("did not pass validation"));
    }
    const generate = vi.fn().mockResolvedValue(JSON.stringify({ ...NOISE, extra: true }));
    await expect(validatedJson(replySchema, generate)).rejects.toThrow("did not match the schema");
    expect(generate).toHaveBeenCalledTimes(2);
  });
});

describe("live session", () => {
  it("answers 'pata nahi' with encouragement and a question, without credit or a noise penalty", () => {
    for (const hint of ["pata nahi", "पता नहीं।", "I don't know"]) {
      expect(needsModel("audio", hint)).toBe(false);
      const turn = transition(newSession(), "audio", hint);
      expect(turn.response).toMatchObject({ audioQuality: "ok", isRote: false, ideaUpdates: [] });
      expect(turn.response.caption).toMatch(/^Mujhe bhi nahi.+\?$/);
      expect(turn.state.noisyCount).toBe(0);
    }
  });

  it("asks again after unclear audio, then moves on without awarding an idea", () => {
    const first = transition(newSession(), "audio", "");
    expect(first.response).toEqual(NOISE);
    expect(first.state.unheard).toEqual(["sun"]);
    const second = transition(first.state, "audio", "uh");
    expect(second.state).toMatchObject({ ideas: [], noiseStreak: 0, noisyCount: 2, askedIdea: "vapour" });
    expect(second.response).toMatchObject({ audioQuality: "bad", endCall: false, ideaUpdates: [] });
    expect(second.response.caption).toContain("pankh");
  });

  it("opens and clears the what-if drawing, then closes with the actual ideas", () => {
    let state = newSession();
    let events = { ...emptyLiveEvents(), started: 100 };
    for (let i = 0; i < 8; i++) {
      const time = 100 + (i + 1) * 3000;
      const transcript = mockTranscript(state);
      const turn = transition(state, "audio", transcript, mockReply(transcript));
      state = turn.state;
      const response: LiveTurn = {
        id: "test", revision: state.revision, reply: turn.response, transcript, askedIdea: state.askedIdea, eraseWhatIf: turn.erase,
        result: { explained: state.ideas, unheard: state.unheard, roteCount: state.roteCount, noisyCount: state.noisyCount, whatIfSeen: state.whatIfSeen },
      };
      events = applyLiveTurn(events, response, time);
      if (i === 4) {
        expect(state.whatIf).toBe("sun");
        expect(liveScene(events, time).since.sunScribble).toBe(0);
      }
      if (i === 5) {
        expect(state.whatIf).toBeNull();
        expect(liveScene(events, time).whatIf).toEqual({ idea: "sun", erasingSince: 0 });
        expect(liveScene(events, time + ERASE_MS).whatIf).toBeNull();
      }
    }
    expect(state).toMatchObject({ ended: true, whatIf: null, whatIfAnswered: 2, roteCount: 1, noisyCount: 2 });
    expect(state.ideas.map(({ id }) => id)).toEqual(["sun", "vapour", "clouds", "rain"]);
    expect(liveScene(events, 30_000).labels.rain).toBe("rain गिरती है");
  });

  it("ends on the turn limit even if the session is waiting for a reply", () => {
    const last = transition({ ...newSession(), turns: MAX_TURNS - 1, whatIf: "clouds" }, "empty", "");
    expect(last.state).toMatchObject({ ended: true, turns: MAX_TURNS, whatIf: null });
    expect(last.erase).toBe("clouds");
  });
});

describe("mic turn encoding", () => {
  it("ignores clicks and ends a spoken turn after about 1.5 seconds of quiet", () => {
    const rate = 48_000;
    const mic = new VoiceDetector(rate);
    const block = (amplitude: number) => new Float32Array(480).fill(amplitude);
    mic.push(block(0.7), false);
    for (let i = 0; i < 155; i++) expect(mic.push(block(0), false).done).toBe(false);
    for (let i = 0; i < 55; i++) mic.push(block(0.09), false);
    expect(mic.speaking).toBe(true);
    for (let i = 0; i < 149; i++) expect(mic.push(block(0), false).done).toBe(false);
    const end = mic.push(block(0), false);
    expect(end.done).toBe(true);
    expect(durationOfWav(end.wav!)).toBeCloseTo(0.86, 1);
  });

  it("caps the provider upload and rejects the wrong sample rate", () => {
    const wav = encodeWav([new Float32Array(16_000 * 26)], 16_000);
    expect(durationOfWav(wav)).toBe(25);
    new DataView(wav).setUint32(24, 48_000, true);
    expect(durationOfWav(wav)).toBeNull();
  });
});
