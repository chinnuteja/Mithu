import {experimentRecipe,fairTest,observation,type ExperimentState,type Setup} from "../engine/experiment.ts";
import {changeOwed,planTransfer,startShop,type ShopParams,type Stall} from "../engine/shop.ts";

export function nextCustomer(config:ShopParams,previous:Stall):Stall {
  const examples=[{price:15,paid:20},{price:13,paid:20},...(config.examples??[])];
  for(const example of examples){
    const candidate=startShop({...config,...example,deal:"ordinary",seller:"Mithu"});
    if(changeOwed(candidate)!==changeOwed(previous)&&planTransfer(candidate,"give",changeOwed(candidate)))return candidate;
  }
  throw new Error("Guava Shop needs a second makeable price");
}

export function compareCups(previous:ExperimentState,prediction:Setup) {
  let state=experimentRecipe.start(previous.config);
  for(const move of experimentRecipe.solution(state)){
    const result=experimentRecipe.apply(state,move);
    if(!result.ok)throw new Error("Invalid cup comparison");
    state=result.state;
  }
  if(!fairTest(state))throw new Error("Cup comparison must use the same air and wait");
  const wet=observation(state,"cold")==="drops"?"cold":"warm";
  return {state,wet,correct:wet===prediction} as const;
}
