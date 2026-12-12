import {describe,expect,it} from "vitest";
import type {Recipe} from "./recipe";
import {shopRecipe,startStall,amountGiven,settlement} from "./shop";
import {experimentRecipe,observation} from "./experiment";
import {builderRecipe} from "./builder";
import {sorterRecipe} from "./sorter";
import {clockRecipe} from "./clock";
import {journeyRecipe} from "./journey";
import {storyRecipe} from "./story";
import {judgeRecipe} from "./judge";

function finish<S,A,P>(recipe:Recipe<S,A,P>,start:S){
  let state=start;
  for(const action of recipe.solution(state)){
    const result=recipe.apply(state,action);
    expect(result.ok).toBe(true);
    expect(recipe.invariant(result.state)).toBe(true);
    state=result.state;
  }
  expect(recipe.goal(state)).toBe(true);
  return state;
}
describe("recipe contracts",()=>{
  it("shop preserves the inventory on give, undo and seller swap",()=>{
    const s=startStall();
    const excess=shopRecipe.apply(shopRecipe.apply(s,{action:"give",amount:5}).state,{action:"give",amount:5}).state;
    expect(settlement(excess)).toBe("excess");
    expect(amountGiven(s)).toBe(0);
    expect(shopRecipe.apply(s,{action:"take",amount:1})).toMatchObject({ok:false,state:s});
    expect(shopRecipe.apply(excess,{action:"undo"}).state.purse).toEqual([5]);
    expect(shopRecipe.apply(s,{action:"swap"}).state.seller).toBe("Chikki");
    finish(shopRecipe,excess);
  });
  it("experiment shows drops over time and requires matching air and times",()=>{
    const initial=experimentRecipe.start({air:"room",wetSetup:"cold",observeMs:600});
    let state=experimentRecipe.apply(initial,{action:"place",setup:"cold"}).state;
    state=experimentRecipe.apply(state,{action:"place",setup:"warm",air:"outside"}).state;
    expect(observation(state,"cold")).toBe("pending");
    state=experimentRecipe.apply(state,{action:"wait",ms:600}).state;
    expect(observation(state,"cold")).toBe("drops");
    expect(observation(state,"warm")).toBe("dry");
    expect(experimentRecipe.apply(state,{action:"observe"}).ok).toBe(false);
    const complete=finish(experimentRecipe,state);
    expect(experimentRecipe.apply(complete,{action:"wait",setup:"warm",ms:1}).state).not.toEqual(complete);
    expect(experimentRecipe.goal(experimentRecipe.apply(complete,{action:"wait",setup:"warm",ms:1}).state)).toBe(false);
    expect(experimentRecipe.apply(initial,{action:"wait",ms:1}).ok).toBe(false);
  });
  it("builder rejects duplicate, incompatible and excess parts and recovers a blind choice",()=>{
    const s=builderRecipe.start({target:4,shape:"square",parts:[
      {id:"a",units:2,shape:"square"},{id:"b",units:2,shape:"square"},{id:"c",units:3,shape:"square"},{id:"d",units:1,shape:"round"},
    ]});
    const next=builderRecipe.apply(s,{action:"add",part:"c"}).state;
    for(const part of ["a","c","d","unknown"])expect(builderRecipe.apply(next,{action:"add",part}).ok).toBe(false);
    expect(builderRecipe.apply(s,{action:"remove",part:"c"}).ok).toBe(false);
    expect(finish(builderRecipe,next).used).toEqual(["a","b"]);
  });
  it("sorter rejects a mismatched group, supports removal and completes all placements",()=>{
    const s=sorterRecipe.start({rule:"colour",groups:["red","blue"],items:[{id:"kite",attributes:{colour:"red"}}]});
    expect(sorterRecipe.apply(s,{action:"place",item:"kite",group:"blue"}).ok).toBe(false);
    const end=finish(sorterRecipe,s);
    expect(sorterRecipe.apply(end,{action:"remove",item:"kite"}).state.placed).toEqual({});
    expect(sorterRecipe.apply(s,{action:"remove",item:"kite"}).ok).toBe(false);
  });
  it.each(["set","read","duration"] as const)("clock supports %s, midnight wrap and invalid minutes",task=>{
    const s=clockRecipe.start({start:1435,target:5,task});
    expect(clockRecipe.apply(s,{action:task,minutes:1440}).ok).toBe(false);
    if(task==="duration")expect(clockRecipe.solution(s)).toEqual([{action:"duration",minutes:10}]);
    finish(clockRecipe,s);
  });
  it("journey prevents skipping across a wall and routes around it",()=>{
    const s=journeyRecipe.start({start:[0,0],target:[2,0],width:3,height:2,walls:[[1,0]]});
    expect(journeyRecipe.apply(s,{action:"walk",direction:"east",steps:2})).toMatchObject({ok:false,state:s});
    expect(journeyRecipe.apply(s,{action:"walk",direction:"north",steps:1}).ok).toBe(false);
    expect(finish(journeyRecipe,s).distance).toBe(4);
  });
  it("story requires the right speaker and blocks cycle configurations",()=>{
    const scene={id:"a",lines:[{id:"line",speaker:"Mithu"}],choices:{continue:"b"}};
    const s=storyRecipe.start({first:"a",scenes:[scene,{id:"b",lines:[],choices:{}}]});
    expect(storyRecipe.apply(s,{action:"choose",choice:"continue"}).ok).toBe(false);
    expect(storyRecipe.apply(s,{action:"say",line:"line",speaker:"Chikki"}).ok).toBe(false);
    finish(storyRecipe,s);
    expect(()=>storyRecipe.start({first:"a",scenes:[{...scene,choices:{continue:"a"}}]})).toThrow("loop");
  });
  it("judge requires a case, verdict and reason, and blocks actions after completion",()=>{
    const s=judgeRecipe.start({cases:[{id:"a",options:["fair","unfair"],correct:"fair",reasons:["same amount"]}]});
    expect(judgeRecipe.apply(s,{action:"decide",option:"fair"}).ok).toBe(false);
    const heard=judgeRecipe.apply(s,{action:"hear"}).state;
    expect(judgeRecipe.apply(heard,{action:"reason",reason:"same amount"}).ok).toBe(false);
    const wrong=judgeRecipe.apply(heard,{action:"decide",option:"unfair"}).state;
    const end=finish(judgeRecipe,wrong);
    expect(judgeRecipe.apply(end,{action:"hear"}).ok).toBe(false);
  });
});
