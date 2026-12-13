import {z} from "zod";
import {allPacks} from "../packs/library.ts";
import type {ShowId} from "../packs/ids.ts";

export const LIVE_EXPLANATION_DEADLINE_MS=8_000;
export const LIVE_DIRECTION_DEADLINE_MS=4_000;

export const legacyIdeaIds=["move-coin","exact-change","notice-excess","change-temperature","notice-droplets","fair-comparison"] as const;
export type LegacyIdeaId=typeof legacyIdeaIds[number];
export function isLegacyIdeaId(value:unknown):value is LegacyIdeaId{return legacyIdeaIds.some(id=>id===value);}
export const ideaIds=[...legacyIdeaIds,
  "match-speaker","sequence-talk","choose-consequence","apply-rule","separate-at-source","reduce-reuse",
  "direct-route","count-distance","reach-place","hear-case","choose-fairly","support-verdict"] as const;
export const ideaIdSchema=z.enum(ideaIds);
export type IdeaId=z.infer<typeof ideaIdSchema>;
export function isIdeaId(value:unknown):value is IdeaId{return ideaIdSchema.safeParse(value).success;}
export const misconceptionSchema=z.enum(["wrong-direction","return-whole-note","add-price","keep-too-much","leaky-spoon","heat-makes-drops","different-conditions","toy-speaker","peel-with-paper","upside-map","first-speaker"]);
export type Misconception=z.infer<typeof misconceptionSchema>;

export const ideaOwners=Object.fromEntries(Object.entries(allPacks).flatMap(([id,pack])=>
  pack.ideas.map(idea=>[idea.id,id]))) as Record<IdeaId,ShowId>;
export const focusIdea={stall:"exact-change",water:"notice-droplets"} as const;
export const misconceptions:Record<IdeaId,Partial<Record<Misconception,string>>>={
  "move-coin":{"wrong-direction":"A coin moved to the customer still counts as being in the till."},
  "exact-change":{"return-whole-note":"Hand back the whole note as change without keeping the price.","add-price":"Add the price to the note to find change."},
  "notice-excess":{"keep-too-much":"If the hand already has too much, give another coin."},
  "change-temperature":{"different-conditions":"Change the surroundings as well as the temperature."},
  "notice-droplets":{"leaky-spoon":"The cold spoon or bottle leaked and made the drops.","heat-makes-drops":"Only the warm spoon gets drops because the heat makes the water."},
  "fair-comparison":{"different-conditions":"It is fair to change the air or waiting time for one spoon."},
  "match-speaker":{"toy-speaker":"Give the first toy's welcome to the toy who is waiting to reply."},
  "sequence-talk":{"toy-speaker":"The reply goes first, before the greeting."},
  "choose-consequence":{},
  "apply-rule":{"peel-with-paper":"Put the banana peel with the dry paper."},
  "separate-at-source":{"peel-with-paper":"Put food scraps and clean paper in the same bin."},
  "reduce-reuse":{"peel-with-paper":"Put the jar with the scraps instead of using it again."},
  "direct-route":{"upside-map":"Treat the top of the map as south, despite the north arrow."},
  "count-distance":{},
  "reach-place":{"upside-map":"Read north as down when planning the route."},
  "hear-case":{"first-speaker":"Decide before the second speaker has a turn."},
  "choose-fairly":{"first-speaker":"Give the shared object to whoever spoke first."},
  "support-verdict":{"first-speaker":"The first speaker deserves the shared object simply because they spoke first."},
};
export function rubricFor(scene:ShowId,id:IdeaId) {
  return allPacks[scene].ideas.find(idea=>idea.id===id);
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
