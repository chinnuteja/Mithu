import {describe,expect,it} from "vitest";
import {adoptAi,aiRouteSchema,repairSelection,routeLocal,type VoiceContext} from "./router";
import {readNumbers} from "./numbers";
import {createLoopBreaker,createMoveIds} from "./turns";
import {amountGiven,planTransfer,shopRecipe,startStall} from "@/engine/shop";

describe("voice routing",()=>{
  it.each([
    ["five and two",[5,2]],["पाँच और २",[5,2]],["paanch de do",[5]],["ಸಾತು ಏಳು ೨೦",[7,20]],
    ["twenty five",[25]],["एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस",Array.from({length:20},(_,i)=>i+1)],
    ["ಒಂದು ಎರಡು ಮೂರು ನಾಲ್ಕು ಐದು ಆರು ಏಳು ಎಂಟು ಒಂಬತ್ತು ಹತ್ತು ಹನ್ನೊಂದು ಹನ್ನೆರಡು ಹದಿಮೂರು ಹದಿನಾಲ್ಕು ಹದಿನೈದು ಹದಿನಾರು ಹದಿನೇಳು ಹದಿನೆಂಟು ಹತ್ತೊಂಬತ್ತು ಇಪ್ಪತ್ತು",Array.from({length:20},(_,i)=>i+1)],
    ["₹7.50",[]],["-5",[]],["rs. 2",[2]],
  ] as const)("normalises %s",(words,n)=>expect(readNumbers(words).map(x=>x.value)).toEqual(n));
  it("routes compound directions, makes a goal and refuses to invent missing coins",()=>{
    const ctx:VoiceContext={scope:"stall"};
    expect(routeLocal("give five then take two",ctx).cue).toEqual({action:"compound",moves:[{action:"give",amount:5},{action:"take",amount:2}]});
    expect(routeLocal("give her seven rupees",ctx).cue).toEqual({action:"goal",direction:"give",amount:7});
    const initial=startStall();
    const moves=planTransfer(initial,"give",7)!;
    expect(moves.map(m=>"amount" in m?m.amount:0)).toEqual([5,2]);
    const moved=moves.reduce((s,m)=>shopRecipe.apply(s,m).state,initial);
    expect(amountGiven(moved)).toBe(7);
    expect(planTransfer(moved,"take",4)).toBeUndefined();
    expect(planTransfer(initial,"give",0)).toBeUndefined();
    expect(planTransfer({...initial,till:{1:0,2:0,5:0}},"give",7)).toBeUndefined();
  });
  it("provides two choices and lets a child say their position",()=>{
    expect(routeLocal("give two or five",{scope:"stall"}).repair?.choices).toEqual([{action:"give",amount:2},{action:"give",amount:5}]);
    expect(routeLocal("cold or warm spoon",{scope:"water"}).repair?.choices).toEqual([{action:"cold"},{action:"warm"}]);
    expect(repairSelection("ಎರಡನೆಯದು")).toBe(1);
  });
  it.each(["stop, give five","रुको पाँच दे दो","bas magic spoon","ಸಾಕು, ಐದು ಕೊಡು","ruko pick spoon"])("gives stop precedence in all screens: %s",text=>{
    for(const scope of ["cards","bow","water","stall"] as const)expect(routeLocal(text,{scope}).cue).toEqual({action:"stop"});
  });
  it("does not route a number fabricated or placed out of context by a model",()=>{
    const valid=aiRouteSchema.parse({intent:"action",recipeAction:"give",args:{amount:5,target:null},confidence:.95});
    expect(adoptAi(valid,{scope:"stall"},"the cashier should pass five").cue).toEqual({action:"give",amount:5});
    expect(adoptAi(valid,{scope:"water"},"pass five").intent).toBe("unclear");
    expect(adoptAi(valid,{scope:"stall"},"pass two").intent).toBe("unclear");
    expect(aiRouteSchema.safeParse({...valid,props:{paid:90}}).success).toBe(false);
  });
  it("redirects personal information without handing it off to the model",()=>{
    expect(routeLocal("My name is Robin and my phone is 1234567",{scope:"cards"}).cue).toEqual({action:"redirect"});
  });
});
describe("session move leases",()=>{
  it("drops an earlier request after a newer turn, a tap, or cleanup",()=>{
    const ids=createMoveIds(), first=ids.next(), next=ids.next();
    expect(first.valid()).toBe(false);expect(next.valid()).toBe(true);
    ids.invalidate();expect(next.valid()).toBe(false);
    const final=ids.next();ids.invalidate();expect(final.valid()).toBe(false);
  });
  it("offers help once on the third repeated position",()=>{
    const loop=createLoopBreaker();
    expect(["one","two","one","one","one"].map(k=>loop.record(k))).toEqual([false,false,false,true,false]);
    loop.reset();expect(loop.record("one")).toBe(false);
  });
});
