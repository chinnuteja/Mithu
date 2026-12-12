import { spawnSync } from "node:child_process";
import { readFile, writeFile, access, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";
import {voiceNoteCopy} from "../src/lib/parentEvidence.ts";
import {lessonAudio} from "../src/lib/lessonPrompts.ts";

const require = createRequire(import.meta.url);
const languages = ["en", "hi", "kn"];
const codes = { en: "en-IN", hi: "hi-IN", kn: "kn-IN" };
const voices = {
  mithu: "advait_hi_character", chikki: "roopa_hi_companion", child: "chhavi_hi_kids",
  hindi: "roopa_hi_companion", kannada: "chaitra_kn_conversation",
};

async function post(path, body) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const response = await fetch("https://api.sarvam.ai/" + path, {
      method: "POST", headers: {"Content-Type":"application/json","api-subscription-key":process.env.SARVAM_API_KEY},
      body: JSON.stringify(body), signal: AbortSignal.timeout(25000),
    }).catch(() => undefined);
    if (response?.ok) return response.json();
    if (response && response.status !== 429 && response.status < 500) throw new Error(path+" HTTP "+response.status);
    if (attempt < 5) await delay(1250 * (attempt+1));
  }
  throw new Error(path+" unavailable after retries");
}

export async function localiseTheatre() {
  if (!process.env.SARVAM_API_KEY) throw new Error("Set SARVAM_API_KEY before running voice generation.");
  const json = async path => JSON.parse(await readFile(path,"utf8"));
  const save = async (path,value) => writeFile(path,JSON.stringify(value,null,2)+"\n");
  const paths=(await readdir("content/packs",{withFileTypes:true})).filter(entry=>entry.isDirectory()).map(entry=>"content/packs/"+entry.name+"/pack.json");
  const packs = await Promise.all(paths.map(json));
  const promptsPath="src/data/voicePrompts.json";
  const prompts = await json(promptsPath);
  const stories=[...Object.entries(voiceNoteCopy).map(([id,copy])=>({id,copy,speaker:"chikki"})),...lessonAudio];
  for(const {id,copy,speaker} of stories){
    prompts[id]??={speaker,durationMs:3500,translations:Object.fromEntries(languages.map(lang=>[lang,{
      text:copy[lang],ttsText:copy[lang],...(lang==="en"?{}:{review:"needs fluent review"}),
    }]))};
  }
  const shared = await json("src/data/theatreLines.json");
  const durations = await json("src/data/theatreDurations.json");
  for (const row of shared) {
    prompts[row.id] ??= {speaker:row.voice,durationMs:durations[row.id]??3500,translations:{
      en:{text:row.en}, hi:{text:row.hi,ttsText:row.say,audio:"/theatre/"+row.id+".mp3",durationMs:durations[row.id]??3500},
    },missing:["kn"]};
  }
  const tasks=[...packs.map(p=>p.lines),prompts].flatMap(deck=>Object.entries(deck));
  const ffmpeg=require("ffmpeg-static");
  let next=0,complete=0;
  async function worker(){
    while(next<tasks.length){
      const [id,record]=tasks[next++];
      const available=languages.find(lang=>record.translations[lang]?.text);
      if(!available)throw new Error("No source text for "+id);
      for(const lang of languages){
        const base=record.translations[lang];
        if(base?.audio && await access("public"+base.audio).then(()=>true,()=>false)) continue;
        let translation=base;
        if(!translation){
          const input=record.translations[available].ttsText??record.translations[available].text;
          const {translated_text}=await post("translate",{input,source_language_code:codes[available],
            target_language_code:codes[lang],model:"sarvam-translate:v1",mode:"formal",speaker_gender:"Female"})
            .catch(error=>{throw new Error(id+"/"+lang+": "+error.message);});
          if(!translated_text?.trim())throw new Error("Empty translation for "+id+"/"+lang);
          translation={text:translated_text.trim(),review:"needs fluent review"};
        }
        const audio="/theatre/"+id+"-v4-"+lang+".mp3", ttsText=translation.ttsText??translation.text;
        const {audios}=await post("text-to-speech",{text:ttsText,language_code:codes[lang],speaker:voices[record.speaker],
          model:"bulbul:v4-flash",output_audio_codec:"mp3",speech_sample_rate:24000,
          pace:record.speaker==="mithu"?1.07:1,temperature:.45});
        if(!audios?.[0])throw new Error("Empty audio for "+id+"/"+lang);
        await writeFile("public"+audio,Buffer.from(audios[0],"base64"));
        const {stderr}=spawnSync(ffmpeg,["-hide_banner","-i","public"+audio,"-f","null","-"],{encoding:"utf8"});
        const match=stderr?.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
        if(!match)throw new Error("Could not read audio duration for "+id+"/"+lang);
        const durationMs=Math.ceil((Number(match[1])*3600 + Number(match[2])*60 + Number(match[3]))*1000)+150;
        record.translations[lang]={...translation,ttsText,audio,durationMs};
      }
      record.missing=languages.filter(lang=>!record.translations[lang]);
      complete++;
      if(complete%10===0)console.log("Localised "+complete+"/"+tasks.length+" lines");
    }
  }
  const attempts=await Promise.allSettled(Array.from({length:2},worker));
  for(const [,record] of tasks) record.missing=languages.filter(lang=>!record.translations[lang]?.text);
  await Promise.all([...packs.map((p,i)=>save(paths[i],p)),save(promptsPath,prompts)]);
  for(const result of attempts)if(result.status==="rejected")throw result.reason;
  console.log("Localised "+complete+" lines across English, Hindi and Kannada.");
}
