import {accepted,blocked,difficulties,select,type Recipe} from "./recipe.ts";
export const coins = [1, 2, 5] as const;
export type Coin = typeof coins[number];
export type Role = "Mithu" | "Chikki" | "You";
export type Deal = "ordinary" | "small" | "fifty";
export type ShopParams = { deal: Deal; seller: Role; price: number; paid: number; stock: number; examples?: { price: number; paid: number }[] };
type Position = { till: Record<Coin, number>; purse: Coin[]; seller: Role };
export type Stall = Position & { deal: Deal; price: number; paid: number; history: Position[] };
export type Move = { action: "give" | "take"; amount: Coin } | { action: "swap" | "undo" };
export function startShop(p: ShopParams): Stall {
  if (![p.price,p.paid,p.stock].every(Number.isSafeInteger) || p.price<1 || p.paid<p.price || p.stock<1 || p.stock>100)
    throw new RangeError("Invalid shop configuration");
  return {deal:p.deal,seller:p.seller,price:p.price,paid:p.paid,till:{1:p.stock,2:p.stock,5:p.stock},purse:[],history:[]};
}
export function startStall(deal: Deal = "ordinary", seller: Role = "Mithu"): Stall {
  return startShop({deal,seller,price:deal==="small"?8:13,paid:{ordinary:20,small:10,fifty:50}[deal],stock:10});
}
export const changeOwed = (s: Stall) => s.paid - s.price;
export const amountGiven = (s: Stall) => s.purse.reduce<number>((sum, coin) => sum + coin, 0);
export const balanced = (s: Stall) => amountGiven(s) === changeOwed(s);
export function move(s: Stall, m: Move): Stall {
  if (m.action === "undo") {
    const previous = s.history.at(-1);
    return previous ? {...s, ...previous, history:s.history.slice(0,-1)} : s;
  }
  const history = [...s.history, {seller:s.seller, till:s.till, purse:s.purse}];
  if (m.action === "swap") return {...s, seller:s.seller === "Chikki" ? "Mithu" : "Chikki", history};
  if (!("amount" in m) || !coins.includes(m.amount)) return s;
  const c = m.amount;
  if (m.action === "give") {
    if (!s.till[c]) return s;
    return {...s, till:{...s.till,[c]:s.till[c]-1}, purse:[...s.purse,c], history};
  }
  if (m.action !== "take") return s;
  const i = s.purse.lastIndexOf(c);
  if (i < 0) return s;
  return {...s, till:{...s.till,[c]:s.till[c]+1}, purse:s.purse.filter((_, idx)=>idx!==i), history};
}

export function settlement(s: Stall) {
  return amountGiven(s) < changeOwed(s) ? "short" : balanced(s) ? "exact" : "excess";
}
function pay(s: Stall): Move[] {
  const due = changeOwed(s);
  if(balanced(s)) return [];
  const used: Record<Coin,number> = {1:0,2:0,5:0};
  for(const coin of s.purse) used[coin]++;
  // Find a combination even for a restricted till. Use the highest coins first.
  for(let five=Math.min(s.till[5]+used[5],Math.floor(due/5));five>=0;five--){
    for(let two=Math.min(s.till[2]+used[2],Math.floor((due-five*5)/2));two>=0;two--){
      const one=due-five*5-two*2;
      if(one>s.till[1]+used[1]) continue;
      const target={1:one,2:two,5:five};
      return [...coins].reverse().flatMap(amount=>Array.from({length:Math.abs(target[amount]-used[amount])},():Move=>
        ({action:target[amount]>used[amount]?"give":"take",amount})));
    }
  }
  return [];
}
/** Plan the requested transfer without changing the number the child asked for. */
export function planTransfer(s:Stall, direction:"give"|"take", total:number):Move[]|undefined{
  if(!Number.isSafeInteger(total)||total<1||total>80)return;
  const available=(coin:Coin)=>direction==="give"?s.till[coin]:s.purse.filter(c=>c===coin).length;
  let best:Move[]|undefined;
  for(let f=Math.min(available(5),Math.floor(total/5));f>=0;f--){
    for(let t=Math.min(available(2),Math.floor((total-f*5)/2));t>=0;t--){
      const o=total-f*5-t*2;
      if(o>available(1)||best&&f+t+o>=best.length)continue;
      best=([[5,f],[2,t],[1,o]] as const).flatMap(([amount,count])=>Array.from({length:count},():Move=>({action:direction,amount})));
    }
  }
  return best;
}
export const shopRecipe: Recipe<Stall,Move,ShopParams> = {
  id:"shop",difficulties,start:startShop,goal:balanced,solution:pay,
  apply(s,a){
    const next=move(s,a);
    if(next===s) return blocked(s,a.action==="undo"?"Nothing to undo":"That coin is unavailable");
    if(a.action==="swap") return accepted(next,a.action);
    const ideas = a.action==="undo"?[]:["move-coin",...(settlement(next)==="excess"?["notice-excess"]:[])];
    if(balanced(next)) ideas.push("exact-change");
    return accepted(next,a.action,...ideas);
  },
  variants(params,seed,level){
    const examples=params.examples?.filter(x=>level!=="intro" || x.paid-x.price<=7);
    return examples?.length?{...params,...select(examples,seed)}:params;
  },
  invariant(s){
    return s.price>0 && s.paid>=s.price && s.purse.every(c=>coins.includes(c)) &&
      coins.every(c=>Number.isSafeInteger(s.till[c]) && s.till[c]>=0 &&
        s.till[c]+s.purse.filter(n=>n===c).length===(s.history[0]?.till[c]??s.till[c]));
  },
};
