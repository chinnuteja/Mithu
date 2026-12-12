import {z} from "zod";
import {liveConfig} from "@/lib/live/config";
import {admit,boundedForm,startTheatreScene,theatreSceneOpen} from "@/lib/live/server";
import {transcribe} from "@/lib/live/providers";
import {durationOfWav} from "@/lib/live/wav";
import {packs} from "@/lib/theatre";
import {isSpokenLanguage} from "@/lib/voice/languages";
import {understand} from "@/lib/voice/understand";
import {ideaIdSchema,rubricFor,couldNotJudge,LIVE_EXPLANATION_DEADLINE_MS} from "@/lib/explainRubric";
import {gradeExplanation} from "@/lib/gradeExplanation";
import {hasSpokenStop} from "@/lib/voice/commands";

const reply=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const position=z.strictObject({
  given:z.int().min(0).max(1000).optional(),owed:z.int().min(0).max(1000).optional(),
  price:z.int().positive().max(1000).optional(),paid:z.int().positive().max(1000).optional(),
  warm:z.boolean().optional(),cold:z.boolean().optional(),
});

function readPosition(input:FormDataEntryValue|null|undefined) {
  if(typeof input!=="string"||input.length>320)return;
  try{return position.parse(JSON.parse(input));}catch{return undefined;}
}

export async function POST(request:Request) {
  const config=liveConfig();
  if(!config.configured&&!config.mock)return reply({error:"unavailable"},503);
  const origin=request.headers.get("origin");
  if(request.headers.get("sec-fetch-site")==="cross-site"||origin&&URL.parse(origin)?.host!==(request.headers.get("host")||new URL(request.url).host))
    return reply({error:"origin"},403);
  const form=await boundedForm(request),scene=form?.get("scene");
  if(scene!=="water"&&scene!=="stall"&&scene!=="cards"&&scene!=="bow")return reply({error:"scene"},400);
  const now=Date.now();
  if(form?.get("action")==="start"){
    const token=startTheatreScene(request,config,now);
    return token?reply({token}):reply({error:"limit"},429);
  }
  if(!theatreSceneOpen(form?.get("token"),now))return reply({error:"ended"},410);
  const wav=form?.get("file");
  if(!(wav instanceof Blob)||!durationOfWav(await wav.arrayBuffer()))return reply({error:"audio"},400);
  if(!admit(request,false,config,now))return reply({error:"busy"},429);

  const hints=scene==="stall"||scene==="water"?packs[scene].voiceHints:undefined;
  const language=form?.get("language");
  const keyterms=[...new Set(["Mithu","Chikki","Tinku","bas","ruko","Guava Shop","Magic Spoon",
    ...Object.values(hints?.en??{}).flat(),...Object.values(hints?.hi??{}).flat(),...Object.values(hints?.kn??{}).flat()])];
  const target=ideaIdSchema.safeParse(form?.get("explain"));
  try {
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(target.success?LIVE_EXPLANATION_DEADLINE_MS:12_000)]);
    const speechStart=performance.now();
    const words=config.mock?{water:"put out a cold spoon",stall:"give five",cards:"guava shop",bow:"me"}[scene]:
      await transcribe(config,wav,signal,keyterms);
    const sttMs=Math.round(performance.now()-speechStart),routingStart=performance.now();
    if(target.success&&(scene==="stall"||scene==="water")&&rubricFor(scene,target.data)&&!hasSpokenStop(words)){
      const grade=config.mock?couldNotJudge:await gradeExplanation({scene,idea:target.data,utterance:words,state:readPosition(form?.get("position")),
        language:isSpokenLanguage(language)?language:undefined},config,signal);
      return reply({grade});
    }
    const decision=await understand(words,{scope:scene,language:isSpokenLanguage(language)?language:undefined,
      hints,state:readPosition(form?.get("position"))},config,signal);
    const trace={sttMs,understandingMs:Math.round(performance.now()-routingStart)};
    return reply(form?.get("voiceProtocol")==="4"?{cue:decision.cue??null,decision,trace}:{cue:decision.cue??null});
  } catch {return reply({error:"unheard"},503);}
}
