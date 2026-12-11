"use client";
import {useEffect,useEffectEvent,useRef,useState} from "react";
import {useCallTimeline} from "@/lib/useCallTimeline";
import {bills,calls,line,scripts,shopFrame} from "@/lib/theatre";
import {coins,startStall,move,balanced,amountGiven,changeOwed,countLine,type Deal,type Role,type Coin} from "@/lib/stall";
import {dabba} from "@/lib/sounds";
import type {Cue} from "@/lib/theatreIntent";
import type {Scene,Visit} from "@/lib/backstage";

import {ShopArt,WaterArt} from "./PaperStage";

type Mode="watch"|"direct"|"play";
type Idea="vapour"|"cooling"|"droplets";
const caption=(id:string)=>({hi:line(id).hi,en:line(id).en,who:line(id).voice});
function numberClips(n:number){return n<=20||n%10===0?["number-"+n]:["number-"+(n-n%10),"number-"+(n%10)];}
export function Show({scene,role,deal,watchFirst,limitMs,onClose}:{scene:Scene;role:Role;deal:Deal;watchFirst:boolean;limitMs:number;onClose:(v:Visit,abrupt:boolean)=>void}){
  const player=useCallTimeline(calls[scene]);
  const [mode,setMode]=useState<Mode>(watchFirst?"watch":"direct");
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
    function next(i:number){if(i>=ids.length || id!==soundId.current || ended.current)return;if(followCaptions)setManual(caption(ids[i]));const a=new Audio("/theatre/"+ids[i]+".mp3");sound.current=a;a.onended=()=>next(i+1);void a.play().catch(()=>{});}next(0);}
  function say(id:string){setManual(caption(id));speak([id]);}
  function close(abrupt:boolean){
    if(ended.current)return;ended.current=true;silence();player.hangUp();
    const change=touched && shop.deal!=="small" && balanced(shop);
    const comparison=touched && wet.cold && wet.warm;
    const evidence:Visit["mode"]=!touched&&assisted?"watched":unheard&&!touched?"unclear":assisted&&touched?"together":change||comparison?"independent":touched?"together":"unclear";
    onClose({scene,mode:evidence,coins:moved,change,comparison},abrupt);
  }
  const deadline=useEffectEvent(()=>close(true));
  useEffect(()=>{const timer=setTimeout(deadline,limitMs);return ()=>clearTimeout(timer)},[limitMs]);
  useEffect(()=>()=>{soundId.current++;sound.current?.pause();},[]);
  const initial=useEffectEvent(()=>{if(watchFirst)player.play();else speak(scene==="water"?["sign","leak"]:deal==="fifty"?["fiftysetup"]:role!=="Mithu"?["rolesetup"]:["price","mistake"],true);});
  useEffect(()=>{initial()},[]);
  const curtain=useEffectEvent(()=>close(false));
  useEffect(()=>{if(mode==="watch"&&player.ended)curtain()},[mode,player.ended]);
  const watching=mode==="watch";
  const index=player.frame.index, script=scripts[scene], entry=script[index];
  const frameShop=watching&&scene==="stall"?shopFrame(index):shop;
  const seen=watching?script.slice(0,index+1):[];
  const shownWet=watching?{warm:seen.some(l=>l.beat==="warm"),cold:seen.some(l=>l.beat==="cold")}:wet;
  const shownLabels=watching?Object.fromEntries(seen.filter(l=>["vapour","cooling","droplets"].includes(l.beat??"")).map(l=>[l.beat,l.hi])):labels;
  useEffect(()=>{if(!watching)return;const beat=entry.beat;if(beat==="give5")dabba(5);else if(beat==="pair"||beat==="take2")dabba(2);else if(beat==="cold")dabba("thunder");},[entry,watching]);
  function manualMode(next:Mode){
    if(watching){player.pause();if(scene==="stall")setShop(frameShop);else{setWet(shownWet);setLabels(shownLabels);}setManual(caption(entry.id));}
    silence();setMiniWatch(false);setMode(next);
  }
  function cue(c:Cue){
    if(c.action==="stop" || c.action==="finish"){close(c.action==="stop");return;}
    if(c.action==="watch"){
      setAssisted(true);silence();
      if(shop.deal==="small"&&scene==="stall"&&!watching){setMiniWatch(true);say("mini");return;}
      setMode("watch");player.restart();return;
    }
    if(c.action==="direct"||c.action==="play"){manualMode(c.action);if(c.action==="play"){setAssisted(true);setManual({who:"Tilli",hi:"Ab manch tumhara. Dabba bajao, ya prop badlo!",en:"Try the props or ring Dabba’s bell."});}return;}
    manualMode(mode==="play"?"play":"direct");
    if(c.action==="why"){setAssisted(true);say(scene==="water"?"whywater":"whyshop");return;}
    if(c.action==="help"){setAssisted(true);if(scene==="stall"){setShop(startStall("small",role));setTake(false);say("mini");setMiniWatch(true);}else say("whywater");return;}
    if(c.action==="again"){setShop(startStall(deal,role));setWet({cold:false,warm:false});setWaterHistory([]);setLabels({});setTake(false);setMoved(false);setTouched(false);say(scene==="water"?"sign":deal==="fifty"?"fiftysetup":role==="Mithu"?"price":"rolesetup");return;}
    if(scene==="water"){
      if(c.action==="undo"){const prev=waterHistory.at(-1);if(prev){setWet(prev);setWaterHistory(waterHistory.slice(0,-1));setManual({who:"Tilli",hi:"Chammach pehle jaisa.",en:"Last spoon move undone."});}return;}
      if(c.action==="warm"||c.action==="cold"){setWaterHistory([...waterHistory,shownWet]);setTouched(true);setWet({...shownWet,[c.action]:true});say(c.action==="cold"?"air":"warm");if(c.action==="cold")dabba("thunder");}
      if(c.action==="label"){setLabels({...shownLabels,[c.idea]:c.words});setTouched(true);setManual({hi:c.words,en:"Your words on the page",who:"director"});}
      if(c.action==="rote"){setStamp(true);say("rote");}return;
    }
    if(c.action==="give"||c.action==="take"||c.action==="undo"||c.action==="swap"){
      const next=move(frameShop,"amount" in c?c:{action:c.action});if(next===frameShop){setManual({hi:"Woh sikka yahaan nahi hai.",en:"That coin isn’t here to move.",who:"Tilli"});return;}
      setShop(next);setTouched(true);
      if("amount" in c){dabba(c.amount);setMoved(true);}
      if(c.action==="swap"){setManual({hi:next.seller+" ki dukaan!",en:next.seller+" is the shopkeeper.",who:"Tilli"});return;}
      const n=amountGiven(next),due=changeOwed(next);
      setManual({...countLine(next),who:"Tilli"});
      if(n===9&&due===7)speak(["count9"]);else if(n===7&&due===7&&next.seller!=="Tilli")speak(["seven"]);else if(n===2&&due===2)speak(["smallwin"]);
      else speak(["hand-count",...numberClips(n),"hand-due",...numberClips(due)]);
    }
  }
  const direction=useEffectEvent((e:Event)=>cue((e as CustomEvent<Cue>).detail));
  const missed=useEffectEvent(()=>{setUnheard(true);if(mode!=="watch")setManual({who:"Tilli",hi:"Suna nahi. Sikka ya chammach chhoo kar dekho.",en:"I missed that. Try again or tap a prop."});});
  useEffect(()=>{window.addEventListener("theatre-direction",direction);window.addEventListener("theatre-unheard",missed);return()=>{window.removeEventListener("theatre-direction",direction);window.removeEventListener("theatre-unheard",missed);}},[]);
  const doSmall=useEffectEvent(()=>{setMiniWatch(false);const small=move(startStall("small",role),{action:"give",amount:2});setShop(small);say("smallwin");});
  useEffect(()=>{if(miniWatch){const timer=setTimeout(doSmall,4300);return()=>clearTimeout(timer)}},[miniWatch]);
  const cap=watching?caption(entry.id):manual;
  return <section className="show-sheet" aria-label={bills[scene].title}>
    <header className="show-head"><div><span className="kicker">{bills[scene].subject} · Planned for this week</span><h1>{bills[scene].title}</h1><a className="chapter" href={bills[scene].url} target="_blank" rel="noreferrer">{bills[scene].book} ↗</a></div><button className="stop" onClick={()=>close(true)}>■ Stop / Bas</button></header>
    <div className="proscenium"><div className="valance"/><div className="set">{scene==="stall"?<ShopArt shop={frameShop} note={watching?index===2:!touched} leave={watching?index>=9:balanced(shop)}/>:<WaterArt {...shownWet} labels={shownLabels}/>}</div></div>
    <div className="speech" aria-live="polite"><b>{cap.who==="child"?"Guest director":cap.who}</b><p>{cap.hi}</p><small>{cap.en}</small></div>
    <div className="directing">{scene==="stall"?<><div className="coin-row"><button aria-pressed={take} onClick={()=>setTake(!take)}>{take?"↶ Take back":"→ Give"}</button>{coins.map(c=><button key={c} className={"coin-button c"+c} aria-label={(take?"Take ":"Give ")+c} onClick={()=>cue({action:take?"take":"give",amount:c as Coin})}>₹{c}</button>)}<button onClick={()=>cue({action:"undo"})}>↶ Undo</button><button onClick={()=>cue({action:"swap"})}>⇄ Swap roles</button></div>{shop.deal==="small"&&!watching&&<button onClick={()=>cue({action:"again"})}>Reopen original shop</button>}</>:<div className="coin-row"><button onClick={()=>cue({action:"warm"})}>☀ Warm spoon</button><button onClick={()=>cue({action:"cold"})}>❄ Cold spoon</button><button onClick={()=>cue({action:"undo"})}>↶ Undo</button><button onClick={()=>cue({action:"rote"})}>{stamp?"रट्टा!":"Parrot the line"}</button></div>}</div>
    {mode==="play"&&<button className="dabba-play" onClick={()=>dabba("bell")}>♬ Ring Dabba</button>}<div className="mode-row">{(["direct","watch","play","why","help"] as const).map(m=><button aria-pressed={mode===m} key={m} onClick={()=>cue({action:m})}>{({direct:"Direct",watch:"Watch",play:"Play",why:"Why?",help:"Help"})[m]}</button>)}<button onClick={()=>close(false)}>Curtain call ↘</button></div>
  </section>;
}

