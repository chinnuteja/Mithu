"use client";
import {memo,useEffect,useEffectEvent,useLayoutEffect,useRef,useState} from "react";
import {openMic,VoiceDetector,type Mic} from "@/lib/live/capture";
import {KeywordEar,matchKeyword,type Template} from "@/lib/keywordEar";
import templates from "@/data/keywordTemplates.json";
import type {VoiceScope} from "@/lib/voice/commands";
import {routeLocal,type Decision,type Repair,type TurnCue,type VoiceContext} from "@/lib/voice/router";
import {createMoveIds} from "@/lib/voice/turns";
import {allPacks} from "@/packs/library";
import {isShowId} from "@/packs/ids";
import {type RecognitionTrace,type TurnOutcome,type VoiceJournal} from "@/lib/voice/journal";
import {deviceSpeech} from "@/lib/voice/deviceSpeech";
import type {SpokenLanguage} from "@/lib/voice/languages";
import {stage} from "@/lib/stageSession";
import {explainMentions,type Mention} from "@/lib/storyFlow";
import {couldNotJudge,explanationSchema,LIVE_EXPLANATION_DEADLINE_MS,LIVE_DIRECTION_DEADLINE_MS,type Explanation,type IdeaId} from "@/lib/explainRubric";


const END_SILENCE_MS=560, TURN_DEADLINE_MS=LIVE_DIRECTION_DEADLINE_MS;
type Status="off"|"opening"|"on"|"unavailable"|"busy"|"denied"|"expired"|"network";
function requestFailure(code?:number):"busy"|"expired"|"network"|"unavailable"{
  if(code===429)return "busy";
  if(code===410)return "expired";
  return code===undefined||!navigator.onLine?"network":"unavailable";
}
type Reply={status:number;cue?:TurnCue|null;decision?:Decision;trace?:RecognitionTrace;grade?:Explanation;token?:string;heard?:boolean;mentions?:Mention[]};
/** What the story heard in an explanation: whether anything was said and which ideas it mentioned. Never the words. */
export type Heard={heard:boolean;mentions:Mention[]};
async function post(form:Record<string,string|Blob>,signal:AbortSignal):Promise<Reply>{
  const data=new FormData();for(const [k,v] of Object.entries(form))data.set(k,v);
  const r=await fetch("/api/theatre",{method:"POST",body:data,signal});
  return {status:r.status,...(r.ok?await r.json() as object:{})};
}

/**
 * The scene's only mic. It lives inside the Show, so it can only open while a scene is on stage.
 * Turning it off, or any `endStage()`, stops the tracks, closes audio and drops server replies.
 */
function TheatreMicButton({scene,live,onCue,onMiss,onRepair,onThinking,moveIds,position,journal,language="en",autoOpen=false,explain,grading=false,onGrade,onBeforeOpen,onStatus,hear=0,onHeard}:{
  scene:VoiceScope;live:boolean;onCue:(c:TurnCue)=>TurnOutcome|void;onMiss:(timedOut?:boolean)=>void;onRepair?:(repair:Repair)=>void;
  onThinking?:(thinking:boolean)=>void;
  /** Presentation only: reports the real mic state so the stage can show whose turn it is. */
  onStatus?:(state:{status:Status;directions:boolean})=>void;
  /** Story Teach: a new non-zero value opens the mic for one explanation; 0 ends it (closing the mic only if it opened it). */
  hear?:number;onHeard?:(heard:Heard)=>void;
  journal?:VoiceJournal;
  explain?:IdeaId;grading?:boolean;onGrade?:(grade:Explanation)=>void;onBeforeOpen?:()=>void;
  moveIds?:ReturnType<typeof createMoveIds>;position?:VoiceContext["state"];language?:SpokenLanguage;autoOpen?:boolean;
}){
  const [status,setStatus]=useState<Status>("off");
  const [localWords,setLocalWords]=useState(false);
  const [thinking,setThinking]=useState(false);
  const reportStatus=useEffectEvent((state:{status:Status;directions:boolean})=>onStatus?.(state));
  useEffect(()=>{reportStatus({status,directions:live||localWords});},[status,live,localWords]);
  const shut=useRef<(()=>void)|null>(null), token=useRef<string|null>(null);
  const backupIds=useRef(createMoveIds());
  const ids=moveIds??backupIds.current;
  const latest=useRef({onCue,onMiss,onRepair,onThinking,position,explain,onGrade,hear,onHeard});
  useLayoutEffect(()=>{latest.current={onCue,onMiss,onRepair,onThinking,position,explain,onGrade,hear,onHeard}},[onCue,onMiss,onRepair,onThinking,position,explain,onGrade,hear,onHeard]);
  const openedForStory=useRef(false);
  const listenForStory=useEffectEvent(()=>{
    if(hear){if(!shut.current&&status!=="denied"&&!document.hidden){openedForStory.current=true;void toggle();}return;}
    if(openedForStory.current){openedForStory.current=false;shut.current?.();}
  });
  useEffect(()=>{const timer=setTimeout(listenForStory,0);return()=>clearTimeout(timer);},[hear]);
  useEffect(()=>{
    const hidden=()=>{if(document.visibilityState==="hidden")shut.current?.();};
    const leave=()=>shut.current?.();
    document.addEventListener("visibilitychange",hidden);window.addEventListener("pagehide",leave);window.addEventListener("mithu-pause-voice",leave);
    return()=>{document.removeEventListener("visibilitychange",hidden);window.removeEventListener("pagehide",leave);window.removeEventListener("mithu-pause-voice",leave);shut.current?.();};
  },[]);
  const openOnce=useEffectEvent(()=>{if(status!=="denied"&&!shut.current&&!document.hidden)void toggle();});
  useEffect(()=>{if(!autoOpen)return;const timer=setTimeout(openOnce,0);return()=>clearTimeout(timer);},[autoOpen]);
  useEffect(()=>()=>shut.current?.(),[language,scene]);

  /** Each live scene asks once, so it counts toward MAX_SESSIONS_PER_DAY like a legacy call. */
  async function startLiveScene(isOpen:()=>boolean){
    if(token.current)return true;
    const r=await stage.request(signal=>post({action:"start",scene},AbortSignal.any([signal,AbortSignal.timeout(TURN_DEADLINE_MS)])));
    if(!isOpen())return false;
    if(r.ok&&r.value.token){token.current=r.value.token;return true;}
    const failure=requestFailure(r.ok?r.value.status:undefined);
    journal?.observe({outcome:failure});setStatus(failure);return false;
  }

  async function toggle(){
    if(shut.current){shut.current();return;}
    if(explain&&!grading)return;
    onBeforeOpen?.();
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
    function deliver(decision:Decision,trace:RecognitionTrace|undefined,requestAt:number,speechTail:number,timedOut=false){
      const dispatched=performance.now();
      const {cue,repair}=decision;
      let outcome:TurnOutcome|void=undefined;
      if(cue){
        if(cue.action==="stop")close();
        outcome=latest.current.onCue(cue);
      }else if(repair)latest.current.onRepair?.(repair);
      else latest.current.onMiss(timedOut);
      if(cue?.action==="stop")return;
      const now=performance.now();
      journal?.observe({outcome:timedOut?"timed-out":outcome?.layer==="rule-blocked"?"rule-blocked":cue?"heard":"repair"});
      journal?.add({
        source:trace?.source,engine:isShowId(scene)?allPacks[scene].recipe.id:undefined,
        shop:outcome?.shop,
        layer:outcome?.layer??decision.layer,intent:decision.intent,
        action:cue?("amount" in cue?(cue.action==="goal"?cue.direction:cue.action)+" ₹"+cue.amount:cue.action):repair?"offer two choices":"retry",
        change:outcome?.change??(repair?"Offered two choices.":cue?"Dispatched "+cue.action+".":"Show stayed where it was."),
        timing:{speechEndToRequestMs:live?speechTail:undefined,sttMs:trace?.sttMs,understandingMs:trace?.understandingMs,
          stageMs:Math.round(now-dispatched),totalMs:Math.round(now-requestAt+speechTail)},
      });
    }
    shut.current=close;setStatus("opening");
    try{
      if(live&&!(await startLiveScene(()=>open))){if(open){open=false;offStage();shut.current=null;}return;}
      if(!open)return;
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
        const requestAt=performance.now();
        const target=latest.current.explain, story=latest.current.hear?scene:undefined;
        setThinking(true);latest.current.onThinking?.(true);
        const deadline=setTimeout(()=>{
          if(!open||!move.valid()||turn!==mine)return;
          cancel();
          if(story){journal?.observe({outcome:"timed-out"});latest.current.onHeard?.({heard:false,mentions:[]});}
          else if(target){
            journal?.observe({outcome:"timed-out"});
            latest.current.onGrade?.(couldNotJudge);
          }else deliver({intent:"unclear",layer:"repair"},undefined,requestAt,END_SILENCE_MS,true);
        },(target||story?LIVE_EXPLANATION_DEADLINE_MS:TURN_DEADLINE_MS)-END_SILENCE_MS);
        const unsubscribe=move.onCancel(cancel);
        function finish(){
          clearTimeout(deadline);unsubscribe();
          if(turn===mine){turn=undefined;setThinking(false);latest.current.onThinking?.(false);}
        }
        function cancel(){mine.abort();finish();}
        void stage.request(signal=>post({scene,language,voiceProtocol:"4",...(story?{hear:"explain"}:target?{explain:target}:{}),position:JSON.stringify(latest.current.position??{}),token:token.current!,file:new Blob([wav],{type:"audio/wav"})},AbortSignal.any([signal,mine.signal]))).then(r=>{
          finish();
          // A reply that arrives after the mic closed or the stage ended does nothing.
          if(!open||!move.valid()||mine.signal.aborted||(!r.ok&&r.stale))return;
          const response=r.ok?r.value:undefined;
          if(!response||response.status===410||response.status===429){
            if(response?.status===410)token.current=null;
            const failure=requestFailure(response?.status);
            journal?.observe({outcome:failure});close(failure);
            if(target)latest.current.onGrade?.(couldNotJudge);
            else latest.current.onMiss();
            return;
          }
          const decision=response?.decision??(response?.cue?{intent:"action" as const,layer:"local" as const,cue:response.cue}:{intent:"unclear" as const,layer:"repair" as const});
          if(story&&decision.cue?.action!=="stop"){
            journal?.observe({outcome:"heard"});
            latest.current.onHeard?.({heard:Boolean(response?.heard),mentions:response?.mentions??[]});
            return;
          }
          if(target&&decision.cue?.action!=="stop"){
            const checked=explanationSchema.safeParse(response?.grade);
            const grade=checked.success?checked.data:couldNotJudge;
            journal?.observe({outcome:grade.label==="couldn't judge"?"unchecked":"graded"});
            journal?.add({
              source:response?.trace?.source,engine:isShowId(scene)?allPacks[scene].recipe.id:undefined,
              layer:"grading",intent:"explain",action:"Explanation check",change:grade.label,
              timing:{speechEndToRequestMs:END_SILENCE_MS,sttMs:response?.trace?.sttMs,
                understandingMs:response?.trace?.understandingMs,totalMs:Math.round(performance.now()-requestAt+END_SILENCE_MS)},
            });
            latest.current.onGrade?.(grade);
          }else deliver(decision,response?.trace,requestAt,END_SILENCE_MS);
        });
      });
      if(!open){opened.close();return;}
      mic=opened;setStatus("on");
      if(!live)void deviceSpeech(language,opened.track,()=>open,words=>{
        if(!open)return;
        ids.next();
        const hints=isShowId(scene)?allPacks[scene].voiceHints:undefined;
        const start=performance.now(),decision=routeLocal(words,{scope:scene,language,hints});
        const sale=latest.current.position;
        if(latest.current.hear&&decision.cue?.action!=="stop"&&(scene==="stall"||scene==="water"))
          latest.current.onHeard?.({heard:words.trim().length>0,mentions:explainMentions(scene,words,{price:sale?.price,paid:sale?.paid})});
        else if(latest.current.explain&&decision.cue?.action!=="stop")latest.current.onGrade?.(couldNotJudge);
        else deliver(decision,{source:"device",understandingMs:Math.round(performance.now()-start)},start,0);
      }).then(abort=>{
        if(!open){abort?.();return;}
        abortLocal=abort;setLocalWords(Boolean(abort));
      }).catch(()=>{});
    }catch(error){
      if(open){
        const failure=error instanceof DOMException&&(error.name==="NotAllowedError"||error.name==="SecurityError")?"denied":"unavailable";
        journal?.observe({outcome:failure});close(failure);
        latest.current.onMiss();
      }
    }
  }

  const tellSomeone=Boolean(explain&&!grading&&status==="off");
  const label=tellSomeone?"Mic off":{off:"Talk",opening:"Opening…",on:"Mic on",unavailable:"No mic",busy:"Voice busy",denied:"Mic blocked",expired:"Mic off",network:"Voice offline"}[status];
  const hint=status==="on"?(live||localWords?"Talk, or say “Bas”":"Tap a prop or Stop"):
    {off:explain&&!grading?"Tell someone beside you":"Mic off",opening:"Please wait",unavailable:"Tap the props",busy:"Tap a prop or retry",denied:"Check permission",expired:"Tap to reconnect",network:"Tap the props"}[status];
  const feedback=status!=="off"&&status!=="on"&&status!=="opening";
  return <button type="button" className={"mic-button "+status+(thinking?" thinking":"")} onClick={toggle} disabled={Boolean(explain&&!grading)} aria-pressed={status==="on"} aria-label={status==="on"?"Mic on. Tap to turn the mic off.":"Turn the mic on"}>
    <span className="mic-dot" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="8.5" y="3" width="7" height="12" rx="3.5" fill={status==="on"?"currentColor":"none"}/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>{status!=="on"&&status!=="opening"&&<path d="M4 4l16 16" opacity={status==="off"?0:1}/>}</svg></span>
    <span className="mic-text"><b>{label}</b><small role={thinking||feedback?"status":undefined}>{thinking?(explain||hear?"Mithu is thinking…":"Chikki is thinking…"):status==="on"&&hear?"Teach Mithu out loud":hint}</small></span>
  </button>;
}
/** Memoised so the per-frame timeline clock in the Show never re-renders the mic. */
export const TheatreMic=memo(TheatreMicButton);
