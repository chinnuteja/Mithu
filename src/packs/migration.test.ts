import {describe,expect,it} from "vitest";
import golden from "./legacy-show-golden.json";
import {calls,defaultExperiment,defaultShop,experimentFrame,packs,placeForShow,scripts,shopFrame} from "@/lib/theatre";
import {experimentRecipe,observation} from "@/engine/experiment";
import {amountGiven,shopRecipe,type Coin,type Move} from "@/engine/shop";

describe("Phase 2.5 parity",()=>{
  it.each(["stall","water"] as const)("preserves the %s Watch storyboard",scene=>{
    expect(calls[scene].turns.map((t,i)=>({id:t.id,en:t.english,hi:t.hinglish,ms:t.durationMs,audio:t.audioSrc,beat:scripts[scene][i].beat??null}))).toEqual(golden[scene]);
    expect(calls[scene].gapMs).toBe(scene==="water"?650:Math.round((67000-golden.stall.reduce((n,t)=>n+t.ms,0))/10));
  });
  it("preserves every scripted coin balance and the overpay recovery",()=>{
    expect(scripts.stall.map((_,i)=>amountGiven(shopFrame(i)))).toEqual([0,0,0,0,5,5,9,9,7,7,7]);
    const moves:Move[]=[{action:"give",amount:5},{action:"give",amount:1},{action:"give",amount:2},{action:"take",amount:1},{action:"undo"},{action:"swap"}];
    let shop=defaultShop(packs.stall,"ordinary","Mithu");
    const frames=moves.map(a=>{
      shop=shopRecipe.apply(shop,a).state;return [amountGiven(shop),shop.seller];
    });
    expect(frames).toEqual([[5,"Mithu"],[6,"Mithu"],[8,"Mithu"],[7,"Mithu"],[8,"Mithu"],[8,"Chikki"]]);
    for(const [deal,price,paid] of [["ordinary",13,20],["small",8,10],["fifty",13,50]] as const)
      expect(defaultShop(packs.stall,deal,"Chikki")).toMatchObject({price,paid,seller:"Chikki"});
  });
  it("preserves the order of the spoon effects, labels and directed undo",()=>{
    expect(scripts.water.map((_,i)=>[!!experimentFrame(i).setups.warm,!!experimentFrame(i).setups.cold,Object.keys(experimentFrame(i).labels).length])).toEqual([
      [false,false,0],[false,false,0],[false,false,0],[true,false,0],[true,true,0],[true,true,0],[true,true,1],[true,true,2],[true,true,3],[true,true,3],
    ]);
    const cold=placeForShow(defaultExperiment(packs.water),"cold");
    const both=placeForShow(cold,"warm");
    expect([observation(both,"cold"),observation(both,"warm"),experimentRecipe.goal(both)]).toEqual(["drops","dry",true]);
    expect(experimentRecipe.apply(both,{action:"undo"}).state.setups).toEqual(cold.setups);
  });
  it("selects deterministically from the existing note art and respects an explicit ₹50 prop",()=>{
    const variants=Array.from({length:24},(_,seed)=>defaultShop(packs.stall,"ordinary","Mithu",seed));
    expect(new Set(variants.map(s=>s.price)).size).toBeGreaterThan(1);
    expect(variants.every(s=>[10,20,50].includes(s.paid) && ([1,2,5] as Coin[]).every(c=>s.till[c]===10))).toBe(true);
    expect(defaultShop(packs.stall,"fifty","Mithu",7).paid).toBe(50);
    expect(defaultShop(packs.stall,"ordinary","Mithu",7)).toEqual(defaultShop(packs.stall,"ordinary","Mithu",7));
  });
});
