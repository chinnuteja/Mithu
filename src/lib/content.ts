import chapterJson from "../data/chapter.json";
import demoCallJson from "../data/demoCall.json";
import type { Chapter, DemoCall } from "./types";

// JSON imports are widened to `string`; the shapes are checked by the timeline tests.
export const chapter = chapterJson as Chapter;
export const demoCall = demoCallJson as DemoCall;
