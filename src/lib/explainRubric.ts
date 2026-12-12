import {z} from "zod";
import shop from "../../content/packs/guava-shop/pack.json" with {type:"json"};
import spoon from "../../content/packs/magic-spoon/pack.json" with {type:"json"};
import type {Scene} from "./propBox.ts";

export const LIVE_EXPLANATION_DEADLINE_MS=75_000;

export const ideaIds=["move-coin","exact-change","notice-excess","change-temperature","notice-droplets","fair-comparison"] as const;
export const ideaIdSchema=z.enum(ideaIds);
export type IdeaId=z.infer<typeof ideaIdSchema>;
export const misconceptionSchema=z.enum(["wrong-direction","return-whole-note","add-price","keep-too-much","leaky-spoon","heat-makes-drops","different-conditions"]);
export type Misconception=z.infer<typeof misconceptionSchema>;

const ideas={stall:shop.ideas,water:spoon.ideas};
export const ideaOwners:Record<IdeaId,Scene>={
  "move-coin":"stall","exact-change":"stall","notice-excess":"stall",
  "change-temperature":"water","notice-droplets":"water","fair-comparison":"water",
};
export const focusIdea={stall:"exact-change",water:"notice-droplets"} as const;
export const misconceptions:Record<IdeaId,Partial<Record<Misconception,string>>>={
  "move-coin":{"wrong-direction":"A coin moved to the customer still counts as being in the till."},
  "exact-change":{"return-whole-note":"Hand back the whole note as change without keeping the price.","add-price":"Add the price to the note to find change."},
  "notice-excess":{"keep-too-much":"If the hand already has too much, give another coin."},
  "change-temperature":{"different-conditions":"Change the surroundings as well as the temperature."},
  "notice-droplets":{"leaky-spoon":"The cold spoon or bottle leaked and made the drops.","heat-makes-drops":"Only the warm spoon gets drops because the heat makes the water."},
  "fair-comparison":{"different-conditions":"It is fair to change the air or waiting time for one spoon."},
};
export function rubricFor(scene:Scene,id:IdeaId) {
  return ideas[scene].find(idea=>idea.id===id);
}

export const explanationSchema=z.strictObject({
  label:z.enum(["said","not yet","couldn't judge"]),
  mask:z.int().min(0).max(3),
  misconception:misconceptionSchema.nullable(),
});
export type Explanation=z.infer<typeof explanationSchema>;
export const couldNotJudge:Explanation={label:"couldn't judge",mask:0,misconception:null};

export function combineExplanation(first:Explanation|undefined,second:Explanation):Explanation {
  if(!first||second.label==="said"||second.misconception)return second;
  if(second.label==="couldn't judge")return first;
  if(first.misconception)return second;
  const mask=first.mask|second.mask;
  return {label:mask===3?"said":"not yet",mask,misconception:null};
}
