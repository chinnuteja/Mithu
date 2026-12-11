import {describe,expect,it} from "vitest";
import {startStall,move,amountGiven,balanced,changeOwed,coins} from "./stall";
import {intentSchema,isStop,localCue,spokenAmount} from "./theatreIntent";
import {addToPropBox,loadPropBox,savePropBox,PROP_BOX_KEY,type PropBox} from "./propBox";
import {shopFrame,calls} from "./theatre";
import {matchKeyword,type Template} from "./keywordEar";
import templates from "@/data/keywordTemplates.json";
describe("paper till",()=>{
 for(const c of coins)it("conserves "+c+" rupee coins and reverses moves",()=>{
   const s=startStall();expect(move(s,{action:"take",amount:c})).toBe(s);
   let next=move(s,{action:"give",amount:c});expect(next.till[c]).toBe(9);expect(amountGiven(next)).toBe(c);
   expect(move(next,{action:"undo"})).toEqual(s);
   next=move(next,{action:"take",amount:c});expect(next.purse).toEqual([]);expect(next.till[c]).toBe(10);
   expect(move(next,{action:"undo"}).purse).toEqual([c]);
   let empty=s;for(let i=0;i<10;i++)empty=move(empty,{action:"give",amount:c});
   expect(move(empty,{action:"give",amount:c})).toBe(empty);
 });
 it("keeps sale and role reversible",()=>{
  const s=move(startStall(),{action:"give",amount:5});const swap=move(s,{action:"swap"});
  expect(swap.seller).toBe("Chikki");expect(amountGiven(swap)).toBe(5);expect(move(swap,{action:"undo"})).toEqual(s);
  expect(balanced(move(swap,{action:"give",amount:2}))).toBe(true);
  expect(changeOwed(startStall("small"))).toBe(2);expect(changeOwed(startStall("fifty"))).toBe(37);
  expect(move(startStall(),{action:"undo"}).history).toEqual([]);
 });
 it("uses the real till throughout the scripted 60–75 second show",()=>{
  expect(amountGiven(shopFrame(7))).toBe(9);expect(balanced(shopFrame(9))).toBe(true);
  const c=calls.stall;const length=c.turns.reduce((n,t)=>n+t.durationMs,0)+(c.turns.length-1)*c.gapMs;
  expect(length).toBeGreaterThanOrEqual(60000);expect(length).toBeLessThanOrEqual(75000);
 });
});
describe("directions",()=>{
 it.each([{}, {action:"pay",amount:20},{action:"give"},{action:"take",amount:"2"},{action:"give",amount:3},{action:"give",amount:5,total:95},{action:"undo",amount:1}])("rejects invalid model JSON %o",value=>expect(intentSchema.safeParse(value).success).toBe(false));
 it.each([["give her five","give",5],["now two","give",2],["take one back","take",1],["पाँच दे दो","give",5]])("parses %s",(s,a,n)=>expect(localCue(String(s),"stall")).toEqual({action:a,amount:n}));
 it("refuses unsupported or ambiguous values",()=>{for(const text of ["give twenty five","give 12","give two or five","give seven"])expect(spokenAmount(text)).toBeUndefined()});
 it.each(["Bas, give her five","take one back, stop!","बस पाँच दे दो"])("gives stop first claim on %s",s=>expect(localCue(s,"stall")).toEqual({action:"stop"}));
 it("distinguishes a short stop word from another word",()=>expect(isStop("basket")).toBe(false));
 it("recognizes the shipping on-device references",()=>{for(const t of templates as Template[])expect(matchKeyword(t.frames,templates as Template[],["open","stop"])).toBe(t.word)});
});
describe("prop box",()=>{
 it("persists props and role, deduplicates pins and discards extra data",()=>{
   let value="";const db={setItem:(_:string,v:string)=>{value=v},getItem:()=>value};
   let s:PropBox={pins:[],role:"Chikki"};s=addToPropBox(addToPropBox(s,"fifty"),"fifty");
   savePropBox(db,{...s,transcript:"private"} as PropBox);expect(loadPropBox(db)).toEqual({pins:["fifty"],role:"Chikki"});expect(value).not.toContain("private");
   value="damaged";expect(loadPropBox(db)).toEqual({pins:[]});
 });
 it("migrates a v1 shelf once, drops an old shopkeeper name, and ignores broken old data",()=>{
   const store=new Map<string,string>([["mithu.paper-theatre.v1",JSON.stringify({pins:["spoon"],role:"OldMouseName",visit:{scene:"water",mode:"watched",coins:false,change:false,comparison:false}})]]);
   const db={getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>{store.set(k,v)},removeItem:(k:string)=>{store.delete(k)}};
   expect(loadPropBox(db)).toEqual({pins:["spoon"],visit:{scene:"water",mode:"watched",coins:false,change:false,comparison:false}});
   expect(store.has("mithu.paper-theatre.v1")).toBe(false);expect(store.get(PROP_BOX_KEY)).toContain("spoon");expect(store.get(PROP_BOX_KEY)).not.toContain("OldMouseName");
   store.clear();store.set("mithu.paper-theatre.v1",'{"pins":["sword"],"role":"You"}');
   expect(loadPropBox(db)).toEqual({pins:[]});expect(store.size).toBe(0);
   const broken={getItem:()=>{throw new Error("blocked")}};expect(loadPropBox(broken)).toEqual({pins:[]});
 });
});
