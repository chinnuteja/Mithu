import {experimentRecipe,fairTest,observation,type ExperimentState,type Setup} from "../engine/experiment.ts";
import {changeOwed,planTransfer,startShop,type Move,type ShopParams,type Stall} from "../engine/shop.ts";

export function nextCustomer(config:ShopParams,previous:Stall):Stall {
  const examples=[{price:15,paid:20},{price:13,paid:20},...(config.examples??[])];
  for(const example of examples){
    const candidate=startShop({...config,...example,deal:"ordinary",seller:"Mithu"});
    if(changeOwed(candidate)!==changeOwed(previous)&&planTransfer(candidate,"give",changeOwed(candidate)))return candidate;
  }
  throw new Error("Guava Shop needs a second makeable price");
}

/** The third customer, where Mithu tries alone and slips: a new change amount he can overpay by ₹2. */
export function thirdCustomer(config:ShopParams,seen:Stall[]):Stall {
  const examples=[{price:17,paid:20},{price:16,paid:20},{price:12,paid:20},...(config.examples??[])];
  for(const example of examples){
    const candidate=startShop({...config,...example,deal:"ordinary",seller:"Mithu"}),owed=changeOwed(candidate);
    if(seen.every(s=>changeOwed(s)!==owed)&&planTransfer(candidate,"give",owed)&&slipMoves(candidate))return candidate;
  }
  throw new Error("Guava Shop needs a third makeable price");
}
/** Mithu's proud mistake: ₹2 too much, paid in ₹2 and ₹1 coins so “take back two” can fix it. */
export function slipMoves(stall:Stall):Move[]|undefined{
  const total=changeOwed(stall)+2, twos=Math.floor((total-1)/2), coins=[...Array(twos).fill(2),...Array(total-twos*2).fill(1)] as (1|2)[];
  if(coins.filter(c=>c===2).length>stall.till[2]||coins.filter(c=>c===1).length>stall.till[1]||!coins.includes(2))return undefined;
  return coins.map(amount=>({action:"give" as const,amount}));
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
