import {z} from "zod";
import {ideaIdSchema,ideaOwners,misconceptionSchema} from "./explainRubric.ts";
import type {Scene} from "./propBox.ts";

export const estimateSchema=z.strictObject({
  idea:ideaIdSchema,label:z.enum(["said","not yet","couldn't judge"]),misconception:misconceptionSchema.nullable(),
});
export type Estimate=z.infer<typeof estimateSchema>;
const rowSchema=z.strictObject({day:z.iso.date(),estimate:estimateSchema});
const key="explanation-results.v1";
export function readExplanationVisits(db:Pick<Storage,"getItem">) {
  try {return z.array(rowSchema).parse(JSON.parse(db.getItem(key)??"[]"));}catch{return [];}
}
export function recordExplanationVisits(db:Pick<Storage,"getItem"|"setItem">,scene:Scene,day:string,estimates:Estimate[]) {
  const additions=estimates.filter(e=>ideaOwners[e.idea]===scene).map(estimate=>rowSchema.parse({day,estimate}));
  if(additions.length)db.setItem(key,JSON.stringify([...readExplanationVisits(db),...additions]));
}
