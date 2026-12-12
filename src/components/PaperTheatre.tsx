"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {Show} from "./Show";
import {LanguageChoices} from "./LanguageChoices";
import {readLanguage,saveLanguage,type SpokenLanguage} from "@/lib/voice/languages";
import {lineAudio} from "@/lib/theatre";
import {GrownUps} from "./GrownUps";
import {BowStage,Braces,CardsStage,ClosedBook,OpeningGag,PropArt,PropBox,propNames} from "./theatre/Screens";
import {showCards} from "@/lib/theatre";
import {loadPropBox,savePropBox,addToPropBox,type Pin,type PropBox as Box,type Visit,type Scene} from "@/lib/propBox";
import {stage,type StageEndReason} from "@/lib/stageSession";
import {theatreGag,theatreOpening,tinku,unlockAudio} from "@/lib/sounds";
import "./theatre.css";

const LIMIT_KEY="mithu.theatre.limit", OPENED_KEY="mithu.theatre.opened.v1";
/** Opening: 850 ms unfold, then the curtain gag; Show Cards are live at OPEN_MS. */
const GAG_AT=850, OPEN_MS=2150;
type Page="closed"|"opening"|"cards"|"scene"|"bow";
function storage<T>(fn:(s:Storage)=>T,fallback:T):T{try{return fn(localStorage);}catch{return fallback;}}

export function PaperTheatre({live,available,variantSeed}:{live:boolean;available:boolean;variantSeed?:number}){
  const [page,setPage]=useState<Page>("closed");
  const [language,setLanguage]=useState<SpokenLanguage>("en");
  const [showLanguage,setShowLanguage]=useState(false);
  const [run,setRun]=useState(0);
  const [scene,setScene]=useState<Scene>("stall"),[pin,setPin]=useState<Pin|null>(null);
  const [box,setBox]=useState<Box>({pins:[]}),[pinned,setPinned]=useState(false);
  const [limit,setLimit]=useState(5),[showChoice,setShowChoice]=useState(true);
  const timers=useRef<number[]>([]);
  useEffect(()=>()=>{timers.current.forEach(clearTimeout);stage.endStage("unmount");},[]);
  useEffect(()=>{
    if(page!=="cards"||!showLanguage)return;
    const src=lineAudio("language-welcome","en");
    if(!src)return;
    const audio=stage.clip(new Audio(src));
    void audio.play().catch(()=>{});
    return ()=>audio.pause();
  },[page,showLanguage]);
  function save(s:Box){setBox(s);storage(db=>savePropBox(db,s),undefined);}
  function readLimit(){const n=storage(db=>Number(db.getItem(LIMIT_KEY)),0);if([2,3,5].includes(n))setLimit(n);}
  function chooseLimit(n:number){setLimit(n);storage(db=>db.setItem(LIMIT_KEY,String(n)),undefined);}
  function open(){
    if(page!=="closed")return;
    readLimit();setBox(storage(db=>loadPropBox(db),{pins:[]}));unlockAudio();
    const preference=storage(db=>readLanguage(db),{language:"en" as SpokenLanguage,chosen:false});
    setLanguage(preference.language);setShowLanguage(!preference.chosen&&!storage(db=>db.getItem(OPENED_KEY)==="1",false));
    const returning=storage(db=>db.getItem(OPENED_KEY)==="1",false);
    const still=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(returning||still){tinku("creak");setPage("cards");return;}
    storage(db=>db.setItem(OPENED_KEY,"1"),undefined);
    theatreOpening();setPage("opening");
    timers.current.push(window.setTimeout(theatreGag,GAG_AT),window.setTimeout(()=>setPage(p=>p==="opening"?"cards":p),OPEN_MS));
  }
  function chooseLanguage(next:SpokenLanguage){
    storage(db=>saveLanguage(db,next),undefined);setLanguage(next);setShowLanguage(false);

  }
  function start(s:Scene,p:Pin|null=null){setShowLanguage(false);stage.endStage("show-cards");unlockAudio();tinku("bell");setScene(s);setPin(p);setPinned(false);setShowChoice(true);setRun(r=>r+1);setPage("scene");}
  /** Every way off the stage lands here through endStage, including navigation and unmount. */
  function end(v:Visit,how:StageEndReason){
    const latest=storage(db=>loadPropBox(db),box);
    save({...latest,visit:v});
    if(how==="unmount"||how==="navigate")return;
    if(how!=="bow"){setPage("closed");return;}
    setPage("bow");tinku("bell");
    const src=lineAudio("thanks",language);if(src)void stage.clip(new Audio(src)).play().catch(()=>{});
  }
  function stop(){stage.endStage("stop");setPage("closed");}
  function backToCards(){stage.endStage("show-cards");setPage("cards");}
  const nextRole=box.role??"Mithu";
  const theatreOpen=page==="opening"||page==="cards";
  return <main className={"theatre-desk page-"+page}><div className="theatre-wrap">
    <header className="theatre-nav"><Link href="/" className="wordmark" onClick={()=>{if(page!=="closed")stop();}}>Mithu<span>’s</span></Link><GrownUps live={live} available={available} limit={page==="scene"?undefined:limit} onLimit={chooseLimit} onOpen={readLimit} language={language} onLanguage={chooseLanguage}/></header>
    {(page==="closed"||theatreOpen)&&<div className={"theatre-box is-"+page}>
      <div className="op-tilt">
        {theatreOpen&&<div className="op-wall"><CardsStage pins={box.pins} onPick={s=>start(s)} onPlay={p=>start(p==="spoon"?"water":"stall",p)} curtainDown={page==="opening"}/></div>}
        {page==="opening"&&<><Braces/><OpeningGag/></>}
        {page!=="cards"&&<div className="op-cover" onClick={open}>
          <ClosedBook/>
          {page==="closed"&&<><span className="corner-hint" aria-hidden="true">Tap the corner</span><button type="button" className="corner-hit" aria-label="Open the book" onClick={e=>{e.stopPropagation();open();}}/></>}
        </div>}
      </div>
    </div>}
    {page==="cards"&&showLanguage&&<LanguageChoices first language={language} choose={chooseLanguage}/>}
    {page==="cards"&&<div className="under-stage"><button className="link-button" onClick={stop}>Close the book</button></div>}
    {page==="scene"&&<Show key={run} scene={scene} language={language} variantSeed={variantSeed===undefined?undefined:variantSeed+run-1} role={nextRole} deal={pin==="fifty"?"fifty":"ordinary"} watchFirst={variantSeed===undefined&&!live&&!pin&&(scene==="water"||!box.role)} limitMs={limit*60000} live={live} onClose={end}/>}
    {page==="bow"&&<section className="bow-page" aria-label="Bow Time">
      <h1 className="show-title">Bow Time</h1>
      <BowStage title={showCards[scene].title}/>
      <div className="bow-panel">
        <h2>{pinned?"It’s in your Prop Box!":"Pick a prop for your Prop Box"}</h2>
        <div className="pick-row">{(scene==="stall"?["moustache","fifty"]:["spoon"]).map(k=>{const p=k as Pin;return <button key={p} type="button" className="pick-prop" disabled={pinned} onClick={()=>{save(addToPropBox(box,p));setPinned(true);}}><PropArt pin={p}/><span>{propNames[p]}</span></button>;})}</div>
        <PropBox pins={box.pins} opening empty="Pick a prop to put in!"/>
        {showChoice?<div className="next-time"><h3>Next time, who runs the Guava Shop?</h3><div>{([["You","Me"],["Chikki","Chikki"]] as const).map(([role,label],i)=><button key={role} type="button" className={"paper-tag t"+i} onClick={()=>{save({...box,role});setShowChoice(false);}}>{label}</button>)}</div></div>
          :<p className="next-time">Next shopkeeper: {box.role==="You"?"you!":box.role}</p>}
        <div className="book-foot"><button className="link-button" onClick={backToCards}>Back to Show Cards</button><button className="bar-button stop" onClick={stop}><span aria-hidden="true" className="bar-icon">■</span><span>Stop / Bas</span></button></div>
      </div>
    </section>}
  </div></main>;
}
