"use client";
import {memo,useCallback,useEffect,useEffectEvent,useLayoutEffect,useMemo,useRef,useState} from "react";
import {useCallTimeline} from "@/lib/useCallTimeline";
import {showCards,calls,line,scripts,shopFrame} from "@/lib/theatre";
import {startStall,move,balanced,amountGiven,changeOwed,countLine,type Deal,type Role} from "@/lib/stall";
import {tinku} from "@/lib/sounds";
import {stage,type StageEndReason} from "@/lib/stageSession";
import type {Cue} from "@/lib/theatreIntent";
import mouthCues from "@/data/theatreMouthCues.json";
import type {Scene,Visit} from "@/lib/propBox";
import {TheatreMic} from "./TheatreMic";
import {ShopSet,SpoonSet,type Beat,type Speaker} from "./theatre/Sets";
import {Face} from "./theatre/Screens";

type Mode="watch"|"direct"|"play";
type Idea="vapour"|"cooling"|"droplets";
type Caption={id?:string;hi:string;en:string;who:string};
const envelopes: Record<string, string> = mouthCues.clips;
const caption=(id:string):Caption=>({id,hi:line(id).hi,en:line(id).en,who:line(id).voice});
function numberClips(n:number){return n<=20||n%10===0?["number-"+n]:["number-"+(n-n%10),"number-"+(n%10)];}
const modes=[
  {id:"watch",label:"Just watch",note:"Mithu and friends do it"},
  {id:"direct",label:"I’ll do it",note:"You move the props"},
  {id:"play",label:"Free play",note:"Try anything"},
  {id:"help",label:"Help me",note:"Make it easier"},
  {id:"why",label:"Why?",note:"Hear why it works"},
] as const;
const speakers:Record<string,string>={child:"Kid",director:"You",mithu:"Mithu",chikki:"Chikki"};

/** The paper chit pinned under the stage. Memoised: it only changes when the line changes. */
const CaptionChit=memo(function CaptionChit({cap}:{cap:Caption}){
  return <div className="caption-chit" aria-live="polite"><span className="chit-pin" aria-hidden="true"/><Face who={cap.who}/><div><b>{speakers[cap.who]??cap.who}</b><p>{cap.hi}</p><small>{cap.en}</small></div></div>;
});

export function Show({scene,role,deal,watchFirst,limitMs,live,onClose}:{scene:Scene;role:Role;deal:Deal;watchFirst:boolean;limitMs:number;live:boolean;onClose:(v:Visit,how:StageEndReason)=>void}){
  const player=useCallTimeline(calls[scene]);
  const [mode,setMode]=useState<Mode>(watchFirst?"watch":"direct");
  const [sheet,setSheet]=useState(false);
  const [shop,setShop]=useState(()=>startStall(deal,role));
  const [wet,setWet]=useState({cold:false,warm:false});
  const [labels,setLabels]=useState<Partial<Record<Idea,string>>>({});
  const [manual,setManual]=useState(()=>caption(scene==="water"?"sign":deal==="fifty"?"fiftysetup":role==="Mithu"?"price":"rolesetup"));
  const [voiceOn,setVoiceOn]=useState(false);
  const [stamp,setStamp]=useState(false);
  const [waterHistory,setWaterHistory]=useState<{cold:boolean;warm:boolean}[]>([]);
  const [take,setTake]=useState(false);
  const [assisted,setAssisted]=useState(watchFirst);
  const [touched,setTouched]=useState(false);
  const [moved,setMoved]=useState(false);
  const [unheard,setUnheard]=useState(false);
  const [miniWatch,setMiniWatch]=useState(false);
  const [cause,setCause]=useState<{kind:"palm"|"cold"|"warm";n:number}|null>(null);
  const [beat,setBeat]=useState<Beat>({kind:"none",n:0});
  const stageArt = useRef<HTMLDivElement>(null);
  const ended=useRef(false), sound=useRef<HTMLAudioElement|null>(null), soundId=useRef(0);
  // voiceOn follows the clip's own playing/pause events, so the beak moves only while sound plays.
  function silence(){stageArt.current?.removeAttribute("data-mouth");soundId.current++;if(sound.current){sound.current.onended=null;sound.current.pause();sound.current=null;}}
  function speak(ids:string[],followCaptions=false){silence();const id=soundId.current;
    function next(i:number){if(i>=ids.length || id!==soundId.current || ended.current)return;if(followCaptions)setManual(caption(ids[i]));const a=stage.clip(new Audio("/theatre/"+ids[i]+".mp3"));sound.current=a;
      a.onplaying=()=>setVoiceOn(true);a.onpause=()=>setVoiceOn(false);a.onended=()=>{setVoiceOn(false);next(i+1);};void a.play().catch(()=>setVoiceOn(false));}next(0);}
  function say(id:string){setManual(caption(id));speak([id]);}
  function poke(kind:Beat["kind"]){setBeat(b=>({kind,n:b.n+1}));}
  function notice(kind:"palm"|"cold"|"warm"){setCause(c=>({kind,n:(c?.n??0)+1}));}
  const visit=():Visit=>{
    const change=touched && shop.deal!=="small" && balanced(shop);
    const comparison=touched && wet.cold && wet.warm;
    const evidence:Visit["mode"]=!touched&&assisted?"watched":unheard&&!touched?"unclear":assisted&&touched?"together":change||comparison?"independent":touched?"together":"unclear";
    return {scene,mode:evidence,coins:moved,change,comparison};
  };
  // The one recorder. However the stage ends (Stop, spoken stop, timer, Bow Time, a hidden page,
  // navigation or unmount), endStage runs this, so the visit so far is always saved.
  const hangUp=()=>{player.silence();player.hangUp();};
  const latest=useRef({visit,onClose,silence,hangUp});
  useLayoutEffect(()=>{latest.current={visit,onClose,silence,hangUp};});
  useEffect(()=>{
    ended.current=false;
    const off=stage.onEnd(how=>{if(ended.current)return;ended.current=true;const l=latest.current;l.silence();l.hangUp();l.onClose(l.visit(),how);});
    return()=>{if(!ended.current)stage.endStage("unmount");off();};
  },[]);
  function close(how:StageEndReason){if(!ended.current)stage.endStage(how);}
  const exit=useEffectEvent((how:StageEndReason)=>close(how));
  useEffect(()=>stage.later(()=>exit("timer"),limitMs),[limitMs]);
  useEffect(()=>{
    const hidden=()=>{if(document.visibilityState==="hidden")exit("hidden");};
    const gone=()=>exit("hidden");
    document.addEventListener("visibilitychange",hidden);window.addEventListener("pagehide",gone);
    return()=>{document.removeEventListener("visibilitychange",hidden);window.removeEventListener("pagehide",gone);};
  },[]);
  const initial=useEffectEvent(()=>{if(watchFirst)player.play();else speak(scene==="water"?["sign","leak"]:deal==="fifty"?["fiftysetup"]:role!=="Mithu"?["rolesetup"]:["price","mistake"],true);});
  useEffect(()=>{initial()},[]);
  useEffect(()=>{if(mode==="watch"&&player.ended)exit("bow")},[mode,player.ended]);
  const clearCause=useEffectEvent(()=>setCause(null));
  useEffect(()=>{if(cause)return stage.later(clearCause,1600);},[cause]);
  const watching=mode==="watch";
  const index=player.frame.index, script=scripts[scene], entry=script[index];
  const frameShop=useMemo(()=>watching&&scene==="stall"?shopFrame(index):shop,[watching,scene,index,shop]);
  const shownWet=useMemo(()=>{if(!watching)return wet;const seen=script.slice(0,index+1);return {warm:seen.some(l=>l.beat==="warm"),cold:seen.some(l=>l.beat==="cold")};},[watching,wet,script,index]);
  const shownLabels=useMemo(()=>watching?Object.fromEntries(script.slice(0,index+1).filter(l=>["vapour","cooling","droplets"].includes(l.beat??"")).map(l=>[l.beat,l.hi])) as Partial<Record<Idea,string>>:labels,[watching,labels,script,index]);
  useEffect(()=>{if(!watching)return;const b=entry.beat;if(b==="give5")tinku(5);else if(b==="pair"||b==="take2")tinku(2);else if(b==="cold")tinku("thunder");},[entry,watching]);
  // While watching, reactions follow the scripted line rather than stored state.
  const scripted:"palm"|"cold"|"warm"|null=entry.beat==="give5"||entry.beat==="pair"||entry.beat==="take2"?"palm":entry.beat==="cold"?"cold":entry.beat==="warm"?"warm":null;
  const seenCause=watching?(scripted?{kind:scripted,n:1000+index}:null):cause;
  const seenBeat:Beat=watching?(scripted==="palm"?{kind:"tilt",n:1000+index}:scripted==="cold"?{kind:"thunder",n:1000+index}:{kind:"none",n:beat.n}):beat;
  function manualMode(next:Mode){
    if(watching){player.pause();if(scene==="stall")setShop(frameShop);else{setWet(shownWet);setLabels(shownLabels);}setManual(caption(entry.id));}
    silence();setMiniWatch(false);setMode(next);
  }
  function cue(c:Cue){
    if(ended.current)return;
    if(c.action==="stop"){close("spoken-stop");return;}
    if(c.action==="finish"){close("bow");return;}
    if(c.action==="watch"){
      setAssisted(true);silence();
      if(shop.deal==="small"&&scene==="stall"&&!watching){setMiniWatch(true);say("mini");return;}
      setMode("watch");player.restart();return;
    }
    if(c.action==="direct"||c.action==="play"){manualMode(c.action);if(c.action==="play"){setAssisted(true);setManual({who:"chikki",hi:"Ab manch tumhara. Tinku bajao, ya prop badlo!",en:"Your turn! Move the props or tap Tinku."});}return;}
    manualMode(mode==="play"?"play":"direct");
    if(c.action==="why"){setAssisted(true);say(scene==="water"?"whywater":"whyshop");return;}
    if(c.action==="help"){setAssisted(true);if(scene==="stall"){setShop(startStall("small",role));setTake(false);say("mini");setMiniWatch(true);}else say("whywater");return;}
    if(c.action==="again"){setShop(startStall(deal,role));setWet({cold:false,warm:false});setWaterHistory([]);setLabels({});setTake(false);setMoved(false);setTouched(false);say(scene==="water"?"sign":deal==="fifty"?"fiftysetup":role==="Mithu"?"price":"rolesetup");return;}
    if(scene==="water"){
      if(c.action==="undo"){const prev=waterHistory.at(-1);if(prev){setWet(prev);setWaterHistory(waterHistory.slice(0,-1));setManual({who:"chikki",hi:"Chammach pehle jaisa.",en:"The spoon went back."});}return;}
      if(c.action==="warm"||c.action==="cold"){setWaterHistory([...waterHistory,shownWet]);setTouched(true);setWet({...shownWet,[c.action]:true});say(c.action==="cold"?"air":"warm");notice(c.action);if(c.action==="cold"){tinku("thunder");poke("thunder");}}
      if(c.action==="label"){setLabels({...shownLabels,[c.idea]:c.words});setTouched(true);setManual({hi:c.words,en:"Your words are on the wall!",who:"director"});}
      if(c.action==="rote"){setStamp(true);say("rote");}return;
    }
    if(c.action==="give"||c.action==="take"||c.action==="undo"||c.action==="swap"){
      const next=move(frameShop,"amount" in c?c:{action:c.action});if(next===frameShop){setManual({hi:"Woh sikka yahaan nahi hai.",en:"That coin is not here.",who:"chikki"});return;}
      setShop(next);setTouched(true);
      if("amount" in c){tinku(c.amount);setMoved(true);poke("tilt");notice("palm");}
      if(c.action==="swap"){setManual({hi:next.seller+" ki dukaan!",en:next.seller+" runs the shop now.",who:"chikki"});return;}
      const n=amountGiven(next),due=changeOwed(next);
      setManual({...countLine(next),who:"chikki"});
      if(n===9&&due===7)speak(["count9"]);else if(n===7&&due===7&&next.seller!=="Chikki")speak(["seven"]);else if(n===2&&due===2)speak(["smallwin"]);
      else speak(["hand-count",...numberClips(n),"hand-due",...numberClips(due)]);
    }
  }
  // Stable handles for the memoised sets, so they never re-render just because the clock ticked.
  const cueRef=useRef(cue);useLayoutEffect(()=>{cueRef.current=cue;});
  const act=useCallback((c:Cue)=>cueRef.current(c),[]);
  const ring=useCallback(()=>{tinku("bell");setBeat(b=>({kind:"bell",n:b.n+1}));},[]);
  const missRef=useRef(()=>{});
  useLayoutEffect(()=>{missRef.current=()=>{setUnheard(true);if(mode!=="watch")setManual({who:"chikki",hi:"Suna nahi. Sikka ya chammach chhoo kar dekho.",en:"I didn’t hear that. Say it again or tap a prop."});};});
  const onMiss=useCallback(()=>missRef.current(),[]);
  const doSmall=useEffectEvent(()=>{setMiniWatch(false);const small=move(startStall("small",role),{action:"give",amount:2});setShop(small);say("smallwin");});
  useEffect(()=>{if(miniWatch)return stage.later(doSmall,4300);},[miniWatch]);
  useEffect(()=>{if(!sheet)return;const esc=(e:KeyboardEvent)=>{if(e.key==="Escape")setSheet(false);};window.addEventListener("keydown",esc);return()=>window.removeEventListener("keydown",esc);},[sheet]);
  const entryId=entry.id;
  const cap=useMemo(()=>watching?caption(entryId):manual,[watching,entryId,manual]);
  const talking=watching?player.frame.speaking&&player.playing:voiceOn;
  const speaker=(talking?cap.who:null) as Speaker;
  const scriptedAudio = watching ? entry.id : undefined;
  const readMouth = useEffectEvent(() => {
    const source = scriptedAudio
      ? player.audioFor("/theatre/" + scriptedAudio + ".mp3")
      : sound.current;
    if (!source || source.paused || source.ended || source.readyState < 3) return "0";
    const clip = source.currentSrc.split("/").at(-1) ?? "";
    return envelopes[clip]?.[Math.floor(source.currentTime * 1000 / mouthCues.frameMs)] ?? "0";
  });
  useEffect(() => {
    const puppetStage = stageArt.current;
    if (!puppetStage || (speaker !== "mithu" && speaker !== "chikki")) return;
    let frame = 0;
    function sync() {
      const mouth = readMouth();
      if (puppetStage!.dataset.mouth !== mouth) puppetStage!.dataset.mouth = mouth;
      frame = requestAnimationFrame(sync);
    }
    sync();
    return () => {
      cancelAnimationFrame(frame);
      puppetStage.removeAttribute("data-mouth");
    };
  }, [speaker]);
  const current=modes.find(m=>m.id===mode)!;
  return <section className="show-sheet" aria-label={showCards[scene].title}>
    <div className="scene-frame" ref={stageArt}><h1 className="marquee-title">{showCards[scene].title}</h1>
    {scene==="stall"
      ?<ShopSet shop={frameShop} note={watching?(index<2?"held":index===2?"offering":"kept"):touched?"kept":"offering"} leave={watching?index>=9:balanced(shop)} speaker={speaker} talking={talking} thinking={cap.id==="whyshop"||cap.id==="count9"} coinFocus={seenCause?.kind==="palm"?seenCause.n:0} tinku={seenBeat} take={take} play={mode==="play"} small={shop.deal==="small"} watching={watching} act={act} ring={ring} setTake={setTake}/>
      :<SpoonSet warm={shownWet.warm} cold={shownWet.cold} labels={shownLabels} speaker={speaker} talking={talking} thinking={cap.id==="whywater"||cap.id==="air"} focus={seenCause&&seenCause.kind!=="palm"?seenCause.kind:null} leak={cap.id==="leak"} stamp={stamp} tinku={seenBeat} play={mode==="play"} act={act} ring={ring}/>}</div>
    <CaptionChit cap={cap}/>
    <div className="stage-bar">
      <button className="bar-button modes-button" aria-haspopup="dialog" aria-expanded={sheet} onClick={()=>setSheet(true)}><span aria-hidden="true" className="bar-icon">☰</span><span>{current.label}</span></button>
      <TheatreMic scene={scene} live={live} onCue={act} onMiss={onMiss}/>
      <button className="bar-button stop" onClick={()=>close("stop")}><span aria-hidden="true" className="bar-icon">■</span><span>Stop / Bas</span></button>
    </div>
    {sheet&&<div className="sheet-backdrop" onClick={()=>setSheet(false)}><div className="mode-sheet" role="dialog" aria-modal="true" aria-label="Modes" onClick={e=>e.stopPropagation()}>
      <div className="sheet-head"><h2>How do you want to play?</h2><button autoFocus aria-label="Close" onClick={()=>setSheet(false)}>✕</button></div>
      {modes.map(m=><button key={m.id} aria-pressed={mode===m.id} onClick={()=>{setSheet(false);cue({action:m.id});}}><b>{m.label}</b><small>{m.note}</small></button>)}
      <button className="sheet-finish" onClick={()=>{setSheet(false);close("bow");}}><b>Bow Time ↘</b><small>Finish the show</small></button>
    </div></div>}
  </section>;
}
