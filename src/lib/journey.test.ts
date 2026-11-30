import { describe, expect, it } from "vitest";
import demoJson from "../data/demoCall.json";
import { checkIns, DEFAULT_RESULT, ideaCounts, parentNoteFor, parseCallResult, registerFor, resultFromCall, teachingTip } from "./journey";
import { buildTimeline, frameAt, turnStart } from "./timeline";
import type { DemoCall } from "./types";

const call = demoJson as DemoCall;
const timeline = buildTimeline(call.turns, call.gapMs);
const meena = (rows: ReturnType<typeof registerFor>) => rows.find(({ name }) => name === "Meena")!;

describe("the shared journey result", () => {
  it("puts Meena's exact call result in the register, including an unresolved audio issue", () => {
    const early = resultFromCall(timeline, frameAt(timeline, turnStart(timeline, "t6") + 1000));
    const restored = parseCallResult(JSON.stringify(early));
    expect(restored).toEqual(early);
    expect(early.explained).toEqual(["sun", "vapour"]);
    expect(meena(registerFor(restored)).ideas).toEqual(["own", "own", "hear", "later"]);
    const finished = resultFromCall(timeline, frameAt(timeline, timeline.total));
    expect(finished.unheard).toEqual([]);
    expect(meena(registerFor(finished)).ideas).toEqual(["own", "own", "own", "own"]);
  });

  it("builds the parent text from the actual explanation and only uses the recording for its matching script", () => {
    const partial = resultFromCall(timeline, frameAt(timeline, turnStart(timeline, "t5") + 100));
    const note = parentNoteFor(partial);
    expect(note.recorded).toBe(false);
    expect(note.english).toMatch(/explained sun, vapour in her own words/);
    expect(note.hindi).toContain("समझाया: सूरज, भाप");
    expect(note.english).toContain("She recited one textbook line.");
    expect(parentNoteFor(DEFAULT_RESULT)).toMatchObject({ recorded: true, english: expect.stringContaining("all four ideas") });
    expect(parseCallResult("invalid")).toEqual(DEFAULT_RESULT);
  });

  it("picks the weakest idea for the teaching tip without counting unheard attempts as weak", () => {
    const register = registerFor(DEFAULT_RESULT);
    expect(register).toHaveLength(30);
    expect(register.filter(({ ideas }) => ideas)).toHaveLength(26);
    const counts = ideaCounts(register);
    expect(counts.find(({ id }) => id === "clouds")).toMatchObject({ own: 15, later: 11, hear: 0 });
    expect(teachingTip(counts)).toMatchObject({ idea: "clouds", count: 11, en: expect.stringContaining("hot chai") });

    const newCounts = counts.map((count) => count.id === "sun" ? { ...count, later: 13 } : count.id === "rain" ? { ...count, later: 0, hear: 21 } : count);
    expect(teachingTip(newCounts)).toMatchObject({ idea: "sun", count: 13 });
    expect(checkIns(register).find(({ name }) => name === "Fatima")).toMatchObject({ status: "hear", en: "Audio unclear for 2 days" });
  });
});
