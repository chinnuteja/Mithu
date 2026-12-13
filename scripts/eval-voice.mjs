import { readFile, readdir, writeFile, mkdtemp } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { liveConfig } from "../src/lib/live/config.ts";
import { transcribe } from "../src/lib/live/providers.ts";
import {allPacks} from "../src/packs/library.ts";
import { routeLocal } from "../src/lib/voice/router.ts";
import { understand } from "../src/lib/voice/understand.ts";
import { KeywordEar,matchKeyword } from "../src/lib/keywordEar.ts";

const flags=new Set(process.argv.slice(2));
try { process.loadEnvFile(".env"); } catch { /* Keyless runs use the same local router. */ }
const config=liveConfig();
const useAi=!flags.has("--local")&&Boolean(config.provider&&config.llmKey&&!config.mock);
const read=async file=>JSON.parse(await readFile(file,"utf8"));
const dir="content/voice-tests";
const fixtures=(await Promise.all((await readdir(dir)).sort().filter(n=>n.endsWith(".json")).map(n=>read(join(dir,n))))).flat();
if(fixtures.length<200 || new Set(fixtures.map(f=>f.id)).size!==fixtures.length)
  throw new Error("Expected at least 200 separately identified voice fixtures");
const hints=Object.fromEntries(Object.entries(allPacks).map(([scene,pack])=>[scene,pack.voiceHints]));
const language=value=>value==="en"?"en":value==="kn"?"kn":"hi";
function signature({cue,repair}){
  if(!cue)return repair?"repair":"unclear";
  if(cue.action==="recipe")return "recipe:"+Object.values(cue.move).join(":");
  if(cue.action==="compound")return "compound:"+cue.moves.map(m=>m.action+m.amount).join(",");
  if(cue.action==="goal")return "goal:"+cue.direction+":"+cue.amount;
  const argument=cue.amount??cue.scene??cue.pin??cue.role??cue.language??cue.topic;
  return argument===undefined?cue.action:cue.action+":"+argument;
}
async function score(row,words=row.text,live=false){
  const context={scope:row.scope,language:language(row.language),hints:hints[row.scope],
    state:row.scope==="stall"?{given:0,price:13,paid:20,owed:7}:row.scope==="water"?{warm:false,cold:false}:undefined};
  const start=performance.now();
  const decision=live?await understand(words,context,config,AbortSignal.timeout(8500)):routeLocal(words,context);
  const got=signature(decision);
  return {...row,pack:row.pack??row.scope,got,ok:got===row.expected,layer:decision.layer,ms:performance.now()-start};
}
async function pool(items,workers,fn){
  const output=new Array(items.length);let cursor=0;
  await Promise.all(Array.from({length:workers},async()=>{
    while(cursor<items.length){const i=cursor++;output[i]=await fn(items[i],i);}
  }));
  return output;
}
const pct=(values,p)=>{
  if(!values.length)return "—";
  const sorted=[...values].sort((a,b)=>a-b);
  return sorted[Math.ceil(sorted.length*p)-1].toFixed(2);
};
const success=rows=>rows.filter(r=>r.ok).length;
const fraction=rows=>success(rows)+"/"+rows.length;
function table(rows,key){
  const content=[...new Set(rows.map(r=>r[key]))].sort().map(label=>{
    const group=rows.filter(r=>r[key]===label),times=group.map(r=>r.ms).filter(Number.isFinite);
    return [label,fraction(group),(100*success(group)/group.length).toFixed(1)+"%",
      ...["local","AI","repair"].map(layer=>group.filter(r=>r.layer===layer).length),pct(times,.5),pct(times,.95)];
  });
  return "| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |\n"+
    content.map(row=>"| "+row.join(" | ")+" |").join("\n");
}
function section(title,rows){
  return "## "+title+" · "+fraction(rows)+"\n\n### By language\n\n"+table(rows,"language")+"\n\n### By category\n\n"+table(rows,"category")+"\n\n### By pack or shared scope\n\n"+table(rows,"pack")+"\n\n";
}
const local=await pool(fixtures,1,row=>score(row));
const live=useAi?await pool(fixtures,4,row=>score(row,row.text,true)):[];

async function syntheticSpeech(rows){
  if(rows.length!==30)throw new Error("Expected exactly 30 synthetic speech fixtures");
  const scratch=await mkdtemp(join(tmpdir(),"mithu-voice-eval-"));
  const ffmpeg=process.env.FFMPEG_PATH||createRequire(import.meta.url)("ffmpeg-static");
  const templates=await read("src/data/keywordTemplates.json");
  const speakers={
    en:["aparna_en_edtech","dev_en_conversational","nupur_en_kids"],
    hi:["roopa_hi_companion","advait_hi_character","chhavi_hi_kids"],
    kn:["chaitra_kn_conversation","chetan_kn_conversation","chhavi_hi_kids"],
  };
  const results=await pool(rows,3,async(row,index)=>{
    const lang=language(row.language),speaker=speakers[lang][index%3];
    const source=join(scratch,row.id+".mp3"),wav=join(scratch,row.id+".wav");
    try{
      let response;
      for(let attempt=0;attempt<4;attempt++){
        response=await fetch("https://api.sarvam.ai/text-to-speech",{
          method:"POST",headers:{"Content-Type":"application/json","api-subscription-key":config.sarvamKey},
          body:JSON.stringify({text:row.text,language_code:lang+"-IN",speaker,model:"bulbul:v4-flash",
            output_audio_codec:"mp3",speech_sample_rate:24000,pace:.96}),signal:AbortSignal.timeout(15000),
        });
        if(response.ok||![429,500,502,503,504].includes(response.status))break;
        await delay(900*(attempt+1));
      }
      if(!response?.ok)throw new Error("TTS HTTP "+response?.status);
      const {audios}=await response.json();
      if(!audios?.[0])throw new Error("Empty TTS");
      await writeFile(source,Buffer.from(audios[0],"base64"));
      const decoded=spawnSync(ffmpeg,["-y","-loglevel","error","-i",source,"-af","adelay=250,apad=pad_dur=0.65","-ac","1","-ar","16000","-c:a","pcm_s16le",wav]);
      if(decoded.status!==0)throw new Error("Audio conversion failed: "+(decoded.error?.message??decoded.stderr?.toString().trim()));
      const pcm=spawnSync(ffmpeg,["-loglevel","error","-i",wav,"-f","f32le","pipe:1"]).stdout;
      let keywordStop=false;
      const samples=new Float32Array(pcm.buffer.slice(pcm.byteOffset,pcm.byteOffset+pcm.byteLength)),ear=new KeywordEar();
      for(let i=0;i<samples.length;i+=1024)ear.push(samples.subarray(i,i+1024),frames=>{
        keywordStop ||= matchKeyword(frames,templates,["stop"])==="stop";
      });
      const file=new Blob([await readFile(wav)],{type:"audio/wav"}),start=performance.now();
      const words=await transcribe(config,file,AbortSignal.timeout(14000),["bas","ruko","Guava Shop","Magic Spoon","Chikki",
        ...Object.values(hints[row.scope]?.en??{}).flat(),...Object.values(hints[row.scope]?.hi??{}).flat(),...Object.values(hints[row.scope]?.kn??{}).flat()]);
      const sttMs=performance.now()-start;
      return {...await score(row,words,useAi),sttMs,words,keywordStop,speaker};
    }catch(error){return {...row,ok:false,got:"provider error",words:error.message,layer:"repair",sttMs:null,speaker};}
  });
  console.log("Synthetic WAVs: "+scratch);
  return results;
}
const audio=flags.has("--audio")&&config.sarvamKey?await syntheticSpeech(fixtures.filter(r=>r.audio)):[];
if(flags.has("--audio")&&audio.length===0)throw new Error("Synthetic evaluation requires a Sarvam key");
const misses=rows=>rows.filter(row=>!row.ok).map(row=>"- "+row.id+" · "+row.text+" → "+row.got+" (expected "+row.expected+")"+
  (row.words?" · STT/service: "+row.words:"")).join("\n")||"None.";
let report="# Voice routing evaluation\n\n"+fixtures.length+
  " authored transcript cases. The score requires the expected typed action, amount, order or repair result. All audio fixtures are synthetic.\n\n"+
  section("Local transcript router",local);
if(live.length)report+=section("Local and AI routing",live);
if(audio.length){
  const measured=audio.filter(r=>r.sttMs!==null),stops=measured.filter(r=>r.expected==="stop"),others=measured.filter(r=>r.expected!=="stop");
  report+=section("Synthetic speech through Sarvam STT",audio);
  report+="STT p50 "+pct(measured.map(r=>r.sttMs),.5)+" ms and p95 "+pct(measured.map(r=>r.sttMs),.95)+" ms. Routing times exclude STT. " +
    "The acoustic stop detector caught "+stops.filter(r=>r.keywordStop).length+"/"+stops.length+
    " synthetic stops and fired on "+others.filter(r=>r.keywordStop).length+"/"+others.length+" other clips.\n\n"+
    "This CLI measures provider and routing times. The in-app journal measures the estimated speech tail and stage dispatch separately.\n\n";
}else report+="Audio evaluation needs a Sarvam API key and the `--audio` flag.\n\n";
report+="## Misses\n\n### Local\n\n"+misses(local)+(live.length?"\n\n### Local and AI\n\n"+misses(live):"")+
  (audio.length?"\n\n### Synthetic speech\n\n"+misses(audio):"")+"\n";
if(!flags.has("--no-write"))await writeFile("docs/voice-eval.md",report);
console.log("Local "+fraction(local)+(live.length?" · Local + AI "+fraction(live):"")+(audio.length?" · Synthetic STT "+fraction(audio):""));
const command=["navigation","mode","coin","compound","goal","number","experiment","stop","story","sorter","journey","judge"];
if(command.some(key=>{
 const set=local.filter(r=>r.category===key);return set.length===0||success(set)/set.length<.9;
}))process.exitCode=1;
