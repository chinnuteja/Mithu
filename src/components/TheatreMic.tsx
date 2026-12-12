"use client";
import {memo,useEffect,useEffectEvent,useLayoutEffect,useRef,useState} from "react";
import {openMic,VoiceDetector,type Mic} from "@/lib/live/capture";
import {KeywordEar,matchKeyword,type Template} from "@/lib/keywordEar";
import templates from "@/data/keywordTemplates.json";
import type {VoiceScope} from "@/lib/voice/commands";
import {routeLocal,type Decision,type Repair,type TurnCue,type VoiceContext} from "@/lib/voice/router";
import {createMoveIds} from "@/lib/voice/turns";
import {packs} from "@/lib/theatre";
import {deviceSpeech} from "@/lib/voice/deviceSpeech";
import type {SpokenLanguage} from "@/lib/voice/languages";
import {stage} from "@/lib/stageSession";


const END_SILENCE_MS=560, TURN_DEADLINE_MS=4_000;
type Status="off"|"opening"|"on"|"unavailable"|"busy";
type Reply={status:number;cue?:TurnCue|null;decision?:Decision;token?:string};
async function post(form:Record<string,string|Blob>,signal:AbortSignal):Promise<Reply>{
  const data=new FormData();for(const [k,v] of Object.entries(form))data.set(k,v);
  const r=await fetch("/api/theatre",{method:"POST",body:data,signal});
  return {status:r.status,...(r.ok?await r.json() as object:{})};
}

/**
 * The scene's only mic. It lives inside the Show, so it can only open while a scene is on stage.
 * Turning it off, or any `endStage()`, stops the tracks, closes audio and drops server replies.
 */
function TheatreMicButton({scene,live,onCue,onMiss,onRepair,onThinking,moveIds,position,language="en",autoOpen=false}:{
  scene:VoiceScope;live:boolean;onCue:(c:TurnCue)=>void;onMiss:()=>void;onRepair?:(repair:Repair)=>void;
  onThinking?:(thinking:boolean)=>void;
  moveIds?:ReturnType<typeof createMoveIds>;position?:VoiceContext["state"];language?:SpokenLanguage;autoOpen?:boolean;
}){
  const [status,setStatus]=useState<Status>("off");
  const [localWords,setLocalWords]=useState(false);
  const [thinking,setThinking]=useState(false);
  const shut=useRef<(()=>void)|null>(null), token=useRef<string|null>(null);
  const backupIds=useRef(createMoveIds());
  const ids=moveIds??backupIds.current;
  const latest=useRef({onCue,onMiss,onRepair,onThinking,position});
  useLayoutEffect(()=>{latest.current={onCue,onMiss,onRepair,onThinking,position}},[onCue,onMiss,onRepair,onThinking,position]);
  useEffect(()=>{
    const hidden=()=>{if(document.visibilityState==="hidden")shut.current?.();};
    const leave=()=>shut.current?.();
    document.addEventListener("visibilitychange",hidden);window.addEventListener("pagehide",leave);
    return()=>{document.removeEventListener("visibilitychange",hidden);window.removeEventListener("pagehide",leave);shut.current?.();};
  },[]);
  const openOnce=useEffectEvent(()=>{if(!shut.current&&!document.hidden)void toggle();});
  useEffect(()=>{if(!autoOpen)return;const timer=setTimeout(openOnce,0);return()=>clearTimeout(timer);},[autoOpen]);
  useEffect(()=>()=>shut.current?.(),[language,scene]);

  /** Each live scene asks once, so it counts toward MAX_SESSIONS_PER_DAY like a legacy call. */
  async function startLiveScene(isOpen:()=>boolean){
    if(token.current)return true;
    const r=await stage.request(signal=>post({action:"start",scene},AbortSignal.any([signal,AbortSignal.timeout(TURN_DEADLINE_MS)])));
    if(!isOpen())return false;
    if(r.ok&&r.value.token){token.current=r.value.token;return true;}
    setStatus(r.ok&&r.value.status===429?"busy":"unavailable");return false;
  }

  async function toggle(){
    if(shut.current){shut.current();return;}
    let open=true,mic:Mic|undefined,context:AudioContext|undefined,turn:AbortController|undefined;
    let detector:VoiceDetector|undefined, ear=new KeywordEar(), abortLocal:(()=>void)|undefined;
    setLocalWords(false);
    const offStage=stage.onEnd(()=>close());
    const listenAgain=()=>{turn?.abort();turn=undefined;detector?.reset();ear=new KeywordEar();};
    function close(next:Status="off"){
      if(!open)return;open=false;ids.invalidate();offStage();listenAgain();
      abortLocal?.();mic?.close();mic=undefined;
      if(context&&context.state!=="closed")void context.close().catch(()=>{});
      if(shut.current===close)shut.current=null;
      setStatus(next);
    }
    shut.current=close;setStatus("opening");
    try{
      if(live&&!(await startLiveScene(()=>open))){if(open){open=false;offStage();shut.current=null;}return;}
      context=new AudioContext({sampleRate:16000});await context.resume();if(!open)return;
      detector=new VoiceDetector(context.sampleRate,END_SILENCE_MS/1000);
      const opened=await openMic(context,chunk=>{
        if(!open)return;
        let heard=false;
        ear.push(chunk,frames=>{
          if(matchKeyword(frames,templates as Template[],["stop"])!=="stop")return;
          heard=true;close();latest.current.onCue({action:"stop"});
        });
        if(heard||!open||!live||!detector||!token.current)return;
        const wav=detector.push(chunk,false).wav;if(!wav)return;
        turn?.abort();const move=ids.next();
        const mine=new AbortController();turn=mine;
        setThinking(true);latest.current.onThinking?.(true);
        const deadline=setTimeout(()=>{
          if(!open||!move.valid()||turn!==mine)return;
          cancel();latest.current.onMiss();
        },TURN_DEADLINE_MS-END_SILENCE_MS);
        const unsubscribe=move.onCancel(cancel);
        function finish(){
          clearTimeout(deadline);unsubscribe();
          if(turn===mine){turn=undefined;setThinking(false);latest.current.onThinking?.(false);}
        }
        function cancel(){mine.abort();finish();}
        void stage.request(signal=>post({scene,language,voiceProtocol:"4",position:JSON.stringify(latest.current.position??{}),token:token.current!,file:new Blob([wav],{type:"audio/wav"})},AbortSignal.any([signal,mine.signal]))).then(r=>{
          finish();
          // A reply that arrives after the mic closed or the stage ended does nothing.
          if(!open||!move.valid()||mine.signal.aborted||(!r.ok&&r.stale))return;
          const cue=r.ok?r.value.cue:undefined;
          if(cue){if(cue.action==="stop")close();latest.current.onCue(cue);}
          else if(r.ok&&r.value.decision?.repair)latest.current.onRepair?.(r.value.decision.repair);
          else latest.current.onMiss();
        });
      });
      if(!open){opened.close();return;}
      mic=opened;setStatus("on");
      if(!live)void deviceSpeech(language,opened.track,()=>open,words=>{
        if(!open)return;
        ids.next();
        const hints=scene==="water"||scene==="stall"?packs[scene].voiceHints:undefined;
        const {cue,repair}=routeLocal(words,{scope:scene,language,hints});
        if(cue){if(cue.action==="stop")close();latest.current.onCue(cue);}
        else if(repair)latest.current.onRepair?.(repair);else latest.current.onMiss();
      }).then(abort=>{
        if(!open){abort?.();return;}
        abortLocal=abort;setLocalWords(Boolean(abort));
      }).catch(()=>{});
    }catch{if(open){close("unavailable");latest.current.onMiss();}}
  }

  const label={off:"Mic",opening:"Opening…",on:"Mic on",unavailable:"No mic",busy:"Mic resting"}[status];
  const hint=status==="on"?(live||localWords?"Talk, or say “Bas”":"Say “Bas” or tap a prop"):status==="unavailable"?"Tap the props":status==="busy"?"Try again tomorrow":"Tap to talk";
  return <button type="button" className={"mic-button "+status+(thinking?" thinking":"")} onClick={toggle} aria-pressed={status==="on"} aria-label={status==="on"?"Mic on. Tap to turn the mic off.":"Turn the mic on"}>
    <span className="mic-dot" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="8.5" y="3" width="7" height="12" rx="3.5" fill={status==="on"?"currentColor":"none"}/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>{status!=="on"&&status!=="opening"&&<path d="M4 4l16 16" opacity={status==="off"?0:1}/>}</svg></span>
    <span className="mic-text"><b>{label}</b><small role={thinking||status==="unavailable"||status==="busy"?"status":undefined}>{thinking?"Chikki is thinking…":hint}</small></span>
  </button>;
}
/** Memoised so the per-frame timeline clock in the Show never re-renders the mic. */
export const TheatreMic=memo(TheatreMicButton);
