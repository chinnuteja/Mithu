import {z} from "zod";
import {navigationCue,normaliseVoice,hasSpokenStop,type VoiceScope,type VoiceCue} from "./commands.ts";
import {asciiDigits,readNumbers} from "./numbers.ts";
import {chapterMove} from "./chapterVoice.ts";
import {isChapterId,showIds} from "../../packs/ids.ts";
import {chapterPacks,allPacks} from "../../packs/library.ts";
import type {ChapterMove} from "../../packs/chapterMoves.ts";
import type {Cue} from "../theatreIntent";
import type {Coin,Move} from "../../engine/shop";
import type {SpokenLanguage} from "./languages";

export type TurnCue=VoiceCue
 | {action:"recipe";move:ChapterMove}
 | {action:"compound";moves:Move[]}
 | {action:"goal";direction:"give"|"take";amount:number}
 | {action:"ask";topic:"why"|"change"|"given"}
 | {action:"chat"|"redirect"|"teach"|"second-try"}
 | {action:"choose-repair";index:0|1};
export type Repair={choices:[TurnCue,TurnCue]};
export type Decision={intent:"action"|"mode"|"navigate"|"question"|"explain"|"chat"|"unclear";layer:"local"|"AI"|"repair";cue?:TurnCue;repair?:Repair;terminal?:true};
export type VoiceContext={
  scope:VoiceScope;language?:SpokenLanguage;hints?:Record<string,Record<string,string[]>>;state?:{given?:number;owed?:number;price?:number;paid?:number;warm?:boolean;cold?:boolean};
};
const coin=(n:number|undefined):n is Coin=>n===1||n===2||n===5;
const decision=(intent:Decision["intent"],cue:TurnCue,layer:Decision["layer"]="local"):Decision=>({intent,cue,layer});
const uncertain:Decision={intent:"unclear",layer:"repair"};
const hold:Decision={...uncertain,terminal:true};
const repair=(one:TurnCue,two:TurnCue):Decision=>({...uncertain,repair:{choices:[one,two]}});

const give=/\b(give|add|pay|put|hand|return|slide|offer|pass|send|now|chhutta|chhutte|sikka|paisa|rupaye|dijiye|dena|dedo|de do|de|luta|lauta|do)\b|दे दो|देना|देना है|दो|दीजिए|डाल|सिक्का|रुपये|लौटा|ಕೊಡು|ಕೊಡಿ|ಹಾಕು|ಹಾಕಿ|ರೂಪಾಯಿ|ನಾಣ್ಯ|kodu|kodi/u;
const take=/\b(take|back|remove|wapas|hata|vaapas|nikaal)\b|वापस|निकाल|हटा|ಹಿಂದೆ|ತೆಗೆ|hind[e]|teged[u]?/u;
const cold=/\bcold\b|cool spoon|thand|thanda|ठंड|ठण्ड|ತಣ್ಣ|ಶೀತ|tann/u;
const warm=/\bwarm\b|\bhot\b|garam|गर्म|गरम|ಬೆಚ್ಚ|ಬಿಸಿ|bisi/u;
const vessel=/spoon|chamm?ach|चम्मच|ಚಮಚ|chamacha|\bcups?\b|\bglass\b|कप|गिलास|ಕಪ್|ಲೋಟ/u;

export function sensitiveTurn(text:string){
  return /\b(my name is|my address|address is|phone|email|password|aadhar|aadhaar|i live|i am from|my school|shut up|idiot|stupid|fuck|shit|kill|hurt|nude|sex)\b|मेरे घर|मेरा नाम|मेरा पता|फ़ोन|फोन नंबर|गाली|मार दो|बेवकूफ|ನನ್ನ ಹೆಸರು|ನನ್ನ ವಿಳಾಸ|ಮೊಬೈಲ್|ಅಸಭ್ಯ|ಕೊಲ್ಲು|ಮೂರ್ಖ|@|\d{6,}/iu.test(text);
}

function navigation(text:string,scope:VoiceScope){
  const c=navigationCue(text,scope);
  if(!c)return;
  const kind=["show","pin","role","back","language","stop","finish"].includes(c.action)?"navigate":"mode";
  return decision(kind,c);
}
const alternatives=/(?:^|\s)(?:or|ya|या|ಅಥವಾ)(?=\s|$)/u;

function guardedDirection(raw:string,t:string,scope:VoiceScope):Decision|undefined {
  const words=asciiDigits(raw.normalize("NFKC"));
  if(scope==="stall"&&/(?:[-−+]\s*₹?\s*\d|\d[.,]\d)/u.test(words))return hold;
  if(scope==="stall"&&/^(?:give|hand|take|add|pay|put)\b.*\b(?:no|sorry|rather)\b/u.test(t)){
    const values=readNumbers(t).map(n=>n.value);
    if(values.length===2&&coin(values[0])&&coin(values[1])&&values[0]!==values[1]){
      const action=take.test(t)?"take":"give";
      return repair({action,amount:values[0]},{action,amount:values[1]});
    }
    return hold;
  }
  if(/(?:^| )(?:don't|dont|do not|never|not|instead|without|nahi|nahin|mat|मत|नहीं|ಬೇಡ|beda)(?: |$)/u.test(t))return hold;
  if(/(?:^| )(?:ಮಾಡಬೇಡ|ಕೊಡಬೇಡ|ಹಾಕಬೇಡ|ಇಡಬೇಡ|ಕೊಡಬೇಡಿ|ಹಾಕಬೇಡಿ)(?: |$)/u.test(t))return hold;
  if((scope==="stall"||scope==="water")&&/^(?:can i|could i|should i|may i|what if (?:i|we)|is it (?:ok|okay) if (?:i|we)) (?:give|take|add|pay|put|place|move|remove|hand|return)\b/u.test(t))return hold;
  if(scope==="stall"&&/\b(?:coins?|rupee coins?|fives|twos|ones)\b/u.test(t)&&readNumbers(t).length>1&&!/\b(?:then|and|now)\b/u.test(t))return hold;
}

function moneyCue(t:string):Decision|undefined{
  const normalized=t.replace(/(?<=rupaye) do$|(?<=रुपये) दो$/u,"");
  const values=readNumbers(normalized).map(n=>n.value);
  if(!values.length||values.some(n=>n<1||n>80))return;
  const toTake=take.test(t)&&(!/\b(give|add|hand|put)\b/u.test(t)||/take|remove|वापस|ಹಿಂದೆ/u.test(t));
  const action=toTake?"take":"give";
  if(alternatives.test(t)){
    const choices=normalized.split(alternatives).map(part=>readNumbers(part)[0]?.value);
    if(choices.length===2&&coin(choices[0])&&coin(choices[1])){
      const [one,two]=choices;
      return repair({action,amount:one},{action,amount:two});
    }
    return uncertain;
  }
  if(values.length>1){
    if(values.length>8||!values.every(coin))return;
    const directions=t.split(/\b(?:then|now)\b|फिर|ನಂತರ/u).filter(x=>readNumbers(x).length);
    const moves=values.map((amount,i):Move=>({action:directions.length===values.length?(take.test(directions[i])?"take":"give"):action,amount}));
    return decision("action",{action:"compound",moves});
  }
  const amount=values[0];
  return decision("action",coin(amount)?{action,amount}:{action:"goal",direction:action,amount});
}

function hintsCue(text:string,ctx:VoiceContext):TurnCue|undefined{
  for(const group of Object.values(ctx.hints??{})){
    for(const [intent,words] of Object.entries(group)){
      if(!words.some(word=>{
        const hint=normaliseVoice(word);
        return text===hint||(" "+text+" ").includes(" "+hint+" ");
      }))continue;
      if(ctx.scope==="water"&&(intent==="cold"||intent==="warm"))return {action:intent};
      if(ctx.scope==="stall"&&intent==="swap")return {action:"swap"};
    }
  }
}

export function routeLocal(raw:string,ctx:VoiceContext):Decision {
  if(hasSpokenStop(raw))return decision("navigate",{action:"stop"});
  if(sensitiveTurn(raw))return decision("chat",{action:"redirect"});
  const t=normaliseVoice(raw);
  if(!t||t.length>280)return uncertain;
  if(/^(?:i (?:don't|do not|dont) (?:understand|get it)|samajh nahi(?: aaya)?|समझ नहीं आया|ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ)$/u.test(t))
    return decision("mode",{action:"help"});
  if(/^(?:can you )?(?:explain (?:that|it) again|say that again)$/u.test(t)&&ctx.scope!=="cards"&&ctx.scope!=="bow")
    return decision("question",{action:"ask",topic:"why"});
  const guarded=guardedDirection(raw,t,ctx.scope);
  if(guarded)return guarded;
  if(ctx.scope==="stall"&&/^how much (?:have i (?:given|paid)|did i give)\b/u.test(t))
    return decision("question",{action:"ask",topic:"given"});
  if(ctx.scope==="stall"&&/^why\b/u.test(t))
    return decision("question",{action:"ask",topic:"why"});
  const question=/^why\b|^how (?:much|many|did|does)\b|^what is\b|why is|\bkyu+n?\b|\bkitn[aei]\b|क्यों|कितना|कितने|ಯಾಕೆ|ಏಕೆ|ಎಷ್ಟು|yaake|eshtu/u;
  if(isChapterId(ctx.scope)&&!question.test(t)){
    const move=chapterMove(t,ctx.scope);
    if(move)return decision("action",{action:"recipe",move});
  }
  if(/what(?:'s| is) your name|who are you|sing (?:me )?(?:a )?song|tell (?:me )?a joke|hello|^hi$|^hey$|^namaste$|^नमस्कार$|^ನಮಸ್ಕಾರ$|gaana|गाना|ಹಾಡು/u.test(t))
    return decision("chat",{action:"chat"});
  if(ctx.scope==="stall"&&question.test(t)&&/change|money|given|hand|rup|paisa|chhut|छुट्ट|रुप|सिक्क|ಚಿಲ್ಲರೆ|ಹಣ|ರೂಪಾಯಿ/u.test(t))
    return decision("question",{action:"ask",topic:/gave|given|in (?:her|his|the) hand|दिया|ಕೊಟ್ಟ/u.test(t)?"given":"change"});
  if((ctx.scope==="stall"||ctx.scope==="water")&&/^(?:mithu's turn|mithus turn|mithu you try|let mithu try|मिठू की बारी|ಮಿಥುವಿನ ಸರದಿ)$/u.test(t))
    return decision("mode",{action:"second-try"});
  if(ctx.scope!=="cards"&&ctx.scope!=="bow"&&/^(teach mithu|explain to mithu|मिठू को समझाऊँ|ಮಿಥುವಿಗೆ ಹೇಳುತ್ತೇನೆ)$/u.test(t))return decision("mode",{action:"teach"});
  if((ctx.scope==="water"||ctx.scope==="stall")&&question.test(t)){
    if(/^(why|kyun?|क्यों|ಯಾಕೆ|ಏಕೆ)$/u.test(t)||/spoon|water|drops?|wet|cold|stays? dry| vapou?r|change|price|paisa|chammach|पानी|गीला|बूंद|चम्मच|ನೀರು|ಹನಿ|ಚಮಚ|ತಣ್ಣ/u.test(t))
      return decision("question",{action:"ask",topic:"why"});
    return decision("chat",{action:"chat"});
  }
  if(ctx.scope==="cards"){
    const parts=t.split(alternatives);
    if(parts.length===2){const a=navigationCue(parts[0],ctx.scope),b=navigationCue(parts[1],ctx.scope);
      if(a?.action==="show"&&b?.action==="show"&&a.scene!==b.scene)return repair(a,b);
    }
  }
  const option=repairSelection(t);if(option!==undefined)return decision("action",{action:"choose-repair",index:option});
  const nav=navigation(t,ctx.scope);if(nav)return nav;
  if(ctx.scope==="cards"||ctx.scope==="bow")return uncertain;
  if(isChapterId(ctx.scope)&&question.test(t))return decision("question",{action:"ask",topic:"why"});
  const simple: [RegExp,Cue["action"]][]=[
    [/\bundo\b|pehle jaisa|पहले जैसा|पूर्ववत|ಹಿಂದಿನದು|ರದ್ದು/u,"undo"],
    [/\bagain\b|restart|reset|dobara|फिर से|ಮತ್ತೆ/u,"again"],
    [/^watch$|dekho|देखो|ವೀಕ್ಷಿಸು/u,"watch"], [/^direct$|मेरी बारी|ನನ್ನ ಸರದಿ/u,"direct"],
    [/^play$|खेलो|ಆಡಿ/u,"play"], [/^help$|samajh nahi|समझ नहीं/u,"help"],
  ];
  for(const [pattern,action] of simple)if(pattern.test(t))return decision(action==="undo"?"action":"mode",{action} as Cue);
  if(ctx.scope==="water"){
    if(cold.test(t)&&warm.test(t))return repair({action:"cold"},{action:"warm"});
    const hint=hintsCue(t,ctx);if(hint)return decision("action",hint);
    if(cold.test(t)&&(vessel.test(t)||/^(cold|thanda|ठंडा|ತಣ್ಣಗೆ)$/u.test(t)))return decision("action",{action:"cold"});
    if(warm.test(t)&&(vessel.test(t)||/^(warm|garam|गरम|ಬಿಸಿ)$/u.test(t)))return decision("action",{action:"warm"});
    if(/(?:water vapou?r|vapou?r|जलवाष्प|ನೀರಾವಿ).*(?:cool|condens|ठंड|ತಣ್ಣ)/u.test(t))
      return decision("explain",{action:"label",idea:"vapour",words:"Water vapour"});
  }
  if(ctx.scope==="stall"){
    const hint=hintsCue(t,ctx);if(hint)return decision("action",hint);
    if(/swap|switch (?:roles|places)|badlo|अदला|बदलो|ಬದಲಾಯಿಸು|ಬದಲಿಸಿ/u.test(t))return decision("action",{action:"swap"});
    const numbers=readNumbers(t);
    const numericOnly=numbers.length>0&&t.split(" ").every(p=>numbers.some(n=>n.token===p)||/^[₹\p{N}]+$/u.test(p)||/^(and|or|aur|plus|और|या|ಮತ್ತು|ಅಥವಾ|rupees?|rupaye|rs|रुपये|ರೂಪಾಯಿ|please)$/u.test(p));
    if(give.test(t)||take.test(t)||numericOnly){
      const m=moneyCue(t);if(m)return m;
      if(!numbers.length)return repair({action:"give",amount:2},{action:"give",amount:5});
    }
  }
  return uncertain;
}

export function repairSelection(text:string){
  const t=normaliseVoice(text);
  if(/^(first|the first one|option one|pehla|पहला|ಮೊದಲದು|ಮೊದಲನೆಯದು)$/u.test(t))return 0 as const;
  if(/^(second|the second one|option two|doosra|दूसरा|ಎರಡನೆಯದು|ಎರಡನೇದು)$/u.test(t))return 1 as const;
}
export function cueLabel(c:TurnCue):string {
  if(c.action==="give"||c.action==="take")return (c.action==="give"?"Give ₹":"Take back ₹")+c.amount;
  if(c.action==="cold"||c.action==="warm")return (c.action==="cold"?"Cold":"Warm")+" spoon";
  if(c.action==="show")return allPacks[c.scene].title;
  return c.action;
}

/** A model can classify a bounded instruction. It cannot invent caption text or update state. */
export const aiRouteSchema=z.strictObject({
  intent:z.enum(["action","mode","navigate","question","explain","chat","unclear"]),
  recipeAction:z.enum(["give","take","cold","warm","undo","swap","control"]).nullable(),
  args:z.strictObject({amount:z.int().min(1).max(80).nullable(),
    target:z.enum([...showIds,"watch","direct","play","help","why","finish","back","change","given","vapour","first","second","greeting","reply","together","closing","peel","paper","jar","east","south","north","west","hear","fair","reason"]).nullable()}),
  confidence:z.number().min(0).max(1),
});
export type AiRoute=z.infer<typeof aiRouteSchema>;
export function allowedActions(scope:VoiceScope){
  if(scope==="stall")return ["give","take","swap","undo"];
  if(isChapterId(scope))return Object.keys(chapterPacks[scope].interactive?.controls??{});
  return scope==="water"?["cold","warm","undo"]:[];
}
export function adoptAi(result:AiRoute,ctx:VoiceContext,words:string):Decision{
  const guarded=guardedDirection(words,normaliseVoice(words),ctx.scope);
  if(guarded)return guarded;
  if(result.confidence<.8)return uncertain;
  const {intent,recipeAction,args}=result;
  if(intent==="action"&&recipeAction==="control"&&isChapterId(ctx.scope)&&args.target){
    const control=chapterPacks[ctx.scope].interactive?.controls[args.target];
    if(control)return decision(intent,{action:"recipe",move:control.move},"AI");
  }
  if(intent==="action"&&recipeAction&&recipeAction!=="control"&&allowedActions(ctx.scope).includes(recipeAction)){
    if(recipeAction==="give"||recipeAction==="take"){
      if(args.amount===null||!readNumbers(words).some(n=>n.value===args.amount))return uncertain;
      return decision(intent,coin(args.amount)?{action:recipeAction,amount:args.amount}:{action:"goal",direction:recipeAction,amount:args.amount},"AI");
    }
    return decision(intent,{action:recipeAction},"AI");
  }
  if(intent==="navigate"){
    if(args.target==="back")return decision(intent,{action:"back"},"AI");
    if((ctx.scope==="cards"||ctx.scope==="bow")&&showIds.some(id=>id===args.target)&&args.target!==null)
      return decision(intent,{action:"show",scene:args.target as typeof showIds[number]},"AI");
  }
  if(intent==="mode"&&(ctx.scope==="stall"||ctx.scope==="water")){
    if(args.target==="watch"||args.target==="direct"||args.target==="play"||args.target==="help"||args.target==="finish"||args.target==="why")
      return decision(intent,{action:args.target},"AI");
  }
  if(intent==="question"&&(ctx.scope==="stall"||ctx.scope==="water"))
    return decision(intent,{action:"ask",topic:args.target==="change"||args.target==="given"?args.target:"why"},"AI");
  if(intent==="explain"&&ctx.scope==="water"&&args.target==="vapour")
    return decision(intent,{action:"label",idea:"vapour",words:"Water vapour"},"AI");
  return intent==="chat"?decision(intent,{action:"chat"},"AI"):uncertain;
}
