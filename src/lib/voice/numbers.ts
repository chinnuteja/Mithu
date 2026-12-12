import {normaliseVoice} from "./commands.ts";

const vocab = [
 "zero shunya shoonya शून्य ಸೊನ್ನೆ sonne",
 "one ek एक ondu ಒಂದು",
 "two do दो eradu ಎರಡು",
 "three teen तीन mooru muru ಮೂರು",
 "four char chaar चार naalku nalku ನಾಲ್ಕು",
 "five paanch panch पाँच पांच paach aidu aydu ಐದು",
 "six chhe che छह छः aaru aru ಆರು",
 "seven saat sat सात eelu elu ಏಳು",
 "eight aath ath आठ entu ಎಂಟು",
 "nine nau nav नौ ombattu ಒಂಬತ್ತು",
 "ten das दस hattu ಹತ್ತು",
 "eleven gyarah gyara ग्यारह hannondhu hannondu ಹನ್ನೊಂದು",
 "twelve barah bara बारह hanneradu ಹನ್ನೆರಡು",
 "thirteen terah tera तेरह hadimooru ಹದಿಮೂರು",
 "fourteen chaudah चौदह hadinaalku hadinalku ಹದಿನಾಲ್ಕು",
 "fifteen pandrah pandra पंद्रह पन्द्रह hadinaidu ಹದಿನೈದು",
 "sixteen solah सोलह hadinaaru ಹದಿನಾರು",
 "seventeen satrah सत्रह hadineelu ಹದಿನೇಳು",
 "eighteen atharah अठारह hadinentu ಹದಿನೆಂಟು",
 "nineteen unnis unnees उन्नीस hatthombattu ಹತ್ತೊಂಬತ್ತು",
 "twenty bees bis बीस ippattu ಇಪ್ಪತ್ತು",
];
const aliases=new Map(vocab.flatMap((row,n)=>row.split(" ").map(s=>[s,n] as const)));
for(const [word,n] of [["thirty",30],["forty",40],["fifty",50],["sixty",60],["seventy",70],["eighty",80],["pachaas",50],["पचास",50],["ಐವತ್ತು",50]] as const)
  aliases.set(word,n);

export function asciiDigits(text:string){
  return text.replace(/[०-९೦-೯]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=0xce6?0xce6:0x966)));
}
export type SpokenNumber={value:number;token:string};
export function readNumbers(input:string):SpokenNumber[]{
  const value=asciiDigits(input);
  if(/(?:^|\s)-\s*\d|\d[.,]\d/u.test(value))return [];
  const words=normaliseVoice(value).replace(/₹/g," ").split(" ");
  const result:SpokenNumber[]=[];
  for(let i=0;i<words.length;i++){
    const token=words[i], previous=words[i-1];
    // Hindi "de do" is an imperative, not a second denomination.
    if(token==="do"&&previous==="de"||token==="दो"&&previous==="दे")continue;
    let n=/^\d+$/u.test(token)?Number(token):aliases.get(token);
    if(n===undefined||!Number.isSafeInteger(n))continue;
    const tail=aliases.get(words[i+1]);
    if(n>=20&&n%10===0&&tail!==undefined&&tail>0&&tail<10&&/^(twenty|thirty|forty|fifty|sixty|seventy|eighty)$/u.test(token)){
      n+=tail;i++;
    }
    result.push({value:n,token});
  }
  return result;
}
