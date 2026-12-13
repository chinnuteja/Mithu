import {expect,it,vi} from "vitest";
import {adoptAi,routeLocal} from "./router";
import {understand} from "./understand";
import {liveConfig} from "../live/config";
import {llm} from "../live/providers";

vi.mock("../live/providers",()=>({llm:vi.fn()}));

it.each([
  ["stall","don't give her five"], ["stall","give five instead of two"],
  ["stall","give 2.5"], ["stall","give -5"], ["stall","give ₹−५"],
  ["stall","can I give her five?"], ["stall","what if I give her nine?"],
  ["stall","give two five rupee coins"], ["stall","पाँच मत दो"],
  ["stall","paanch mat do"], ["water","don't put the cold spoon"],
  ["water","ತಣ್ಣನೆಯ ಚಮಚ ಹಾಕಬೇಡ"],
] as const)("holds %s: %s without consulting a model", async (scope,words)=>{
  const ctx={scope};
  const plausible={confidence:1,intent:"action" as const,recipeAction:"give" as const,args:{amount:5,target:null}};
  expect(routeLocal(words,ctx)).toMatchObject({terminal:true});
  expect(adoptAi(plausible,ctx,words).cue).toBeUndefined();
  const config={...liveConfig(),mock:false,llmKey:"stub",provider:"openai" as const};
  expect((await understand(words,ctx,config,new AbortController().signal)).cue).toBeUndefined();
  expect(llm).not.toHaveBeenCalled();
});

it("clarifies a revised amount and still gives Stop precedence",()=>{
  expect(routeLocal("give five, no, two",{scope:"stall"}).repair?.choices)
    .toEqual([{action:"give",amount:5},{action:"give",amount:2}]);
  expect(routeLocal("don't give five, bas",{scope:"stall"}).cue).toEqual({action:"stop"});
});

it("distinguishes asking for current state, asking why and asking for help",()=>{
  expect(routeLocal("how much have I given?",{scope:"stall"}).cue).toEqual({action:"ask",topic:"given"});
  expect(routeLocal("why do we give change?",{scope:"stall"}).cue).toEqual({action:"ask",topic:"why"});
  expect(routeLocal("I don't understand",{scope:"stall"}).cue).toEqual({action:"help"});
});
