import guava from "../../content/packs/guava-shop/pack.json" with {type:"json"};
import spoon from "../../content/packs/magic-spoon/pack.json" with {type:"json"};
import toys from "../../content/packs/talking-toys/pack.json" with {type:"json"};
import waste from "../../content/packs/taking-charge-of-waste/pack.json" with {type:"json"};
import maps from "../../content/packs/maps-and-locations/pack.json" with {type:"json"};
import meeting from "../../content/packs/decision-of-the-panchayat/pack.json" with {type:"json"};
import {packSchema,type ChapterPack} from "./schema.ts";
import type {ChapterId,ShowId} from "./ids.ts";

export const chapterPacks:Record<ChapterId,ChapterPack>={
  "talking-toys":packSchema.parse(toys),
  "taking-charge-of-waste":packSchema.parse(waste),
  "maps-and-locations":packSchema.parse(maps),
  "decision-of-the-panchayat":packSchema.parse(meeting),
};
export const allPacks:Record<ShowId,ChapterPack>={stall:packSchema.parse(guava),water:packSchema.parse(spoon),...chapterPacks};
