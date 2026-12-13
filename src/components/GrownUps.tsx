"use client";
import Link from "next/link";
import {useEffect,useRef,useState,useSyncExternalStore} from "react";
import {showIds} from "@/packs/ids";
import {allShowCards as showCards} from "@/lib/theatre";
import {stage} from "@/lib/stageSession";
import {LanguageChoices} from "./LanguageChoices";
import {VoiceJournalView} from "./VoiceJournalView";
import type {theatreCapabilities} from "@/lib/live/config";
import type {VoiceJournal} from "@/lib/voice/journal";
import type {SpokenLanguage} from "@/lib/voice/languages";

/** Everything adult-facing sits behind one small corner button, away from the child's screen. */
export function GrownUps({live,capabilities,limit,onLimit,onOpen,language,onLanguage,journal}:{journal:VoiceJournal;language:SpokenLanguage;onLanguage:(language:SpokenLanguage)=>void;live:boolean;capabilities:ReturnType<typeof theatreCapabilities>;limit?:number;onLimit?:(n:number)=>void;onOpen?:()=>void}){
  const [open,setOpen]=useState(false);
  const status=useSyncExternalStore(journal.subscribe,journal.status,()=>undefined);
  const button=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(!open)return;const esc=(e:KeyboardEvent)=>{if(e.key==="Escape"){journal.clear();setOpen(false);button.current?.focus();}};window.addEventListener("keydown",esc);return()=>window.removeEventListener("keydown",esc);},[open,journal]);
  const leave=()=>stage.endStage("navigate");
  return <>
    <button ref={button} className="grownups-button" aria-haspopup="dialog" aria-expanded={open} onClick={()=>{onOpen?.();setOpen(true);}}>Grown-ups</button>
    {open&&<div className="sheet-backdrop" onClick={()=>{journal.clear();setOpen(false);}}><div className="grownups-panel" role="dialog" aria-modal="true" aria-labelledby="grownups-title" onClick={e=>e.stopPropagation()}>
      <div className="sheet-head"><h2 id="grownups-title">For grown-ups</h2><button autoFocus aria-label="Close" onClick={()=>{journal.clear();setOpen(false);button.current?.focus();}}>✕</button></div>
      <nav className="grownups-links">
        <Link href="/parent" onClick={leave}>Parent voice note</Link>
        <Link href="/parent#data-and-sharing" onClick={leave}>Data and sharing</Link>
        <Link href="/teacher" onClick={leave}>Teacher register</Link>
        <Link href="/inside" onClick={leave}>Inside Mithu: how it works</Link>
        {capabilities.transcription&&<Link href={live?"/?mode=offline":"/?mode=live"} onClick={leave}>{live?"Turn off live voice":"Try live voice"}</Link>}
      </nav>
      {limit!==undefined&&onLimit&&<label className="grownups-limit">Family time limit <select value={limit} onChange={e=>onLimit(Number(e.target.value))}>{[2,3,5].map(n=><option key={n} value={n}>{n} min</option>)}</select></label>}
      <LanguageChoices language={language} choose={onLanguage}/>
      <VoiceJournalView journal={journal}/>
      <h3>Chapter sources (NCERT)</h3>
      <ul>{showIds.map(s=><li key={s}><b>{showCards[s].title}</b> · {showCards[s].subject}<br/><a href={showCards[s].url} target="_blank" rel="noreferrer">Chapter {showCards[s].chapter.number} · {showCards[s].book} ↗</a></li>)}</ul>
      <p className="grownups-privacy">Mithu does not save raw audio or transcripts. {live&&!capabilities.mock?"Live audio is sent to Sarvam for transcription. ":""}
      {live&&!capabilities.mock&&(capabilities.modelRouting||capabilities.grading)?"The configured model provider may receive transcripts for the enabled features.":""}</p>
      <p>Voice mode {live?(capabilities.mock?"simulated fixture":"Sarvam configured"):"device or touch"}. Explanation checks {live&&capabilities.grading?"enabled":"off"}. Model routing {live&&capabilities.modelRouting?"enabled":"off"}.</p>
      <p role="status">Latest observed voice outcome {status?status.outcome.replaceAll("-"," "):"none yet"}.</p>
    </div></div>}
  </>;
}
