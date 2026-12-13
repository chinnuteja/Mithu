/**
 * The flagship story arc: wrong answers become story beats, Mithu asks to be taught, and his reply
 * follows what the child actually said. Pure functions only. The explanation check looks for a few
 * ideas in the transcript; the transcript itself is never stored or returned.
 */
import {readNumbers} from "./voice/numbers.ts";
import {normaliseVoice} from "./voice/commands.ts";

export const shopMentions=["price","payment","change","subtract","count-up","keep"] as const;
export const waterMentions=["cold","air","vapour","drops"] as const;
export type Mention=(typeof shopMentions)[number]|(typeof waterMentions)[number];
export const mentionIds=[...shopMentions,...waterMentions] as const;

const words={
  price:/\bprice\b|\bcost\b|\bdaam\b|\bdam\b|दाम|कीमत|ಬೆಲೆ|\bbele\b/u,
  payment:/\bpaid\b|\bpay\b|\bnote\b|\bdiye\b|दिए|दिया|ನೋಟು|ಕೊಟ್ಟ/u,
  subtract:/\bminus\b|take away|took away|\bsubtract|\bless\b|\bkam\b|\bghata|घटा|कम|ಕಳೆ|\bkale|\bmainas\b|माइनस|ಮೈನಸ್/u,
  "count-up":/count(?:ed|ing)? (?:up|on)|\badd(?:ed)?\b|\bplus\b|\bjod|जोड़|जोड|ಕೂಡಿಸ|\bkudis/u,
  keep:/\bkeep\b|\bkept\b|\brakh|रख|ಇಟ್ಟು/u,
  cold:/\bcold\b|\bcool|\bchilled?\b|\bthanda|ठंड|ಠಂಡ|ತಣ್ಣ|\btann/u,
  air:/\bair\b|\bhawa\b|\bhava\b|हवा|ಗಾಳಿ|\bgaali\b|\bgali\b/u,
  vapour:/vapou?r|\bsteam\b|\bbhaap\b|\bbhap\b|भाप|ಆವಿ|\baavi\b/u,
  drops:/\bdrops?\b|\bdroplets?\b|\bwater\b|\bpaani\b|\bpani\b|पानी|बूँद|बूंद|ಹನಿ|ನೀರು|\bneeru\b|\bhani\b/u,
} satisfies Record<Exclude<Mention,"change">,RegExp>;

/** Which ideas a spoken explanation mentions. Numbers count only when they are this sale's numbers. */
export function explainMentions(scene:"stall"|"water",spoken:string,sale?:{price?:number;paid?:number}):Mention[]{
  const text=normaliseVoice(spoken);
  if(!text)return [];
  const found=new Set<Mention>();
  if(scene==="stall"){
    const values=new Set(readNumbers(text).map(n=>n.value));
    const {price,paid}=sale??{};
    if(price!==undefined&&values.has(price)||words.price.test(text))found.add("price");
    if(paid!==undefined&&values.has(paid)||words.payment.test(text))found.add("payment");
    if(price!==undefined&&paid!==undefined&&paid>price&&values.has(paid-price))found.add("change");
    for(const idea of ["subtract","count-up","keep"] as const)if(words[idea].test(text))found.add(idea);
    return shopMentions.filter(m=>found.has(m));
  }
  for(const idea of waterMentions)if(words[idea].test(text))found.add(idea);
  return waterMentions.filter(m=>found.has(m));
}

const isDefaultSale=(sale:{price:number;paid:number})=>sale.price===13&&sale.paid===20;

/** Mithu's reply line for what was said, or undefined when nothing useful was heard. */
export function shopReply(mentions:readonly Mention[],sale:{price:number;paid:number}):string|undefined{
  const has=(m:Mention)=>mentions.includes(m);
  if(has("price")&&has("payment"))return isDefaultSale(sale)?"flow-got-both-13":"flow-got-both";
  if(has("subtract"))return "flow-got-minus";
  if(has("count-up"))return "flow-got-countup";
  if(has("keep"))return "flow-got-keep";
  if(has("change"))return isDefaultSale(sale)?"flow-got-change-7":"flow-got-change";
  return undefined;
}
export function waterReply(mentions:readonly Mention[]):string|undefined{
  const has=(m:Mention)=>mentions.includes(m);
  if((has("air")||has("vapour"))&&has("cold"))return "flow-got-air-cold";
  if(has("air")||has("vapour"))return "flow-got-air";
  if(has("cold"))return "flow-got-cold";
  if(has("drops"))return "flow-got-drops";
  return undefined;
}
export function teachLine(scene:"stall"|"water",sale?:{price:number;paid:number}){
  if(scene==="water")return "flow-teach-spoon";
  return sale&&isDefaultSale(sale)?"flow-teach-shop-7":"flow-teach-shop";
}

export type ShopReaction="none"|"short"|"over"|"exact";
export function shopReaction(given:number,owed:number):ShopReaction{
  return given===owed?"exact":given>owed?"over":given>0?"short":"none";
}
/** Chikki's “too little” line names the sale only when a recording for that sale exists. */
export function shortLine(sale:{price:number;paid:number}){
  return sale.paid===20&&[13,15,17].includes(sale.price)?"flow-short-"+sale.price:"flow-short";
}

const copy:Record<Mention,string>={
  price:"the price",payment:"what was paid",change:"the change",subtract:"taking away",
  "count-up":"counting up",keep:"keeping the price",cold:"the cold spoon",air:"the air",vapour:"water vapour",drops:"the drops",
};
/** Plain words for the parent note: what the explanation mentioned. Never a grade. */
export function mentionSummary(heard:boolean,mentions:readonly Mention[]){
  if(!heard)return "Not heard";
  if(!mentions.length)return "Explained aloud — no key words heard";
  const parts=mentions.map(m=>copy[m]);
  const list=parts.length===1?parts[0]:parts.slice(0,-1).join(", ")+" and "+parts.at(-1);
  return "Explained aloud — mentioned "+list;
}
