"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {DoodleDefs} from "./Doodles";
import {MarqueeArt,Mouse,Tin} from "./PaperStage";
import {MithuFace} from "./MithuDoodle";
import {Show} from "./Show";
import {GrownUps} from "./GrownUps";
import {showCards} from "@/lib/theatre";
import {loadPropBox,savePropBox,addToPropBox,type Pin,type PropBox,type Visit,type Scene} from "@/lib/propBox";
import {stage,type StageEndReason} from "@/lib/stageSession";
import {tinku,unlockAudio} from "@/lib/sounds";
import "./theatre.css";
export const pinNames={spoon:"Cold spoon",moustache:"Paper moustache",fifty:"₹50 customer"};
const LIMIT_KEY="mithu.theatre.limit";
function Prop({pin}:{pin:Pin}){
  return <svg viewBox="0 0 90 48" aria-hidden="true" fill="none" stroke="#463c36" strokeWidth="2.5">{pin==="spoon"?<g transform="rotate(-23 40 23)"><ellipse cx="24" cy="23" rx="17" ry="12" fill="#b4ccd1"/><path d="M40 21 l39 -2 q7 3 0 7 l-39 -1Z" fill="#bccbcc"/></g>:pin==="fifty"?<g transform="rotate(-5 45 22)"><path d="M5 9 L82 7 84 38 6 40Z" fill="#99c2ac"/><text x="25" y="31" stroke="none" fill="#3e5147" fontSize="22">₹50</text></g>:<g><path d="M4 21 q18 10 25 -4 q9 -10 16 0 q8 -10 16 1 q10 12 23 -1 q-4 28 -38 14 q-29 17 -42 -10Z" fill="#483837"/><path d="M39 8 l12 2 -2 14 -12 -1Z" fill="#e2be86"/></g>}</svg>;
}
type Page="closed"|"cards"|"scene"|"bow";
export function PaperTheatre({live,available}:{live:boolean;available:boolean}){
  const [page,setPage]=useState<Page>("closed");
  const [run,setRun]=useState(0);
  const [scene,setScene]=useState<Scene>("stall"),[pin,setPin]=useState<Pin|null>(null);
  const [box,setBox]=useState<PropBox>({pins:[]}),[pinned,setPinned]=useState(false);
  const [limit,setLimit]=useState(5),[showChoice,setShowChoice]=useState(true);
  useEffect(()=>()=>stage.endStage("unmount"),[]);
  function save(s:PropBox){setBox(s);try{savePropBox(localStorage,s);}catch{/* Storage may be unavailable. */}}
  function chooseLimit(n:number){setLimit(n);try{localStorage.setItem(LIMIT_KEY,String(n));}catch{/* Storage may be unavailable. */}}
  function readLimit(){try{const n=Number(localStorage.getItem(LIMIT_KEY));if([2,3,5].includes(n))setLimit(n);}catch{/* Storage may be unavailable. */}}
  function open(){readLimit();try{setBox(loadPropBox(localStorage));}catch{/* Storage may be unavailable. */}unlockAudio();tinku("creak");setPage("cards");}
  function start(s:Scene,p:Pin|null=null){stage.endStage("show-cards");unlockAudio();tinku("bell");setScene(s);setPin(p);setPinned(false);setShowChoice(true);setRun(r=>r+1);setPage("scene");}
  function end(v:Visit,how:StageEndReason){
    save({...box,visit:v});
    if(how!=="bow"){setPage("closed");return;}
    setPage("bow");tinku("bell");
    void stage.clip(new Audio("/theatre/thanks.mp3")).play().catch(()=>{});
  }
  function stop(){stage.endStage("stop");setPage("closed");}
  function backToCards(){stage.endStage("show-cards");setPage("cards");}
  const nextRole=box.role??"Mithu";
  const propBox=<section className="prop-box"><div className="prop-box-heading"><h2>Prop Box</h2><span>tap a prop to play again</span></div><div className="prop-box-cards">{box.pins.length?box.pins.map(p=><button key={p} className="prop-card" onClick={()=>start(p==="spoon"?"water":"stall",p)}><Prop pin={p}/>{pinNames[p]} ↗</button>):<p>Finish a show to get a prop.</p>}</div></section>;
  return <main className={"theatre-desk page-"+page}><DoodleDefs boil={false}/><div className="theatre-wrap">
    <header className="theatre-nav"><Link href="/" className="wordmark" onClick={()=>{if(page!=="closed")stop();}}>Mithu<span>’s</span></Link><GrownUps live={live} available={available} limit={page==="scene"?undefined:limit} onLimit={chooseLimit} onOpen={readLimit}/></header>
    {page==="closed"?<div className="closed-desk"><button className="closed-book" onClick={open} aria-label="Open the book"><span className="binding"/><span className="book-ticket">Mithu’s</span><span className="book-title">Paper<br/>Theatre</span><span className="book-bird"><MithuFace/></span><span className="book-open">Open ↗</span></button></div>:
    page==="scene"?<Show key={run} scene={scene} role={nextRole} deal={pin==="fifty"?"fifty":"ordinary"} watchFirst={!live&&!pin&&(scene==="water"||!box.role)} limitMs={limit*60000} live={live} onClose={end}/>:
    <article className={"open-book "+(page==="bow"?"closing":"")}><div className="book-thread"/><div className="marquee"><div><span className="kicker">Mithu’s Paper Theatre</span><h1>{page==="bow"?"Bow Time":"Pick a show"}</h1><p>{page==="bow"?showCards[scene].title:"Mithu, Chikki & Tinku"}</p></div><MarqueeArt/></div>
    {page==="cards"?<><div className="show-cards">{(["water","stall"] as const).map(s=><button key={s} className={"show-card "+s} onClick={()=>start(s)}><span className="show-card-prop"><Prop pin={s==="water"?"spoon":"moustache"}/></span><span className="show-card-title">{showCards[s].title}</span><small>{showCards[s].tagline}</small></button>)}</div>{propBox}<div className="book-foot"><button onClick={stop}>Close the book</button></div></>:
    <><div className="bow-main"><h2>{pinned?"It’s in your Prop Box!":"Pick a prop for your Prop Box"}</h2><div className="pin-picker">{(scene==="stall"?["moustache","fifty"]:["spoon"]).map(k=>{const p=k as Pin;return <button disabled={pinned} className="prop-card" key={p} onClick={()=>{save(addToPropBox(box,p));setPinned(true);}}><Prop pin={p}/>{pinNames[p]}</button>;})}</div>
    {showChoice?<div className="teaser"><svg aria-hidden="true" viewBox="0 0 108 80"><Mouse x={14} y={0}/><Tin x={75} y={31}/></svg><div><h3>Next time, who runs the Guava Shop?</h3>{([["You","Me"],["Chikki","Chikki"]] as const).map(([role,label])=><button key={role} onClick={()=>{save({...box,role});setShowChoice(false);}}>{label}</button>)}</div></div>:<p>Next shopkeeper: {box.role==="You"?"you!":box.role}</p>}</div>{propBox}<div className="book-foot"><button onClick={backToCards}>Back to Show Cards</button><button className="stop" onClick={stop}>■ Stop / Bas</button></div></>}
    </article>}</div></main>;
}
