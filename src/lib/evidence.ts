import {z} from "zod";
import {ideaIdSchema,ideaIds,ideaOwners,misconceptionSchema,misconceptions,type IdeaId,type Misconception} from "./explainRubric.ts";
import {showIds,type ShowId as Scene} from "../packs/ids.ts";
import {mentionIds} from "./storyFlow.ts";
import type {Stall,Move} from "../engine/shop.ts";
import {amountGiven,balanced,changeOwed,shopRecipe} from "../engine/shop.ts";

export const actionEvidenceSchema=z.enum(["alone","with help","watched"]);
export type ActionEvidence=z.infer<typeof actionEvidenceSchema>;
export const evidenceSchema=z.strictObject({
  idea:ideaIdSchema,
  action:actionEvidenceSchema.optional(),
  explanation:z.enum(["said","not yet","couldn't judge"]).optional(),
  misconception:misconceptionSchema.optional(),
}).refine(row=>Boolean(row.action||row.explanation),"Missing idea evidence")
  .refine(row=>!row.misconception||row.explanation==="not yet"&&Object.hasOwn(misconceptions[row.idea],row.misconception),"Misconception must belong to this idea");
export type IdeaEvidence=z.infer<typeof evidenceSchema>;
const visitShape={id:z.uuid(),date:z.iso.datetime(),scene:z.enum(showIds),rows:z.array(evidenceSchema).max(3)};
function uniqueIdeas(visit:{scene:Scene;rows:IdeaEvidence[]}){
  return visit.rows.every(row=>ideaOwners[row.idea]===visit.scene)&&new Set(visit.rows.map(row=>row.idea)).size===visit.rows.length;
}
export const evidenceVisitSchema=z.strictObject(visitShape).refine(uniqueIdeas,"Visit must contain unique ideas from its show");
export type EvidenceVisit=z.infer<typeof evidenceVisitSchema>;

const money=z.number().int().min(0).max(1000);
/** fixed: the child reached the right change by correcting a mistake, not on the first try. */
const shopReceipt=z.strictObject({paid:money,price:money,change:money,action:z.enum(["alone","with help"]),fixed:z.boolean().optional()})
  .refine(tx=>tx.price>0&&tx.paid-tx.price===tx.change,"A recorded sale must balance");
/** What a spoken story explanation mentioned. A description only: never a grade, never the words. */
const explainedSchema=z.strictObject({heard:z.boolean(),mentions:z.array(z.enum(mentionIds)).max(mentionIds.length)});
export type Explained=z.infer<typeof explainedSchema>;
const receiptSchema=z.discriminatedUnion("kind",[
  z.strictObject({kind:z.literal("shop"),first:shopReceipt.optional(),second:shopReceipt.optional(),third:shopReceipt.optional(),explained:explainedSchema.optional()})
    .refine(receipt=>!!(receipt.first||receipt.second),"Missing completed transaction"),
  z.strictObject({kind:z.literal("cups"),prediction:z.enum(["warm","cold"]),wet:z.enum(["warm","cold"]),explained:explainedSchema.optional()}),
]);
export type VisitReceipt=z.infer<typeof receiptSchema>;
export const localVisitSchema=z.strictObject({...visitShape,receipt:receiptSchema.optional()})
  .refine(uniqueIdeas,"Visit must contain unique ideas from its show")
  .refine(visit=>!visit.receipt||
    (visit.receipt.kind==="shop"?visit.scene==="stall"&&visit.rows.some(row=>row.idea==="exact-change"&&(row.action==="alone"||row.action==="with help")):
      visit.scene==="water"&&visit.rows.some(row=>row.idea==="notice-droplets"&&row.action)),
    "Receipt must match recorded action evidence");
export type LocalEvidenceVisit=z.infer<typeof localVisitSchema>;
/** The school gets idea outcomes. The parent’s worked examples stay on the notebook device. */
export function classVisit({id,date,scene,rows}:LocalEvidenceVisit):EvidenceVisit {
  return {id,date,scene,rows};
}
const key="idea-evidence.v1";

export function readEvidence(db:Pick<Storage,"getItem">):LocalEvidenceVisit[] {
  try{
    const entries=z.array(z.unknown()).parse(JSON.parse(db.getItem(key)??"[]"));
    return entries.flatMap(entry=>{
      const result=localVisitSchema.safeParse(entry);
      if(result.success)return [result.data];
      if(entry&&typeof entry==="object"&&"receipt" in entry){
        const {receipt:unused,...rest}=entry;
        void unused;
        const legacy=evidenceVisitSchema.safeParse(rest);
        if(legacy.success)return [legacy.data];
      }
      return [];
    });
  }catch{return [];}
}

export function saveEvidence(db:Pick<Storage,"getItem"|"setItem">,visit:LocalEvidenceVisit) {
  const previous=readEvidence(db);
  if(!previous.some(row=>row.id===visit.id))db.setItem(key,JSON.stringify([...previous,localVisitSchema.parse(visit)]));
}

const level:Record<ActionEvidence,number>={watched:0,"with help":1,alone:2};
export function strongerAction(before:ActionEvidence|undefined,next:ActionEvidence) {
  return before&&level[before]>level[next]?before:next;
}

export function observedShopMove(before:Stall,after:Stall,move:Move,engineIdeas:string[]):IdeaId[] {
  const ideas:IdeaId[]=engineIdeas.includes("move-coin")?["move-coin"]:[];
  if(engineIdeas.includes("exact-change"))ideas.push("exact-change");
  if(move.action==="take"&&amountGiven(before)>changeOwed(before)&&amountGiven(after)<amountGiven(before))ideas.push("notice-excess");
  return ideas;
}

type ShopStep={state:Stall;move:Move};
type ShopInstruction=
  | {ok:true;state:Stall;steps:ShopStep[];earned:IdeaId[]}
  | {ok:false;reason:string;blockedMove?:Move};

export function applyShopInstruction(before:Stall,moves:readonly Move[]|undefined):ShopInstruction {
  if(!moves?.length)return {ok:false,reason:"Available coins cannot make that transfer."};
  let state=before,moved=false,took=false,exact=false;
  const steps:ShopStep[]=[];
  for(const move of moves){
    const result=shopRecipe.apply(state,move);
    if(!result.ok)return {ok:false,reason:result.reason,blockedMove:move};
    moved||=result.evidence.some(event=>event.ideaId==="move-coin");
    exact||=result.evidence.some(event=>event.ideaId==="exact-change");
    took||=move.action==="take";
    state=result.state;
    steps.push({state,move});
  }
  const earned:IdeaId[]=[];
  if(moved)earned.push("move-coin");
  if(exact&&balanced(state)&&amountGiven(before)!==amountGiven(state))earned.push("exact-change");
  if(took&&amountGiven(before)>changeOwed(before)&&amountGiven(state)<amountGiven(before))
    earned.push("notice-excess");
  return {ok:true,state,steps,earned};
}

export type Adaptation={idea:IdeaId;reason:"practice"|"review";seed:number;misconception?:Misconception};
export const REVIEW_GAP_DAYS=7;
export function nextAdaptation(visits:EvidenceVisit[],scene:Scene,at:string):Adaptation|undefined {
  const work=visits.filter(visit=>visit.scene===scene).sort((a,b)=>a.date.localeCompare(b.date));
  const candidates=ideaIds.filter(idea=>ideaOwners[idea]===scene).flatMap<Adaptation&{priority:number}>(idea=>{
    const history=work.flatMap(visit=>visit.rows.filter(r=>r.idea===idea).map(row=>({row,date:visit.date})));
    const lastAction=history.findLast(e=>e.row.action);
    const lastExplanation=history.findLast(e=>e.row.explanation&&e.row.explanation!=="couldn't judge");
    const observedExplanations=history.filter(e=>e.row.explanation==="said");
    const seed=work.length+ideaIds.indexOf(idea);
    if(lastExplanation?.row.explanation==="not yet"||lastAction?.row.action==="with help")
      return [{idea,reason:"practice" as const,seed,misconception:lastExplanation?.row.misconception,priority:lastExplanation?.row.misconception?0:1}];
    if(lastAction?.row.action==="alone"&&observedExplanations.length>=2&&lastExplanation?.row.explanation==="said"){
      const lastDate=[lastAction.date,lastExplanation.date].sort().at(-1)!;
      if(Date.parse(at)-Date.parse(lastDate)>=REVIEW_GAP_DAYS*86400_000)
        return [{idea,reason:"review" as const,seed,priority:-1}];
    }
    return [];
  });
  return candidates.sort((a,b)=>a.priority-b.priority)[0];
}
