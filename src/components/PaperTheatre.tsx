"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {Show} from "./Show";
import {ChapterShow} from "./ChapterShow";
import {ChapterHomeShow} from "./ChapterHomeShow";
import {isChapterId,type ShowId} from "@/packs/ids";
import {HomeShow} from "./HomeShow";
import {enterHomeShow} from "@/lib/homeShow";
import {NotebookPicker} from "./NotebookPicker";
import {syncEvidence} from "@/lib/classes/client";
import {nextAdaptation,readEvidence,saveEvidence,type Adaptation,type IdeaEvidence,type VisitReceipt} from "@/lib/evidence";
import {addNotebook,notebookStorage,readNotebooks,saveNotebooks,type NotebookIndex} from "@/lib/profiles";
import {TheatreMic} from "./TheatreMic";
import {VoiceRepair} from "./VoiceRepair";
import type {Repair,TurnCue} from "@/lib/voice/router";
import {createVoiceJournal} from "@/lib/voice/journal";
import {createMoveIds} from "@/lib/voice/turns";
import {LanguageChoices} from "./LanguageChoices";
import {readLanguage,saveLanguage,type SpokenLanguage} from "@/lib/voice/languages";
import {lineAudio} from "@/lib/theatre";
import type {theatreCapabilities} from "@/lib/live/config";
import {GrownUps} from "./GrownUps";
import {BowStage,Braces,CardsStage,ShowCatalogue,ClosedBook,OpeningGag,PropArt,PropBox,propNames} from "./theatre/Screens";
import {allShowCards as showCards} from "@/lib/theatre";
import {loadPropBox,savePropBox,addToPropBox,type Pin,type PropBox as Box,type Visit} from "@/lib/propBox";
import {stage,type StageEndReason} from "@/lib/stageSession";
import {theatreGag,theatreOpening,tinku,unlockAudio} from "@/lib/sounds";
import "./theatre.css";
import "./notebooks.css";

const LIMIT_KEY="mithu.theatre.limit", OPENED_KEY="mithu.theatre.opened.v1";
/** Opening: 850 ms unfold, then the curtain gag; Show Cards are live at OPEN_MS. */
const GAG_AT=850, OPEN_MS=2150;
type Page="closed"|"opening"|"cards"|"scene"|"bow"|"home";
function storage<T>(fn:(s:Storage)=>T,fallback:T):T{try{return fn(localStorage);}catch{return fallback;}}

export function PaperTheatre({capabilities,offline=false,variantSeed}:{capabilities:ReturnType<typeof theatreCapabilities>;offline?:boolean;variantSeed?:number}){
  const available=capabilities.transcription,apiVoice=available&&!offline;
  const grading=apiVoice&&capabilities.grading;
  const [notebooks,setNotebooks]=useState<NotebookIndex>();
  const active=notebooks?.active;
  useEffect(()=>{const load=()=>setNotebooks(storage(readNotebooks,{active:null,notebooks:[]}));load();},[]);
  function profile<T>(fn:(db:Pick<Storage,"getItem"|"setItem"|"removeItem">)=>T,fallback:T){
    return active?storage(db=>fn(notebookStorage(db,active)),fallback):fallback;
  }
  const [page,setPage]=useState<Page>("closed");
  const atHomeShow=page==="home";
  useEffect(()=>{
    if(!active||atHomeShow)return;
    const send=()=>{void syncEvidence(active,storage(db=>readEvidence(notebookStorage(db,active)),[])).catch(()=>{});};
    send();window.addEventListener("online",send);return()=>window.removeEventListener("online",send);
  },[active,atHomeShow]);
  const [resumeMic,setResumeMic]=useState(false);
  const [frontMiss,setFrontMiss]=useState(false);
  const [frontRepair,setFrontRepair]=useState<Repair|null>(null);
  const handoff=useRef(false);
  const moveIds=useRef(createMoveIds()).current;
  const journal=useRef(createVoiceJournal()).current;
  const prompted=useRef(false);
  const [language,setLanguage]=useState<SpokenLanguage>("en");
  const [showLanguage,setShowLanguage]=useState(false);
  const [showCatalogue,setShowCatalogue]=useState(false);
  const [manageNotebooks,setManageNotebooks]=useState(false);
  const [run,setRun]=useState(0);
  const [adaptation,setAdaptation]=useState<Adaptation>();
  const [scene,setScene]=useState<ShowId>("stall"),[pin,setPin]=useState<Pin|null>(null);
  const [box,setBox]=useState<Box>({pins:[]}),[pinned,setPinned]=useState(false);
  const [limit,setLimit]=useState(5),[showChoice,setShowChoice]=useState(true);
  const timers=useRef<number[]>([]);
  useEffect(()=>()=>{timers.current.forEach(clearTimeout);stage.endStage("unmount");},[]);
  useEffect(()=>{
    if(page!=="cards"||prompted.current)return;
    prompted.current=true;
    let playing:HTMLAudioElement|undefined;
    const token=stage.claim();
    function say(id:string,next?:()=>void){
      const src=lineAudio(id,language);
      if(!src||!token.live())return;
      playing=stage.clip(new Audio(src));
      if(next)playing.onended=next;
      void playing.play().catch(()=>{});
    }
    say("pick-show");
    return ()=>{if(playing){playing.onended=null;playing.pause();}};
  },[page,language]);
  useEffect(()=>{
    if(page!=="cards"&&page!=="bow")return;
    const exit=()=>{stage.endStage("hidden");journal.clear();setResumeMic(false);setPage("closed");};
    const hidden=()=>{if(document.hidden)exit();};
    document.addEventListener("visibilitychange",hidden);window.addEventListener("pagehide",exit);
    const cancel=stage.later(()=>{stage.endStage("timer");journal.clear();setResumeMic(false);setPage("closed");},limit*60000);
    return ()=>{cancel();document.removeEventListener("visibilitychange",hidden);window.removeEventListener("pagehide",exit);};
  },[page,limit,journal]);
  function save(s:Box){setBox(s);profile(db=>savePropBox(db,s),undefined);}
  function readLimit(){const n=storage(db=>Number(db.getItem(LIMIT_KEY)),0);if([2,3,5].includes(n))setLimit(n);}
  function chooseLimit(n:number){setLimit(n);storage(db=>db.setItem(LIMIT_KEY,String(n)),undefined);}
  function open(){
    if(page!=="closed")return;
    if(!active){
      const index=notebooks??{active:null,notebooks:[]};
      const notebook={id:crypto.randomUUID(),mark:"leaf" as const,nickname:""};
      setNotebooks(storage(db=>addNotebook(db,index,notebook),{active:notebook.id,notebooks:[...index.notebooks,notebook]}));
    }
    readLimit();setBox(profile(db=>loadPropBox(db),{pins:[]}));unlockAudio();
    const preference=profile(db=>readLanguage(db),{language:"en" as SpokenLanguage,chosen:false});
    setLanguage(preference.language);setShowLanguage(false);setShowCatalogue(false);setManageNotebooks(false);
    const returning=storage(db=>db.getItem(OPENED_KEY)==="1",false);
    const still=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(returning||still){tinku("creak");setPage("cards");return;}
    storage(db=>db.setItem(OPENED_KEY,"1"),undefined);
    theatreOpening();setPage("opening");
    timers.current.push(window.setTimeout(theatreGag,GAG_AT),window.setTimeout(()=>setPage(p=>p==="opening"?"cards":p),OPEN_MS));
  }
  function chooseLanguage(next:SpokenLanguage){
    profile(db=>saveLanguage(db,next),undefined);setLanguage(next);setShowLanguage(false);

  }
  function start(s:ShowId,p:Pin|null=null,fromVoice=false){setShowCatalogue(false);setShowLanguage(false);setResumeMic(fromVoice);setFrontMiss(false);stage.endStage("show-cards");unlockAudio();tinku("bell");setScene(s);setAdaptation(nextAdaptation(profile(readEvidence,[]),s,new Date().toISOString()));setPin(p??(s==="stall"&&box.pins.includes("fifty")?"fifty":null));setPinned(false);setShowChoice(true);setRun(r=>r+1);setPage("scene");}
  /** Every way off the stage lands here through endStage, including navigation and unmount. */
  function end(v:Visit,how:StageEndReason,rows:IdeaEvidence[],receipt?:VisitReceipt){
    const evidence={id:crypto.randomUUID(),date:new Date().toISOString(),scene:v.scene,rows,receipt};
    profile(db=>saveEvidence(db,evidence),undefined);
    if(active)void syncEvidence(active,profile(readEvidence,[evidence])).catch(()=>{});
    const latest=profile(db=>loadPropBox(db),box);
    save({...latest,visit:v});
    if(how==="unmount"||how==="navigate"){journal.clear();return;}
    if(how!=="bow"){if(how!=="show-cards")journal.clear();setResumeMic(false);setPage("closed");return;}
    setResumeMic(handoff.current);handoff.current=false;setFrontMiss(false);setPage("bow");tinku("bell");
    const src=lineAudio("thanks",language);if(src)void stage.clip(new Audio(src)).play().catch(()=>{});
  }
  function stop(){stage.endStage("stop");journal.clear();setShowCatalogue(false);setResumeMic(false);setPage("closed");}
  function backToCards(fromVoice=false){stage.endStage("show-cards");setResumeMic(fromVoice);setFrontMiss(false);setPage("cards");}
  function keep(p:Pin){
    if(pinned||!((scene==="stall"&&p!=="spoon")||(scene==="water"&&p==="spoon")))return;
    save(addToPropBox(box,p));setPinned(true);
  }
  function nextShopkeeper(role:"You"|"Chikki"){save({...box,role});setShowChoice(false);}
  function directFront(c:TurnCue){
    if(c.action==="choose-repair"){
      const chosen=frontRepair?.choices[c.index];if(chosen)directFront(chosen);else missedFront();
      return;
    }
    setFrontMiss(false);setFrontRepair(null);
    if(c.action==="stop")stop();
    else if(c.action==="chat"||c.action==="redirect")sayFront(c.action==="chat"?"voice-chat":"voice-redirect");
    else if(c.action==="show")start(c.scene,null,true);
    else if(c.action==="back"){if(page==="cards")stop();else backToCards(true);}
    else if(c.action==="language")chooseLanguage(c.language);
    else if(page==="bow"&&c.action==="pin")keep(c.pin);
    else if(page==="bow"&&c.action==="role"&&showChoice)nextShopkeeper(c.role);
    else if(page==="bow"&&c.action==="again")start(scene,pin,true);
    else missedFront();
  }
  function sayFront(id:string){const src=lineAudio(id,language);if(src)void stage.clip(new Audio(src)).play().catch(()=>{});}
  function missedFront(){setFrontRepair(null);setFrontMiss(true);sayFront("voice-miss");}
  function repairFront(options:Repair){setFrontRepair(options);sayFront("voice-repair");}
  const nextRole=box.role??"Mithu";
  const notebookClass=notebooks?.notebooks.find(book=>book.id===active)?.class??3;
  const theatreOpen=page==="opening"||page==="cards";
  function perform(s:ShowId){
    enterHomeShow(stage,()=>{journal.clear();setResumeMic(false);setScene(s);setPage("home");});
  }
  if(page==="home"&&isChapterId(scene))return <ChapterHomeShow scene={scene} onExit={()=>setPage("cards")}/>;
  if(page==="home"&&!isChapterId(scene))return <HomeShow scene={scene} role={nextRole} keptNote={box.pins.includes("fifty")} onExit={()=>setPage("cards")}/>;
  return <main className={"theatre-desk page-"+page} onClickCapture={event=>{
    moveIds.invalidate();
    if(!(event.target instanceof Element&&event.target.closest("[data-voice-repair-choice]")))setFrontRepair(null);
  }}><div className="theatre-wrap">
    <header className="theatre-nav"><Link href="/" className="wordmark" onClick={()=>{if(page!=="closed")stop();}}>Mithu<span>’s</span></Link><GrownUps live={apiVoice} capabilities={capabilities} limit={page==="scene"?undefined:limit} onLimit={chooseLimit} onOpen={()=>{readLimit();window.dispatchEvent(new Event("mithu-pause-voice"));}} journal={journal} language={language} onLanguage={chooseLanguage}/></header>
    {(page==="closed"||theatreOpen)&&<div className={"theatre-box is-"+page}>
      <div className="op-tilt">
        {theatreOpen&&<div className="op-wall"><CardsStage notebookClass={notebookClass} pins={box.pins} onPick={s=>start(s)} onPlay={p=>start(p==="spoon"?"water":"stall",p)} curtainDown={page==="opening"}/></div>}
        {page==="opening"&&<><Braces/><OpeningGag/></>}
        {page!=="cards"&&<div className="op-cover" onClick={open}>
          <ClosedBook/>
          {page==="closed"&&<><p className="book-invitation" aria-hidden="true">Psst. Help me put on a show.</p>
            <button type="button" className="cover-open" aria-label="Open the book" onClick={e=>{e.stopPropagation();open();}}>
              <span>Open the book <i aria-hidden="true">↗</i></span>
            </button></>}
        </div>}
      </div>
    </div>}
    {page==="closed"&&<button type="button" className="notebook-settings" aria-expanded={manageNotebooks} onClick={()=>setManageNotebooks(!manageNotebooks)}>Notebooks</button>}
    {page==="closed"&&manageNotebooks&&notebooks&&<NotebookPicker index={notebooks} choose={id=>{const next={...notebooks,active:id};storage(db=>saveNotebooks(db,next),undefined);setNotebooks(next);journal.clear();}} setClass={nextClass=>{const next={...notebooks,notebooks:notebooks.notebooks.map(n=>n.id===active?{...n,class:nextClass}:n)};storage(db=>saveNotebooks(db,next),undefined);setNotebooks(next);}} create={notebook=>setNotebooks(storage(db=>addNotebook(db,notebooks,notebook),{active:notebook.id,notebooks:[...notebooks.notebooks,notebook]}))}/>}
    {page==="cards"&&showLanguage&&<LanguageChoices first language={language} choose={chooseLanguage}/>}
    {page==="cards"&&<>
      <div className="playbill-dock">
        <TheatreMic scene="cards" language={language} live={apiVoice} autoOpen={resumeMic} moveIds={moveIds} journal={journal} onCue={directFront} onMiss={missedFront} onRepair={repairFront}/>
        <div><p>Say “{notebookClass===5?"Magic Spoon":"Guava Shop"}” or tap the show.</p>
          <button className="link-button" type="button" onClick={()=>{window.dispatchEvent(new Event("mithu-pause-voice"));setShowCatalogue(true);}}>More shows</button>
        </div>
      </div>
      <VoiceRepair repair={frontRepair} attempts={0} onChoice={directFront}/>{frontMiss&&<p className="voice-stage-tag" role="status">Try saying a show’s name or tap its card.</p>}
      <div className="playbill-links">
        <button className="link-button" type="button" aria-expanded={showLanguage} onClick={()=>{window.dispatchEvent(new Event("mithu-pause-voice"));setShowLanguage(!showLanguage);}}>Language</button>
        <button className="link-button" type="button" onClick={()=>perform(box.visit?.scene??"stall")}>Home Show</button>
        <button className="link-button" type="button" onClick={stop}>Close the book</button>
      </div>
      {showCatalogue&&<ShowCatalogue notebookClass={notebookClass} onPick={id=>start(id)} onClose={()=>setShowCatalogue(false)}/>}
    </>}
    {page==="scene"&&isChapterId(scene)&&<ChapterShow key={run} scene={scene} language={language} limit={limit*60000} live={apiVoice} grading={grading} autoMic={resumeMic} moveIds={moveIds} journal={journal} adaptation={adaptation} onBack={()=>backToCards(true)} onBow={()=>{handoff.current=true;}} onClose={end}/>}
    {page==="scene"&&!isChapterId(scene)&&<Show key={run} scene={scene} language={language} variantSeed={variantSeed===undefined?undefined:variantSeed+run-1} role={nextRole} deal={pin==="fifty"?"fifty":"ordinary"} adaptation={adaptation} watchFirst={false} limitMs={limit*60000} live={apiVoice} grading={grading} moveIds={moveIds} journal={journal} autoMic={resumeMic} onBack={()=>backToCards(true)} onSpokenBow={()=>{handoff.current=true;}} onClose={end}/>}
    {page==="bow"&&<section className="bow-page" aria-label="Bow Time">
      <h1 className="show-title">Bow Time</h1>
      <BowStage title={showCards[scene].title}/>
      <div className="bow-panel">
        {isChapterId(scene)?<h2>Ready to perform this show at home?</h2>:<><h2>{pinned?"It’s in your Prop Box!":"Pick a prop for your Prop Box"}</h2>
        <div className="pick-row">{(scene==="stall"?["moustache","fifty"]:["spoon"]).map(k=>{const p=k as Pin;return <button key={p} type="button" className="pick-prop" disabled={pinned} onClick={()=>keep(p)}><PropArt pin={p}/><span>{propNames[p]}</span></button>;})}</div>
        <PropBox pins={box.pins} opening empty="Pick a prop to put in!"/>
        {showChoice?<div className="next-time"><h3>Next time, who runs the Guava Shop?</h3><div>{([["You","Me"],["Chikki","Chikki"]] as const).map(([role,label],i)=><button key={role} type="button" className={"paper-tag t"+i} onClick={()=>nextShopkeeper(role)}>{label}</button>)}</div></div>
          :<p className="next-time">Next shopkeeper: {box.role==="You"?"you!":box.role}</p>}</>}
        <TheatreMic scene="bow" language={language} live={apiVoice} autoOpen={resumeMic} moveIds={moveIds} journal={journal} onCue={directFront} onMiss={missedFront} onRepair={repairFront}/>
        <VoiceRepair repair={frontRepair} attempts={0} onChoice={directFront}/>
        {frontMiss&&<p className="voice-stage-tag" role="status">Try a prop name or tap a choice.</p>}
        <div className="book-foot"><button className="link-button" type="button" onClick={()=>perform(scene)}>Home Show</button><button className="link-button" onClick={()=>backToCards()}>Back to Show Cards</button><button className="bar-button stop" onClick={stop}><span aria-hidden="true" className="bar-icon">■</span><span>Stop / Bas</span></button></div>
      </div>
    </section>}
  </div></main>;
}
