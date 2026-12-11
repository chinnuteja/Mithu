export const coins = [1, 2, 5] as const;
export type Coin = typeof coins[number];
export type Role = "Mithu" | "Chikki" | "You";
export type Deal = "ordinary" | "small" | "fifty";
type Position = { till: Record<Coin, number>; purse: Coin[]; seller: Role };
export type Stall = Position & { deal: Deal; price: number; paid: number; history: Position[] };
export type Move = { action: "give" | "take"; amount: Coin } | { action: "swap" | "undo" };
export function startStall(deal: Deal = "ordinary", seller: Role = "Mithu"): Stall {
  return { deal, seller, price: deal === "small" ? 8 : 13, paid: {ordinary:20, small:10, fifty:50}[deal],
    till: {1:10, 2:10, 5:10}, purse: [], history: [] };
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
  const i = s.purse.lastIndexOf(c);
  if (i < 0) return s;
  return {...s, till:{...s.till,[c]:s.till[c]+1}, purse:s.purse.filter((_, idx)=>idx!==i), history};
}
export function countLine(s: Stall) {
  const n = amountGiven(s), due = changeOwed(s);
  if (n === due) return {hi:`Poore ${n} rupaye! Hisaab mil gaya.`, en:`Exactly ₹${n} in change. The sale is complete!`};
  return {hi:`Ye toh ${n} rupaye hain. Chhutte ${due} chahiye.`, en:`There is ₹${n} in the hand. The change due is ₹${due}.`};
}

