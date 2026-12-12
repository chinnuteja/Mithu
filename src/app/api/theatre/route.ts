import { liveConfig } from "@/lib/live/config";
import {admit,boundedForm,startTheatreScene,theatreSceneOpen} from "@/lib/live/server";
import {transcribe,llm} from "@/lib/live/providers";
import {durationOfWav} from "@/lib/live/wav";
import {intentSchema,localCue,spokenAmount} from "@/lib/theatreIntent";
import {packs} from "@/lib/theatre";
import {navigationCue} from "@/lib/voice/commands";
const reply=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
/**
 * `action=start` opens a live scene and counts toward MAX_SESSIONS_PER_DAY.
 * Turns must carry that scene's token. Audio is transcribed and dropped; nothing is stored.
 */
export async function POST(request:Request) {
  const config=liveConfig();
  if(!config.configured && !config.mock) return reply({error:"unavailable"},503);
  const origin=request.headers.get("origin");
  if(request.headers.get("sec-fetch-site")==="cross-site" || origin && URL.parse(origin)?.host!==(request.headers.get("host") || new URL(request.url).host)) return reply({error:"origin"},403);
  const data=await boundedForm(request);
  const scene=data?.get("scene");
  if(scene!=="water" && scene!=="stall" && scene!=="cards" && scene!=="bow") return reply({error:"scene"},400);
  const now=Date.now(), hints=scene==="stall"||scene==="water"?packs[scene].voiceHints:undefined;
  const keyterms=[...new Set(["Mithu","Chikki","Tinku","bas","amrood","guava","spoon","chammach","rupaye","give","take","wapas",
    ...Object.values(hints?.en??{}).flat(),...Object.values(hints?.hi??{}).flat(),...Object.values(hints?.kn??{}).flat()])];
  if(data?.get("action")==="start"){
    const token=startTheatreScene(request,config,now);
    return token?reply({token}):reply({error:"limit"},429);
  }
  if(!theatreSceneOpen(data?.get("token"),now)) return reply({error:"ended"},410);
  const wav=data?.get("file");
  if(!(wav instanceof Blob) || !durationOfWav(await wav.arrayBuffer())) return reply({error:"audio"},400);
  if(!admit(request,false,config,now)) return reply({error:"busy"},429);
  try {
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(12000)]);
    const words=config.mock ? ({water:"put out a cold spoon",stall:"give five",cards:"guava shop",bow:"me"}[String(scene)] ?? "") :
      await transcribe(config,wav,signal,keyterms);
    const direct=navigationCue(words,scene)??(scene==="stall"||scene==="water"?localCue(words,scene):undefined);
    if(direct) return reply({cue:direct});
    const amount=spokenAmount(words);
    if(scene==="stall" && amount && !config.mock) {
      const result=await llm(config,"Classify an explicit coin instruction only. Return a give or take action and the one coin denomination named. Do no calculations. Return help for unclear speech. Never infer other commands.",{words},intentSchema,signal);
      if("amount" in result && result.amount===amount) return reply({cue:result});
    }
    return reply({cue:null});
  } catch {return reply({error:"unheard"},503);}
}
