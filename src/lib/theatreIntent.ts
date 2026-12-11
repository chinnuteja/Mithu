import {z} from "zod";
export const intentSchema = z.union([
  z.strictObject({action:z.enum(["give","take"]),amount:z.union([z.literal(1),z.literal(2),z.literal(5)])}),
  z.strictObject({action:z.enum(["swap","undo","help","stop","again"])})
]);
export type Intent = z.infer<typeof intentSchema>;
export type Cue = Intent | {action:"open"|"watch"|"direct"|"play"|"why"|"cold"|"warm"|"finish"|"rote"} | {action:"label";idea:"vapour"|"cooling"|"droplets"; words:string};
export function isStop(s:string) { return /(?:^|[^\p{L}\p{M}])(?:bas|bus|stop|बस|रुको|band karo)(?=$|[^\p{L}\p{M}])/iu.test(s); }
const amounts = [[1,/\b(one|ek|1)\b|एक|१/i],[2,/\b(two|do|2)\b|दो|२/i],[5,/\b(five|paanch|panch|5)\b|पाँच|पांच|५/i]] as const;
export function spokenAmount(s:string) {
  const text=s.replace(/(?:de|day) do\b|दे दो/gi,"give");
  const found=amounts.filter(([,pattern])=>pattern.test(text));
  if(found.length!==1 || /[036-9]|\d{2}|\b(three|four|six|seven|eight|nine|ten|twenty)\b|तीन|चार|सात|आठ|नौ|दस|बीस/i.test(text)) return;
  return found[0][0];
}
export function localCue(text:string, scene:string): Cue | undefined {
  const t=text.toLowerCase().trim();
  if(isStop(t)) return {action:"stop"};
  const controls = [
    ["open",/khol|खोल|open/],["undo",/undo|पूर्ववत|pehle jaisa/],["why",/why|kyu|क्यों/],["watch",/watch|dekho|देखना|देखूँ/],
    ["direct",/direct|मेरी बारी/],["play",/^play$|खेल/],["finish",/bow time|curtain|finish|पर्दा बंद/],["help",/help|samajh|मदद|समझ नहीं/],["again",/again|फिर से|dobara/]
  ] as const;
  for(const [action,p] of controls) if(p.test(t)) return {action};
  if(scene==="water") {
    if(/spoon|चम्मच|chamm?ach/.test(t)) {
      if(/cold|thand|ठंड|ठण्ड/.test(t)) return {action:"cold"};
      if(/warm|hot|gar[am]+|गरम|गर्म/.test(t)) return {action:"warm"};
    }
    if(/drops?|बूँद|बूंद|boond/.test(t)) return {action:"label",idea:"droplets",words:text};
    if(/cool|ठंड|thand/.test(t)) return {action:"label",idea:"cooling",words:text};
    if(/vapou?r|air|हवा|भाप|hawa/.test(t)) return {action:"label",idea:"vapour",words:text};
  }
  if(scene==="stall") {
    if(/swap|badlo|बदलो|अदला/.test(t)) return {action:"swap"};
    const amount=spokenAmount(t);
    if(amount && /back|take|wapas|वापस|हटा/.test(t)) return {action:"take",amount};
    if(amount && /give|now|add|दे|और|dijiye|do\b|ab\b/.test(t)) return {action:"give",amount};
  }
}

