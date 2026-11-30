import { describe, expect, it } from "vitest";
import chapterJson from "../data/chapter.json";
import demoCallJson from "../data/demoCall.json";
import { buildTimeline, featherTime, turnStart } from "./timeline";
import {
  DIAGRAM_FOCUS_MS,
  ERASE_MS,
  RIP_MS,
  SCENE_EFFECTS,
  effectTimes,
  focusPage,
  inkOpacity,
  sceneAt,
  stripState,
  sunCover,
} from "./scene";
import type { Chapter, DemoCall } from "./types";

const call = demoCallJson as DemoCall;
const chapter = chapterJson as Chapter;
const tl = buildTimeline(call.turns, call.gapMs);
const idx = (id: string) => tl.turns.findIndex((t) => t.id === id);
const at = (id: string, fraction: number) => tl.starts[idx(id)] + tl.durations[idx(id)] * fraction;
const words = (s: string) => s.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);

describe("scene data", () => {
  it("labels every idea with the child's own words, in order, from the turn that explains it", () => {
    expect(call.ideas.map((i) => i.id).sort()).toEqual(chapter.ideas.map((i) => i.id).sort());
    for (const { id, childLabel } of call.ideas) {
      const turn = call.turns.find((t) => t.featherUpdates.includes(id));
      expect(turn?.speaker).toBe("child");
      // Every label word appears in the child's line, in the same order.
      const line = words(turn!.hinglish);
      let pos = 0;
      for (const w of words(childLabel)) {
        pos = line.indexOf(w, pos);
        expect(pos, `"${w}" from "${childLabel}"`).toBeGreaterThanOrEqual(0);
        pos++;
      }
    }
  });

  it("fires every effect exactly once, in story order", () => {
    const times = effectTimes(tl);
    expect(times.map((e) => e.type).sort()).toEqual([...SCENE_EFFECTS].sort());
    const order = times.map((e) => e.type);
    expect(order.indexOf("roteStrip")).toBeLessThan(order.indexOf("roteStamp"));
    expect(order.indexOf("roteStamp")).toBeLessThan(order.indexOf("roteRip"));
    expect(order.indexOf("sunScribble")).toBeLessThan(order.indexOf("sunErase"));
    expect(order.at(-1)).toBe("shabash");
  });

  it("has a short opening note", () => {
    expect(call.openingNote).toMatch(/^Watch:/);
  });
});

describe("sceneAt at seek points", () => {
  it("is empty at t=0", () => {
    const s = sceneAt(tl, 0);
    expect(Object.values(s.since).every((v) => v === null)).toBe(true);
    expect(Object.values(s.drawnSince).every((v) => v === null)).toBe(true);
    expect(stripState(s)).toBe("none");
    expect(focusPage(s)).toBe("mithu");
  });

  it("tapes, stamps, rips and clears the rote strip", () => {
    expect(stripState(sceneAt(tl, at("t2", 0.5)))).toBe("taped");
    expect(stripState(sceneAt(tl, at("t3", 0.3)))).toBe("taped");
    const stamp = effectTimes(tl).find((fx) => fx.type === "roteStamp")!.time;
    const rip = effectTimes(tl).find((fx) => fx.type === "roteRip")!.time;
    expect(stripState(sceneAt(tl, (stamp + rip) / 2))).toBe("stamped");
    expect(stripState(sceneAt(tl, rip + 10))).toBe("ripping");
    expect(stripState(sceneAt(tl, rip + RIP_MS + 10))).toBe("gone");
    expect(stripState(sceneAt(tl, turnStart(tl, "t2")))).toBe("none");
  });

  it("draws sun and vapour when the child finishes turn 4, and nothing before", () => {
    const ft = featherTime(tl, idx("t4"));
    const before = sceneAt(tl, ft - 1);
    expect(before.drawnSince.sun).toBeNull();
    const after = sceneAt(tl, ft + 500);
    expect(after.drawnSince.sun).toBe(500);
    expect(after.drawnSince.vapour).toBe(500);
    expect(after.drawnSince.clouds).toBeNull();
    expect(focusPage(after)).toBe("diagram");
    expect(focusPage(sceneAt(tl, ft + DIAGRAM_FOCUS_MS + 10))).toBe("mithu");
  });

  it("splashes the ink blot on the noisy turn and fades it when Mithu asks again", () => {
    expect(inkOpacity(sceneAt(tl, at("t5", 0.5)))).toBe(0);
    expect(inkOpacity(sceneAt(tl, at("t6", 0.5)))).toBe(1);
    expect(inkOpacity(sceneAt(tl, at("t7", 0.3)))).toBe(1);
    expect(inkOpacity(sceneAt(tl, turnStart(tl, "t8")))).toBe(0);
  });

  it("scribbles over the sun on the what-if and erases it when the child answers", () => {
    expect(sunCover(sceneAt(tl, at("t11", 0.5)))).toBe("none");
    expect(sunCover(sceneAt(tl, at("t11", 0.9)))).toBe("scribbled");
    expect(sunCover(sceneAt(tl, at("t12", 0.5)))).toBe("scribbled");
    const erase = at("t12", 0.72);
    expect(sunCover(sceneAt(tl, erase + 100))).toBe("erasing");
    expect(sunCover(sceneAt(tl, erase + ERASE_MS + 10))).toBe("none");
    expect(sceneAt(tl, turnStart(tl, "t13")).since.goldStarSun).not.toBeNull();
    expect(focusPage(sceneAt(tl, at("t11", 0.9)))).toBe("diagram");
  });

  it("ends with the full diagram, chai steam and the shabash stamp", () => {
    const s = sceneAt(tl, tl.total);
    expect(Object.values(s.drawnSince).every((v) => v !== null)).toBe(true);
    expect(s.since.chaiSteam).not.toBeNull();
    expect(s.since.shabash).not.toBeNull();
    expect(stripState(s)).toBe("gone");
    expect(sunCover(s)).toBe("none");
    expect(inkOpacity(s)).toBe(0);
    expect(focusPage(s)).toBe("diagram");
  });

  it("is a pure function of time: seeking back undoes everything", () => {
    const end = sceneAt(tl, tl.total);
    const back = sceneAt(tl, turnStart(tl, "t2"));
    expect(end.since.shabash).not.toBeNull();
    expect(back.since.shabash).toBeNull();
    expect(back.drawnSince.sun).toBeNull();
    expect(sceneAt(tl, 40_000)).toEqual(sceneAt(tl, 40_000));
    expect(sceneAt(tl, Number.NaN)).toEqual(sceneAt(tl, 0));
  });
});
