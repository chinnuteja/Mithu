"use client";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {openMic,VoiceDetector,type Mic} from "@/lib/live/capture";
import {KeywordEar,matchKeyword,type Template} from "@/lib/keywordEar";
import templates from "@/data/keywordTemplates.json";
import {type Cue} from "@/lib/theatreIntent";

/** One opt-in stream. Opening and stop run locally, even during narration or an in-flight provider turn. */
export function TheatreMic({scene,live,onCue,onMiss}:{scene:string;live:boolean;onCue:(c:Cue)=>void;onMiss:()=>void}){
  const [status,setStatus]=useState("off");
  const clean=useRef<(()=>void)|null>(null), reset=useRef<(()=>void)|null>(null);
  const latest=useRef({scene,onCue,onMiss});
  useLayoutEffect(()=>{latest.current={scene,onCue,onMiss}},[scene,onCue,onMiss]);


  useEffect(()=>()=>clean.current?.(),[]);
  useEffect(()=>{reset.current?.()},[scene]);
  async function enable(){
    if(clean.current){clean.current();setStatus("off");return;}
    let open=true,mic:Mic|undefined,context:AudioContext|undefined,pending:AbortController|undefined;
    let detector:VoiceDetector|undefined, ear=new KeywordEar();
    const restart=()=>{pending?.abort();pending=undefined;detector?.reset();ear=new KeywordEar();};
    function close(){open=false;restart();mic?.close();if(context&&context.state!=="closed")void context.close().catch(()=>{});clean.current=reset.current=null;}
    clean.current=close;reset.current=restart;setStatus("opening");
    try{
      context=new AudioContext({sampleRate:16000});await context.resume();if(!open)return;
      detector=new VoiceDetector(context.sampleRate);
      mic=await openMic(context,chunk=>{
        if(!open)return;
        let local=false;
        ear.push(chunk,frames=>{
          const word=matchKeyword(frames,templates as Template[],latest.current.scene==="home"?["open","stop"]:["stop"]);
          if(!word)return;local=true;restart();if(word==="stop"){close();setStatus("off");}latest.current.onCue({action:word});
        });
        if(local || !open || !live || pending || !detector)return;
        const destination=latest.current.scene;if(!["home","stall","water"].includes(destination))return;
        const turn=detector.push(chunk,false);if(!turn.wav)return;
        const controller=new AbortController();pending=controller;
        const data=new FormData();data.set("scene",destination);data.set("file",new Blob([turn.wav],{type:"audio/wav"}),"turn.wav");
        void fetch("/api/theatre",{method:"POST",body:data,signal:controller.signal}).then(async r=>r.ok?(await r.json()).cue:undefined).then((c?:Cue)=>{
          if(controller.signal.aborted || !open || latest.current.scene!==destination)return;
          if(c){if(c.action==="stop"){close();setStatus("off");}latest.current.onCue(c);}else latest.current.onMiss();
        }).catch(()=>{if(open&&!controller.signal.aborted)latest.current.onMiss()}).finally(()=>{if(pending===controller)pending=undefined;});
      });
      if(!open){mic.close();return;}setStatus("on");
    }catch{if(open){close();setStatus("unavailable");latest.current.onMiss();}}
  }
  useEffect(()=>{const off=()=>{clean.current?.();setStatus("off")};window.addEventListener("theatre-mic-off",off);return()=>window.removeEventListener("theatre-mic-off",off)},[]);
  return <div className="voice-control"><button onClick={enable} aria-pressed={status==="on"}>{status==="on"?"● Mic on · turn off":status==="opening"?"Opening mic…":live?"♩ Enable voice directions":"♩ Enable ‘khol do’ / ‘bas’"}</button>{status==="unavailable"&&<small role="status">Mic unavailable. Tap to direct.</small>}</div>;
}

