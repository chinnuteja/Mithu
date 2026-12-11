"use client";
import {useEffect,useEffectEvent,useRef,useState} from "react";
import {useCallTimeline} from "@/lib/useCallTimeline";
import {showCards,calls,line,scripts,shopFrame} from "@/lib/theatre";
import {coins,startStall,move,balanced,amountGiven,changeOwed,countLine,type Deal,type Role,type Coin} from "@/lib/stall";
import {tinku} from "@/lib/sounds";
import {stage,type StageEndReason} from "@/lib/stageSession";
import type {Cue} from "@/lib/theatreIntent";
import type {Scene,Visit} from "@/lib/propBox";
import {ShopArt,WaterArt} from "./PaperStage";
import {TheatreMic} from "./TheatreMic";

type Mode="watch"|"direct"|"play";
type Idea="vapour"|"cooling"|"droplets";
const caption=(id:string)=>({hi:line(id).hi,en:line(id).en,who:line(id).voice});
function numberClips(n:number){return n<=20||n%10===0?["number-"+n]:["number-"+(n-n%10),"number-"+(n%10)];}
const modes=[
  {id:"watch",label:"Just watch",note:"Mithu and friends do it"},
  {id:"direct",label:"I’ll do it",note:"You move the props"},
  {id:"play",label:"Free play",note:"Try anything"},
  {id:"help",label:"Help me",note:"Make it easier"},
  {id:"why",label:"Why?",note:"Hear why it works"},
] as const;
const speakers:Record<string,string>={child:"Kid",director:"You",mithu:"Mithu",chikki:"Chikki"};

export function Show({scene,role,deal,watchFirst,limitMs,live,onClose}:{scene:Scene;role:Role;deal:Deal;watchFirst:boolean;limitMs:number;live:boolean;onClose:(v:Visit,how:StageEndReason)=>void}){
  const player=useCallTimeline(calls[scene]);
  const [mode,setMode]=useState<Mode>(watchFirst?"watch":"direct");
  const [sheet,setSheet]=useState(false);
  const [shop,setShop]=useState(()=>startStall(deal,role));
  const [wet,setWet]=useState({cold:false,warm:false});
  const [labels,setLabels]=useState<Partial<Record<Idea,string>>>({});
  const [manual,setManual]=useState(()=>caption(scene==="water"?"sign":deal==="fifty"?"fiftysetup":role==="Mithu"?"price":"rolesetup"));
  const [stamp,setStamp]=useState(false);
  const [waterHistory,setWaterHistory]=useState<{cold:boolean;warm:boolean}[]>([]);
  const [take,setTake]=useState(false);
  const [assisted,setAssisted]=useState(watchFirst);
  const [touched,setTouched]=useState(false);
  const [moved,setMoved]=useState(false);
  const [unheard,setUnheard]=useState(false);
  const [miniWatch,setMiniWatch]=useState(false);
  const ended=useRef(false), sound=useRef<HTMLAudioElement|null>(null), soundId=useRef(0);
  function silence(){soundId.current++;if(sound.current){sound.current.onended=null;sound.current.pause();sound.current=null;}}
  function speak(ids:string[],followCaptions=false){silence();const id=soundId.current;
    function next(i:number){if(i>=ids.length || id!==soundId.current || ended.current)return;if(followCaptions)setManual(caption(ids[i]));const a=stage.clip(new Audio("/theatre/"+ids[i]+".mp3"));sound.current=a;a.onended=()=>next(i+1);void a.play().catch(()=>{});}next(0);}
  function say(id:string){setManual(caption(id));speak([id]);}
  /** Every way off the stage comes through here, and through the one stage cleanup. */
  function close(how:StageEndReason){
    if(ended.current)return;ended.current=true;
    silence();player.silence();player.hangUp();stage.endStage(how);
    const change=touched && shop.deal!=="small" && balanced(shop);
    const comparison=touched && wet.cold && wet.warm;
    const evidence:Visit["mode"]=!touched&&assisted?"watched":unheard&&!touched?"unclear":assisted&&touched?"together":change||comparison?"independent":touched?"together":"unclear";
    onClose({scene,mode:evidence,coins:moved,change,comparison},how);
  }
  const exit=useEffectEvent((how:StageEndReason)=>close(how));
  useEffect(()=>stage.later(()=>exit("timer"),limitMs),[limitMs]);
  useEffect(()=>{
    const hidden=()=>{if(document.visibilityState==="hidden")exit("hidden");};
    const gone=()=>exit("hidden");
    document.addEventListener("visibilitychange",hidden);window.addEventListener("pagehide",gone);
    return()=>{document.removeEventListener("visibilitychange",hidden);window.removeEventListener("pagehide",gone);};
  },[]);
  // Unmount (route change, back button): clean up without saving a visit.
  useEffect(()=>{ended.current=false;return()=>{if(!ended.current){ended.current=true;silence();stage.endStage("unmount");}};},[]);
  const initial=useEffectEvent(()=>{if(watchFirst)player.play();else speak(scene==="water"?["sign","leak"]:deal==="fifty"?["fiftysetup"]:role!=="Mithu"?["rolesetup"]:["price","mistake"],true);});
  useEffect(()=>{initial()},[]);
  useEffect(()=>{if(mode==="watch"&&player.ended)exit("bow")},[mode,player.ended]);
  const watching=mode==="watch";
  const index=player.frame.index, script=scripts[scene], entry=script[index];
  const frameShop=watching&&scene==="stall"?shopFrame(index):shop;
  const seen=watching?script.slice(0,index+1):[];
  const shownWet=watching?{warm:seen.some(l=>l.beat==="warm"),cold:seen.some(l=>l.beat==="cold")}:wet;
  const shownLabels=watching?Object.fromEntries(seen.filter(l=>["vapour","cooling","droplets"].includes(l.beat??"")).map(l=>[l.beat,l.hi])):labels;
  useEffect(()=>{if(!watching)return;const beat=entry.beat;if(beat==="give5")tinku(5);else if(beat==="pair"||beat==="take2")tinku(2);else if(beat==="cold")tinku("thunder");},[entry,watching]);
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
    if(c.action==="direct"||c.action==="play"){manualMode(c.action);if(c.action==="play"){setAssisted(true);setManual({who:"chikki",hi:"Ab manch tumhara. Tinku bajao, ya prop badlo!",en:"Your turn! Move the props or ring Tinku’s bell."});}return;}
    manualMode(mode==="play"?"play":"direct");
    if(c.action==="why"){setAssisted(true);say(scene==="water"?"whywater":"whyshop");return;}
    if(c.action==="help"){setAssisted(true);if(scene==="stall"){setShop(startStall("small",role));setTake(false);say("mini");setMiniWatch(true);}else say("whywater");return;}
    if(c.action==="again"){setShop(startStall(deal,role));setWet({cold:false,warm:false});setWaterHistory([]);setLabels({});setTake(false);setMoved(false);setTouched(false);say(scene==="water"?"sign":deal==="fifty"?"fiftysetup":role==="Mithu"?"price":"rolesetup");return;}
    if(scene==="water"){
      if(c.action==="undo"){const prev=waterHistory.at(-1);if(prev){setWet(prev);setWaterHistory(waterHistory.slice(0,-1));setManual({who:"chikki",hi:"Chammach pehle jaisa.",en:"The spoon went back."});}return;}
      if(c.action==="warm"||c.action==="cold"){setWaterHistory([...waterHistory,shownWet]);setTouched(true);setWet({...shownWet,[c.action]:true});say(c.action==="cold"?"air":"warm");if(c.action==="cold")tinku("thunder");}
      if(c.action==="label"){setLabels({...shownLabels,[c.idea]:c.words});setTouched(true);setManual({hi:c.words,en:"Your words are on the page!",who:"director"});}
      if(c.action==="rote"){setStamp(true);say("rote");}return;
    }
    if(c.action==="give"||c.action==="take"||c.action==="undo"||c.action==="swap"){
      const next=move(frameShop,"amount" in c?c:{action:c.action});if(next===frameShop){setManual({hi:"Woh sikka yahaan nahi hai.",en:"That coin is not here.",who:"chikki"});return;}
      setShop(next);setTouched(true);
      if("amount" in c){tinku(c.amount);setMoved(true);}
      if(c.action==="swap"){setManual({hi:next.seller+" ki dukaan!",en:next.seller+" runs the shop now.",who:"chikki"});return;}
      const n=amountGiven(next),due=changeOwed(next);
      setManual({...countLine(next),who:"chikki"});
      if(n===9&&due===7)speak(["count9"]);else if(n===7&&due===7&&next.seller!=="Chikki")speak(["seven"]);else if(n===2&&due===2)speak(["smallwin"]);
      else speak(["hand-count",...numberClips(n),"hand-due",...numberClips(due)]);
    }
  }
  const missed=()=>{setUnheard(true);if(mode!=="watch")setManual({who:"chikki",hi:"Suna nahi. Sikka ya chammach chhoo kar dekho.",en:"I didn’t hear that. Say it again or tap a prop."});};
  const doSmall=useEffectEvent(()=>{setMiniWatch(false);const small=move(startStall("small",role),{action:"give",amount:2});setShop(small);say("smallwin");});
  useEffect(()=>{if(miniWatch)return stage.later(doSmall,4300);},[miniWatch]);
  useEffect(()=>{if(!sheet)return;const esc=(e:KeyboardEvent)=>{if(e.key==="Escape")setSheet(false);};window.addEventListener("keydown",esc);return()=>window.removeEventListener("keydown",esc);},[sheet]);
  const cap=watching?caption(entry.id):manual;
  const current=modes.find(m=>m.id===mode)!;
  return <section className="show-sheet" aria-label={showCards[scene].title}>
    <h1 className="show-title">{showCards[scene].title}</h1>
    <div className="proscenium"><div className="valance"/><div className="set">{scene==="stall"?<ShopArt shop={frameShop} note={watching?index===2:!touched} leave={watching?index>=9:balanced(shop)}/>:<WaterArt {...shownWet} labels={shownLabels}/>}</div></div>
    <div className="speech" aria-live="polite"><b>{speakers[cap.who]??cap.who}</b><p>{cap.hi}</p><small>{cap.en}</small></div>
    <div className="prop-tray" aria-label="Props">{scene==="stall"?<>
      <button className="tray-toggle" aria-pressed={take} onClick={()=>setTake(!take)}>{take?"↶ Take back":"→ Give"}</button>
      {coins.map(c=><button key={c} className={"coin-button c"+c} aria-label={(take?"Take back ₹":"Give ₹")+c} onClick={()=>cue({action:take?"take":"give",amount:c as Coin})}>₹{c}</button>)}
      <button onClick={()=>cue({action:"undo"})} aria-label="Undo">↶</button><button onClick={()=>cue({action:"swap"})}>⇄ Swap</button>
      {shop.deal==="small"&&!watching&&<button onClick={()=>cue({action:"again"})}>Big shop</button>}
    </>:<>
      <button onClick={()=>cue({action:"warm"})}>☀ Warm spoon</button><button onClick={()=>cue({action:"cold"})}>❄ Cold spoon</button>
      <button onClick={()=>cue({action:"undo"})} aria-label="Undo">↶</button><button onClick={()=>cue({action:"rote"})}>{stamp?"रट्टा!":"Say the book line"}</button>
    </>}{mode==="play"&&<button onClick={()=>tinku("bell")}>♬ Ring Tinku</button>}</div>
    <div className="stage-bar">
      <button className="bar-button modes-button" aria-haspopup="dialog" aria-expanded={sheet} onClick={()=>setSheet(true)}><span aria-hidden="true">☰</span><span>{current.label}</span></button>
      <TheatreMic scene={scene} live={live} onCue={cue} onMiss={missed}/>
      <button className="bar-button stop" onClick={()=>close("stop")}><span aria-hidden="true">■</span><span>Stop / Bas</span></button>
    </div>
    {sheet&&<div className="sheet-backdrop" onClick={()=>setSheet(false)}><div className="mode-sheet" role="dialog" aria-modal="true" aria-label="Modes" onClick={e=>e.stopPropagation()}>
      <div className="sheet-head"><h2>How do you want to play?</h2><button autoFocus aria-label="Close" onClick={()=>setSheet(false)}>✕</button></div>
      {modes.map(m=><button key={m.id} aria-pressed={mode===m.id} onClick={()=>{setSheet(false);cue({action:m.id});}}><b>{m.label}</b><small>{m.note}</small></button>)}
      <button className="sheet-finish" onClick={()=>{setSheet(false);close("bow");}}><b>Bow Time ↘</b><small>Finish the show</small></button>
    </div></div>}
  </section>;
}
