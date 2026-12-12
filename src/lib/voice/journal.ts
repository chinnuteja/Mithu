import {normaliseVoice} from "./commands.ts";
import {readNumbers} from "./numbers.ts";
import {sensitiveTurn,type Decision} from "./router.ts";

export type TurnOutcome={change:string;layer?:"rule-blocked"};
export type HardwareTiming={speechEndToRequestMs:number;sttMs:number;understandingMs:number;stageMs:number;totalMs:number};
export type VoiceTrace={
  transcript:string;layer:"local"|"AI"|"repair"|"rule-blocked";
  intent:Decision["intent"];action:string;change:string;timing:HardwareTiming;
};
export type RecognitionTrace={transcript:string;sttMs:number;understandingMs:number};
const vocabulary=new Set(("please give her him chikki mithu tinku mouse guava shop the one magic spoon show water i will do it my turn just watch help me free play why did it happen how much change now and then put out a warm cold take back in hand let try over there add rupee rupees rs undo again finish bow time stop bas ruko paani wala chammach garam thanda paisa rupaye de dedo lauta do angrezi hindi kannada english pick first second or swap roles what is your name who are you sing song " +
  "बस रुको पानी चम्मच ठंडा गरम सिक्का रुपये दे दीजिए वापस लेना दो और या दुकान अमरूद मदद मैं पहली दूसरा क्यों " +
  "ಸಾಕು ನಿಲ್ಲಿಸಿ ಚಮಚ ತಣ್ಣನೆಯ ಬೆಚ್ಚಗಿನ ನೀರು ಅಂಗಡಿ ನಾಣ್ಯ ರೂಪಾಯಿ ಕೊಡು ಕೊಡಿ ಹಿಂದೆ ಯಾಕೆ ಎಷ್ಟು ಮತ್ತೆ").split(" "));

/** Keep command words for debugging; strip unrecognised tokens rather than logging raw speech. */
export function safeTranscript(words:string,decision:Decision){
  if(!words.trim())return "—";
  if(sensitiveTurn(words)||decision.cue?.action==="redirect")return "[private speech removed]";
  if(decision.intent==="unclear"&&!decision.repair)return "[unclear speech withheld]";
  return normaliseVoice(words).split(" ").slice(0,28).map(token=>{
    if(vocabulary.has(token))return token;
    const numeric=readNumbers(token);
    return numeric.length===1&&numeric[0].value<=80?token:"[…]";
  }).join(" ").replace(/(?:\[ ?…\] ){2,}/gu,"[…] ");
}

export function createVoiceJournal() {
  let rows:readonly VoiceTrace[]=[];
  const listeners=new Set<()=>void>();
  function update(next:readonly VoiceTrace[]){
    rows=next;
    for(const listener of listeners)listener();
  }
  return {
    get:()=>rows,
    subscribe(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener);};},
    add(row:VoiceTrace){update([...rows,row].slice(-10));},
    clear(){if(rows.length)update([]);},
  };
}
export type VoiceJournal=ReturnType<typeof createVoiceJournal>;
