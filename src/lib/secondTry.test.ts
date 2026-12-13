import {expect,it} from "vitest";
import {compareCups,nextCustomer,slipMoves,thirdCustomer} from "./secondTry";
import {fairTest,observation,experimentRecipe} from "../engine/experiment";
import {amountGiven,changeOwed,shopRecipe,startShop} from "../engine/shop";
import {packs} from "./theatre";
import {routeLocal} from "./voice/router";

it("offers a genuinely changed makeable shop problem with Mithu as the shopkeeper",()=>{
  const recipe=packs.stall.recipe;
  if(recipe.id!=="shop")throw new Error("fixture");
  for(const example of recipe.config.examples??[]){
    const first=startShop({...recipe.config,...example,seller:"Chikki"});
    const second=nextCustomer(recipe.config,first);
    expect(changeOwed(second)).not.toBe(changeOwed(first));
    expect(second.seller).toBe("Mithu");
    expect(amountGiven(second)).toBe(0);
    expect(first.seller).toBe("Chikki");
  }
});

it("uses the experiment result for both predictions and never rewards a warm guess",()=>{
  const initial=experimentRecipe.start({air:"humid room",observeMs:720,wetSetup:"cold"});
  const correct=compareCups(initial,"cold"),incorrect=compareCups(initial,"warm");
  expect(correct.correct).toBe(true);
  expect(incorrect.correct).toBe(false);
  expect(correct.state).toEqual(incorrect.state);
  expect(fairTest(correct.state)).toBe(true);
  expect(observation(correct.state,"warm")).toBe("dry");
  expect(observation(correct.state,"cold")).toBe("drops");
  expect(initial.setups).toEqual({warm:null,cold:null});
});

it("accepts a second-try direction and cup predictions without overriding a stop",()=>{
  expect(routeLocal("Mithu's turn",{scope:"stall"}).cue).toEqual({action:"second-try"});
  expect(routeLocal("cold cup",{scope:"water"}).cue).toEqual({action:"cold"});
  expect(routeLocal("गरम कप",{scope:"water"}).cue).toEqual({action:"warm"});
  expect(routeLocal("ತಣ್ಣನೆಯ ಕಪ್",{scope:"water"}).cue).toEqual({action:"cold"});
  expect(routeLocal("cold cup, bas",{scope:"water"}).cue).toEqual({action:"stop"});
});

it("gives Mithu a third customer with new change that he overpays by ₹2",()=>{
  if(packs.stall.recipe.id!=="shop")throw new Error("Guava Shop must use the shop recipe");
  const config=packs.stall.recipe.config;
  const first=startShop({...config,seller:"Mithu"}),second=nextCustomer(config,first);
  const third=thirdCustomer(config,[first,second]);
  expect([third.price,third.paid]).toEqual([17,20]);
  const moves=slipMoves(third);
  expect(moves).toBeDefined();
  const given=moves!.reduce((sum,move)=>sum+("amount" in move?move.amount:0),0);
  expect(given).toBe(changeOwed(third)+2);
  expect(amountGiven(third)).toBe(0);
  // The child can fix it by taking back ₹2.
  let state=third;for(const move of moves!)state=shopRecipe.apply(state,move).state;
  const fixed=shopRecipe.apply(state,{action:"take",amount:2});
  expect(fixed.ok&&amountGiven(fixed.state)).toBe(changeOwed(third));
});
