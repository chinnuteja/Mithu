import {z} from "zod";
import {liveConfig,theatreCapabilities} from "@/lib/live/config";
import {admitTheatreTurn,boundedForm,startTheatreScene,theatreSceneOpen} from "@/lib/live/server";
import {ProviderError,transcribe} from "@/lib/live/providers";
import {durationOfWav} from "@/lib/live/wav";
import {allPacks} from "@/packs/library";
import {isShowId} from "@/packs/ids";
import {isSpokenLanguage} from "@/lib/voice/languages";
import {understand} from "@/lib/voice/understand";
import {ideaIdSchema,rubricFor,couldNotJudge,LIVE_EXPLANATION_DEADLINE_MS,LIVE_DIRECTION_DEADLINE_MS} from "@/lib/explainRubric";
import {gradeExplanation} from "@/lib/gradeExplanation";
import {hasSpokenStop} from "@/lib/voice/commands";
import {explainMentions} from "@/lib/storyFlow";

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
  const started=performance.now();
  const config=liveConfig(),capabilities=theatreCapabilities(config);
  if(!capabilities.transcription)return reply({error:"unavailable"},503);
  const origin=request.headers.get("origin");
  if(request.headers.get("sec-fetch-site")==="cross-site"||origin&&URL.parse(origin)?.host!==(request.headers.get("host")||new URL(request.url).host))
    return reply({error:"origin"},403);
  const form=await boundedForm(request),scene=form?.get("scene");
  if(!isShowId(scene)&&scene!=="cards"&&scene!=="bow")return reply({error:"scene"},400);
  const now=Date.now();
  if(form?.get("action")==="start"){
    const token=startTheatreScene(request,config,now);
    return token?reply({token}):reply({error:"limit"},429);
  }
  const token=form?.get("token");
  if(typeof token!=="string"||!theatreSceneOpen(token,now))return reply({error:"ended"},410);
  const requestedIdea=form?.get("explain");
  const target=ideaIdSchema.safeParse(requestedIdea);
  if(requestedIdea!==null&&(!target.success||!isShowId(scene)||!rubricFor(scene,target.data)))
    return reply({error:"explanation"},400);
  if(target.success&&!capabilities.grading)return reply({error:"grading-disabled"},409);
  // Story explanations: only which ideas were mentioned comes back, never the words. No model is used.
  const hear=form?.get("hear")==="explain"&&(scene==="stall"||scene==="water")?scene:undefined;
  const wav=form?.get("file");
  if(!(wav instanceof Blob)||!durationOfWav(await wav.arrayBuffer()))return reply({error:"audio"},400);
  if(!admitTheatreTurn(request,token,config,now))return reply({error:"busy"},429);

  const hints=isShowId(scene)?allPacks[scene].voiceHints:undefined;
  const language=form?.get("language");
  const keyterms=[...new Set(["Mithu","Chikki","Tinku","bas","ruko","Guava Shop","Magic Spoon",
    ...Object.values(hints?.en??{}).flat(),...Object.values(hints?.hi??{}).flat(),...Object.values(hints?.kn??{}).flat()])];
  const budget=target.success||hear?LIVE_EXPLANATION_DEADLINE_MS:LIVE_DIRECTION_DEADLINE_MS;
  const signal=AbortSignal.any([request.signal,AbortSignal.timeout(Math.max(0,Math.floor(budget-(performance.now()-started))))]);
  try {
    signal.throwIfAborted();
    const speechStart=performance.now();
    const words=config.mock?{water:"put out a cold spoon",stall:"give five",cards:"guava shop",bow:"me","talking-toys":"drum says hello","taking-charge-of-waste":"recycle paper","maps-and-locations":"east two","decision-of-the-panchayat":"hear both"}[scene]:
      await transcribe(config,wav,signal,keyterms);
    signal.throwIfAborted();
    const sttMs=Math.round(performance.now()-speechStart),routingStart=performance.now();
    if(hear){
      const trace={source:config.mock?"fixture":"sarvam",...(config.mock?{}:{sttMs}),understandingMs:Math.round(performance.now()-routingStart)};
      if(hasSpokenStop(words))return reply({cue:{action:"stop"},trace});
      const sale=readPosition(form?.get("position"));
      return reply({heard:words.trim().length>0,mentions:explainMentions(hear,words,{price:sale?.price,paid:sale?.paid}),trace});
    }
    if(target.success&&isShowId(scene)&&rubricFor(scene,target.data)&&!hasSpokenStop(words)){
      const grade=config.mock?couldNotJudge:await gradeExplanation({scene,idea:target.data,utterance:words,state:readPosition(form?.get("position")),
        language:isSpokenLanguage(language)?language:undefined},config,signal);
      signal.throwIfAborted();
      return reply({grade,trace:{source:config.mock?"fixture":"sarvam",...(config.mock?{}:{sttMs}),understandingMs:Math.round(performance.now()-routingStart)}});
    }
    const decision=await understand(words,{scope:scene,language:isSpokenLanguage(language)?language:undefined,
      hints,state:readPosition(form?.get("position"))},config,signal,capabilities.modelRouting);
    signal.throwIfAborted();
    const trace={source:config.mock?"fixture":"sarvam",...(config.mock?{}:{sttMs}),understandingMs:Math.round(performance.now()-routingStart)};
    return reply(form?.get("voiceProtocol")==="4"?{cue:decision.cue??null,decision,trace}:{cue:decision.cue??null});
  } catch(error){
    if(request.signal.aborted)return reply({error:"ended"},410);
    if(error instanceof ProviderError&&error.status===429)return reply({error:"busy"},429);
    if(target.success)return reply({grade:couldNotJudge});
    if(hear)return reply({heard:false,mentions:[]});
    return reply({error:signal.aborted?"timed-out":"unheard"},signal.aborted?504:503);
  }
}
