import type {Decision} from "./router.ts";

type ShopTrace={before:number;after:number;owed:number;plan:readonly string[];evidence:readonly string[]};
export type TurnOutcome={change:string;layer?:"rule-blocked";shop?:ShopTrace};
export type RecognitionSource="sarvam"|"device"|"fixture";
export type HardwareTiming={speechEndToRequestMs?:number;sttMs?:number;understandingMs?:number;stageMs?:number;totalMs:number};
export type VoiceTrace={
  layer:"local"|"AI"|"repair"|"rule-blocked"|"grading";
  intent:Decision["intent"];action:string;change:string;timing:HardwareTiming;
  source?:RecognitionSource;engine?:string;shop?:ShopTrace;
};
export type RecognitionTrace={sttMs?:number;understandingMs?:number;source:RecognitionSource};
export type VoiceStatus={outcome:"heard"|"repair"|"rule-blocked"|"graded"|"unchecked"|"expired"|"busy"|"network"|"denied"|"unavailable"|"timed-out"};

export function createVoiceJournal() {
  let rows:readonly VoiceTrace[]=[];
  let last:VoiceStatus|undefined;
  const listeners=new Set<()=>void>();
  function notify(){for(const listener of listeners)listener();}
  return {
    get:()=>rows,
    status:()=>last,
    subscribe(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener);};},
    add(row:VoiceTrace){rows=[...rows,row].slice(-10);notify();},
    observe(status:VoiceStatus){last=status;notify();},
    clear(){if(rows.length||last){rows=[];last=undefined;notify();}},
  };
}
export type VoiceJournal=ReturnType<typeof createVoiceJournal>;
