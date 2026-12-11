import {z} from "zod";
const pin = z.enum(["spoon","moustache","fifty"]);
export type Pin = z.infer<typeof pin>;
export type Scene = "water"|"stall";
const visit = z.strictObject({scene:z.enum(["water","stall"]),mode:z.enum(["independent","together","watched","unclear"]),coins:z.boolean(),change:z.boolean(),comparison:z.boolean()});
export type Visit = z.infer<typeof visit>;
const shelf=z.object({pins:z.array(pin).max(3),role:z.enum(["Tilli","You"]).optional(),visit:visit.optional()});
export type Shelf=z.infer<typeof shelf>;
const key="mithu.paper-theatre.v1";
export function loadShelf(db:Pick<Storage,"getItem">):Shelf {
  try{return shelf.parse(JSON.parse(db.getItem(key) || '{"pins":[]}'));} catch{return {pins:[]};}
}
export function saveShelf(db:Pick<Storage,"setItem">,s:Shelf){try{db.setItem(key,JSON.stringify(shelf.parse(s)));}catch{/* Storage may be unavailable. */}}
export function pinToShelf(s:Shelf,p:Pin):Shelf {return {...s,pins:Array.from(new Set([...s.pins,p]))};}

