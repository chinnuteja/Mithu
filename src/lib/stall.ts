import {amountGiven,changeOwed,type Stall} from "../engine/shop.ts";
export {amountGiven,balanced,changeOwed,coins,move,startStall} from "../engine/shop.ts";
export type {Coin,Deal,Move,Role,Stall} from "../engine/shop.ts";
export function countLine(s: Stall, discloseDue=false) {
  const n = amountGiven(s), due = changeOwed(s);
  if (n === due) return {
    hi:`पूरे ₹${n} के छुट्टे! हिसाब मिल गया।`,
    kn:`ಸರಿಯಾಗಿ ₹${n} ಚಿಲ್ಲರೆ! ಲೆಕ್ಕ ಸರಿಯಾಗಿದೆ.`,
    en:`Exactly ₹${n} in change. The sale is complete!`,
  };
  if(!discloseDue)return {hi:`हाथ में ₹${n} हैं।`,kn:`ಕೈಯಲ್ಲಿ ₹${n} ಇದೆ.`,en:`There is ₹${n} in the hand.`};
  return {
    hi:`हाथ में ₹${n} हैं। ₹${due} के छुट्टे देने हैं।`,
    kn:`ಕೈಯಲ್ಲಿ ₹${n} ಇದೆ. ₹${due} ಚಿಲ್ಲರೆ ಕೊಡಬೇಕು.`,
    en:`There is ₹${n} in the hand. The change due is ₹${due}.`,
  };
}
