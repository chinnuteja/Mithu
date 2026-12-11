import lines from "@/data/theatreLines.json";
import durations from "@/data/theatreDurations.json";
import type {DemoCall} from "./types";
import type {Scene} from "./propBox";
import {move,startStall} from "./stall";
export const scripts = {stall:lines.filter(l=>l.scene==="stall"),water:lines.filter(l=>l.scene==="water")};
export const line=(id:string)=>lines.find(l=>l.id===id)!;
const timings:Record<string,number>=durations;
/** Show Cards. `tagline` is for children; `subject`, `book` and `url` are for grown-ups only. */
export const showCards={
  stall:{title:"Guava Shop",tagline:"Give the right change",subject:"Class 3 · Maths",book:"Maths Mela – Give and Take",url:"https://ncert.nic.in/textbook/pdf/cemm112.pdf"},
  water:{title:"Magic Spoon",tagline:"Where do the drops come from?",subject:"Class 5 · EVS",book:"Our Wondrous World – Water: The Essence of Life",url:"https://ncert.nic.in/textbook/pdf/eeev101.pdf"}
};
function makeCall(scene:Scene):DemoCall {
  const turns=scripts[scene].map(l=>({id:l.id,durationMs:timings[l.id]||4000,audioDurationMs:timings[l.id],audioSrc:"/theatre/"+l.id+".mp3",speaker:l.voice==="child"?"child" as const:"mithu" as const,hinglish:l.hi,english:l.en,effect:"none" as const,featherUpdates:[]}));
  const gapMs=scene==="stall"?Math.max(450,Math.round((67000-turns.reduce((n,t)=>n+t.durationMs,0))/(turns.length-1))):650;
  return {id:scene,chapterId:scene,gapMs,skipToTurnId:turns[0].id,openingNote:"",ideas:[],turns};
}
export const calls={stall:makeCall("stall"),water:makeCall("water")};
export function shopFrame(index:number){
  let s=startStall();
  for(const l of scripts.stall.slice(0,index+1)){
    if(l.beat==="give5")s=move(s,{action:"give",amount:5});
    if(l.beat==="pair")for(const c of [2,2] as const)s=move(s,{action:"give",amount:c});
    if(l.beat==="take2")s=move(s,{action:"take",amount:2});
  }return s;
}

