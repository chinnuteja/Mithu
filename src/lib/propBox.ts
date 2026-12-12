import {z} from "zod";
import {showIds} from "../packs/ids.ts";
const pin = z.enum(["spoon","moustache","fifty"]);
export type Pin = z.infer<typeof pin>;
export type Scene = "water"|"stall";
const visit = z.strictObject({scene:z.enum(showIds),mode:z.enum(["independent","together","watched","unclear"]),coins:z.boolean(),change:z.boolean(),comparison:z.boolean()});
export type Visit = z.infer<typeof visit>;
const propBox=z.object({pins:z.array(pin).max(3),role:z.enum(["Chikki","You"]).optional(),visit:visit.optional()});
export type PropBox=z.infer<typeof propBox>;
/** v2 renamed the characters. v1 data is migrated once (props and last visit kept, an old shopkeeper name dropped) and then removed. */
export const PROP_BOX_KEY="mithu.paper-theatre.v2";
const OLD_KEYS=["mithu.paper-theatre.v1"];
const empty=():PropBox=>({pins:[]});
function parse(raw:string|null):PropBox|undefined {
  if(!raw)return;
  try{
    const data=JSON.parse(raw) as Record<string,unknown>;
    if(data && typeof data==="object" && data.role!==undefined && !["Chikki","You"].includes(String(data.role)))delete data.role;
    const result=propBox.safeParse(data);
    return result.success?result.data:undefined;
  }catch{return;}
}
export function loadPropBox(db:Pick<Storage,"getItem">&Partial<Pick<Storage,"setItem"|"removeItem">>):PropBox {
  try{
    const current=db.getItem(PROP_BOX_KEY);
    if(current!==null)return parse(current)??empty();
    for(const key of OLD_KEYS){
      const migrated=parse(db.getItem(key));
      db.removeItem?.(key);
      if(migrated){savePropBox(db,migrated);return migrated;}
    }
  }catch{/* Storage may be unavailable. */}
  return empty();
}
export function savePropBox(db:Partial<Pick<Storage,"setItem">>,s:PropBox){try{db.setItem?.(PROP_BOX_KEY,JSON.stringify(propBox.parse(s)));}catch{/* Storage may be unavailable. */}}
export function addToPropBox(s:PropBox,p:Pin):PropBox {return {...s,pins:Array.from(new Set([...s.pins,p]))};}
