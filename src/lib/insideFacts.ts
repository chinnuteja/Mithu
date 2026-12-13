import en from "../../content/voice-tests/en.json" with {type:"json"};
import hi from "../../content/voice-tests/hi.json" with {type:"json"};
import hiRoman from "../../content/voice-tests/hi-roman.json" with {type:"json"};
import hinglish from "../../content/voice-tests/hinglish.json" with {type:"json"};
import kn from "../../content/voice-tests/kn.json" with {type:"json"};
import phase6 from "../../content/voice-tests/phase6.json" with {type:"json"};
import explainCore from "../../content/explain-tests/core.json" with {type:"json"};
import explainUnseen from "../../content/explain-tests/unseen.json" with {type:"json"};
import explainCore6 from "../../content/explain-tests/phase6-core.json" with {type:"json"};
import explainUnseen6 from "../../content/explain-tests/phase6-unseen.json" with {type:"json"};
import {allPacks} from "@/packs/library";
import {simulatePack} from "@/packs/check";
import {routeLocal,type Decision} from "@/lib/voice/router";
import {showIds} from "@/packs/ids";

/**
 * Figures for /inside, computed from the repository when the page is built, so they match this build.
 * Scoring mirrors scripts/eval-voice.mjs (local router, the path used when model routing is off).
 */
type Fixture={id:string;language:string;scope:string;expected:string;text:string;audio?:boolean};
const fixtures=[en,hi,hiRoman,hinglish,kn,phase6].flat() as Fixture[];

function signature({cue,repair}:Decision){
  if(!cue)return repair?"repair":"unclear";
  const c=cue as Record<string,unknown>&{action:string};
  if(c.action==="recipe")return "recipe:"+Object.values(c.move as object).join(":");
  if(c.action==="compound")return "compound:"+(c.moves as {action:string;amount:number}[]).map(m=>m.action+m.amount).join(",");
  if(c.action==="goal")return "goal:"+c.direction+":"+c.amount;
  const argument=c.amount??c.scene??c.pin??c.role??c.language??c.topic;
  return argument===undefined?c.action:c.action+":"+argument;
}

function voiceRouting(){
  const language=(value:string)=>value==="en"?"en":value==="kn"?"kn":"hi";
  const hints=allPacks as Record<string,{voiceHints?:unknown}>;
  const passed=fixtures.filter(row=>signature(routeLocal(row.text,{scope:row.scope,language:language(row.language),
    hints:hints[row.scope]?.voiceHints,
    state:row.scope==="stall"?{given:0,price:13,paid:20,owed:7}:row.scope==="water"?{warm:false,cold:false}:undefined} as Parameters<typeof routeLocal>[1]))===row.expected).length;
  return {passed,total:fixtures.length,languages:new Set(fixtures.map(f=>f.language)).size,withAudio:fixtures.filter(f=>f.audio).length};
}

function simulations(){
  const all=showIds.map(id=>simulatePack(allPacks[id]));
  const sum=(key:keyof (typeof all)[number])=>all.reduce((n,r)=>n+r[key],0);
  return {packs:all.length,runs:sum("runs"),goals:sum("goals"),deadEnds:sum("deadEnds"),violations:sum("violations")};
}

function review(){
  // Count Hindi and Kannada translations flagged for fluent review (English flags are counted separately).
  let lines=0;
  const walk=(value:unknown,key?:string):void=>{
    if(Array.isArray(value)){value.forEach(item=>walk(item));return;}
    if(!value||typeof value!=="object")return;
    const record=value as Record<string,unknown>;
    if(record.review==="needs fluent review"&&(key==="hi"||key==="kn"))lines++;
    for(const [k,v] of Object.entries(record))walk(v,k);
  };
  showIds.forEach(id=>walk(allPacks[id]));
  const drafts=showIds.filter(id=>allPacks[id].status).map(id=>allPacks[id].title);
  return {lines,drafts,shows:showIds.length};
}

export function insideFacts(){
  return {
    voice:voiceRouting(),
    simulation:simulations(),
    review:review(),
    explanationFixtures:[explainCore,explainUnseen,explainCore6,explainUnseen6].flat().length,
  };
}
