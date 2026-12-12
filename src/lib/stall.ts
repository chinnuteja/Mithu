import {amountGiven,balanced,changeOwed,type Stall} from "../engine/shop.ts";
export {amountGiven,balanced,changeOwed,coins,move,startStall} from "../engine/shop.ts";
export type {Coin,Deal,Move,Role,Stall} from "../engine/shop.ts";
export function countLine(s: Stall) {
  const n = amountGiven(s), due = changeOwed(s);
  if (n === due) return {hi:`Poore ${n} rupaye! Hisaab mil gaya.`, en:`Exactly ₹${n} in change. The sale is complete!`};
  return {hi:`Ye toh ${n} rupaye hain. Chhutte ${due} chahiye.`, en:`There is ₹${n} in the hand. The change due is ₹${due}.`};
}
