import {expect,it} from "vitest";
import {evidenceVisitSchema,nextAdaptation,observedShopMove,strongerAction,type EvidenceVisit,type IdeaEvidence} from "./evidence.ts";
import {shopRecipe,startStall} from "../engine/shop.ts";

const visit=(date:string,rows:IdeaEvidence[],suffix:1|2|3=1):EvidenceVisit=>{
  return {id:"3565605c-0830-4ea0-837e-4e27ee49724"+suffix,scene:"stall",date:date+"T12:00:00.000Z",rows};
};
it("requires engine evidence and only credits taking coins back as noticing excess",()=>{
  const initial=startStall(),five={action:"give",amount:5} as const;
  const first=shopRecipe.apply(initial,five);
  const second=shopRecipe.apply(first.state,five);
  if(!second.ok)throw new Error("fixture");
  expect(observedShopMove(first.state,second.state,five,second.evidence.map(e=>e.ideaId))).toEqual(["move-coin"]);
  const take={action:"take",amount:5} as const,caught=shopRecipe.apply(second.state,take);
  if(!caught.ok)throw new Error("fixture");
  expect(observedShopMove(second.state,caught.state,take,caught.evidence.map(e=>e.ideaId))).toContain("notice-excess");
  expect(strongerAction("alone","watched")).toBe("alone");
});
it("practises a specific misconception ahead of another assisted idea",()=>{
  const history=[visit("2026-12-01",[
    {idea:"move-coin",action:"with help"},{idea:"exact-change",explanation:"not yet",misconception:"add-price"},
  ])];
  expect(nextAdaptation(history,"stall","2026-12-02T12:00:00Z")).toMatchObject({idea:"exact-change",reason:"practice",misconception:"add-price"});
  expect(nextAdaptation(history,"water","2026-12-02T12:00:00Z")).toBeUndefined();
});
it("requires two separate explanations and independent action before a spaced review is due",()=>{
  const history=[visit("2026-12-01",[{idea:"exact-change",action:"alone",explanation:"said"}]),
    visit("2026-12-02",[{idea:"exact-change",explanation:"said"}],2)];
  expect(nextAdaptation(history.slice(0,1),"stall","2026-12-09T12:00:00Z")).toBeUndefined();
  expect(nextAdaptation(history,"stall","2026-12-08T12:00:00Z")).toBeUndefined();
  expect(nextAdaptation(history,"stall","2026-12-09T12:00:00Z")).toMatchObject({idea:"exact-change",reason:"review"});
});
it("rejects stored free text and evidence from the wrong recipe",()=>{
  const result=visit("2026-12-01",[{idea:"fair-comparison",explanation:"said"}]);
  expect(evidenceVisitSchema.safeParse(result).success).toBe(false);
  expect(evidenceVisitSchema.safeParse({...result,rows:[{idea:"move-coin",action:"alone",transcript:"private"}]}).success).toBe(false);
});
