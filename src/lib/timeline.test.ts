import { describe, expect, it } from "vitest";
import chapterJson from "../data/chapter.json";
import demoCallJson from "../data/demoCall.json";
import { buildTimeline, frameAt, summarize, turnStart, formatClock } from "./timeline";
import { SCENE_EFFECTS } from "./scene";
import { callReducer, initialCallState, isEnded, type CallState } from "./useCallTimeline";
import type { Chapter, DemoCall } from "./types";

const call = demoCallJson as DemoCall;
const chapter = chapterJson as Chapter;
const tl = buildTimeline(call.turns, call.gapMs);

describe("demo data", () => {
  it("has well-formed turns that reference real ideas", () => {
    const ideaIds = new Set(chapter.ideas.map((i) => i.id));
    expect(call.turns).toHaveLength(15);
    for (const t of call.turns) {
      expect(["mithu", "child"]).toContain(t.speaker);
      expect(["none", "mimic", "noisy", "confused", "happy"]).toContain(t.effect);
      expect(t.durationMs).toBeGreaterThanOrEqual(1800);
      t.featherUpdates.forEach((id) => expect(ideaIds.has(id)).toBe(true));
      if (t.judgeNote) {
        expect(t.judgeNote.split(/\s+/).length).toBeLessThan(8);
        expect(t.noteAnchor).toBeTruthy();
      }
      for (const fx of t.sceneEffects ?? []) {
        expect(SCENE_EFFECTS).toContain(fx.type);
        expect(fx.at).toBeGreaterThanOrEqual(0);
        expect(fx.at).toBeLessThanOrEqual(1);
      }
    }
    expect(call.turns.some((t) => t.id === call.skipToTurnId)).toBe(true);
    expect(chapter.whatIfQuestions).toHaveLength(4);
  });

  it("runs about 90 seconds", () => {
    expect(tl.total).toBeGreaterThan(75_000);
    expect(tl.total).toBeLessThan(100_000);
  });
});

describe("frameAt", () => {
  it("starts with Mithu talking and nothing earned", () => {
    const f = frameAt(tl, 0);
    expect(f.turn.id).toBe("t1");
    expect(f.mood).toBe("talking");
    expect(f.mithuTalking).toBe(true);
    expect(f.earned).toEqual([]);
    expect(f.notes).toEqual([]);
  });

  it("earns sun + vapour exactly when the child finishes turn 4", () => {
    const i = tl.turns.findIndex((t) => t.id === "t4");
    const end = tl.starts[i] + tl.durations[i];
    expect(frameAt(tl, end - 1).earned).toEqual([]);
    const f = frameAt(tl, end);
    expect(f.earned).toEqual(["sun", "vapour"]);
    expect(f.mood).toBe("happy");
  });

  it("shows mimic then confused inside the parroting turn", () => {
    const s = turnStart(tl, "t3");
    expect(frameAt(tl, s + 200).mood).toBe("mimic");
    const i = tl.turns.findIndex((t) => t.id === "t3");
    expect(frameAt(tl, s + tl.durations[i] - 100).mood).toBe("confused");
  });

  it("listens while the child speaks", () => {
    expect(frameAt(tl, turnStart(tl, "t2") + 100).mood).toBe("listening");
  });

  it("clamps out-of-range times and finishes with all four feathers", () => {
    const f = frameAt(tl, 10 ** 9);
    expect(f.finished).toBe(true);
    expect(f.speaking).toBe(false);
    expect(f.earned.sort()).toEqual(["clouds", "rain", "sun", "vapour"]);
    expect(frameAt(tl, -50).time).toBe(0);
    expect(frameAt(tl, Number.NaN).time).toBe(0);
  });

  it("is a pure function of time (seeking back un-earns feathers)", () => {
    const late = frameAt(tl, tl.total);
    const early = frameAt(tl, turnStart(tl, "t2"));
    expect(late.notes.length).toBe(6);
    expect(early.earned).toEqual([]);
    expect(early.notes).toEqual([]);
    expect(frameAt(tl, 30_000)).toEqual(frameAt(tl, 30_000));
  });
});

describe("summarize", () => {
  it("reports the full-call summary", () => {
    expect(summarize(tl, frameAt(tl, tl.total), 4)).toEqual({ explained: 4, totalIdeas: 4, roteCaught: 1, noisyHandled: 1 });
  });
  it("only counts what happened before a hang-up", () => {
    expect(summarize(tl, frameAt(tl, turnStart(tl, "t2")), 4)).toEqual({ explained: 0, totalIdeas: 4, roteCaught: 0, noisyHandled: 0 });
  });
});

describe("callReducer", () => {
  const total = tl.total;
  const playing: CallState = { ...initialCallState, playing: true };

  it("ticks with speed and stops at the end", () => {
    let s = callReducer({ ...playing, speed: 1.5 }, { type: "tick", dt: 100, total });
    expect(s.elapsed).toBe(150);
    s = callReducer({ ...s, elapsed: total - 10 }, { type: "tick", dt: 100, total });
    expect(s.elapsed).toBe(total);
    expect(s.playing).toBe(false);
    expect(isEnded(s, total)).toBe(true);
  });

  it("does not tick while paused or hung up", () => {
    expect(callReducer(initialCallState, { type: "tick", dt: 100, total }).elapsed).toBe(0);
    const hung = callReducer(playing, { type: "hangUp" });
    expect(callReducer(hung, { type: "tick", dt: 100, total }).elapsed).toBe(0);
    expect(isEnded(hung, total)).toBe(true);
  });

  it("seek clears hang-up, clamps, and resumes an ended call", () => {
    const hung = callReducer({ ...playing, elapsed: 5000 }, { type: "hangUp" });
    const s = callReducer(hung, { type: "seek", to: -100, total });
    expect(s).toMatchObject({ elapsed: 0, hungUp: false, playing: true, seekVersion: 1 });
  });

  it("seek keeps a paused call paused", () => {
    const s = callReducer({ ...initialCallState, elapsed: 3000 }, { type: "seek", to: 9000, total });
    expect(s).toMatchObject({ elapsed: 9000, playing: false });
  });

  it("play on a finished call restarts it", () => {
    const s = callReducer({ ...initialCallState, elapsed: total }, { type: "play", total });
    expect(s).toMatchObject({ elapsed: 0, playing: true });
  });

  it("restart always resets", () => {
    const s = callReducer({ ...playing, elapsed: 4000, hungUp: true, speed: 1.5 }, { type: "restart" });
    expect(s).toMatchObject({ elapsed: 0, hungUp: false, playing: true, speed: 1.5 });
  });
});

it("formats the call clock", () => {
  expect(formatClock(0)).toBe("00:00");
  expect(formatClock(85_400)).toBe("01:25");
});
