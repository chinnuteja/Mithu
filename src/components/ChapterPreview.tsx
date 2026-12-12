"use client";
import {useState} from "react";
import {openPack} from "@/packs/check";
import type {ChapterPack} from "@/packs/schema";
import {ChapterSet} from "./theatre/ChapterProps";

export function ChapterPreview({pack}:{pack:ChapterPack}){
  const [run]=useState(()=>openPack(pack));
  const [state,setState]=useState(()=>run.state());
  const [step,setStep]=useState(0);
  const [message,setMessage]=useState("");
  const clip=pack.watch.steps[step];
  return <div className="chapter-preview">
    <ChapterSet pack={pack} state={state}/>
    <p aria-live="polite">{clip?pack.lines[clip.line]?.translations.en?.text:"End of rehearsal."}</p>
    <button type="button" disabled={!clip} onClick={()=>{
      for(const move of clip.moves){const result=run.apply(move);if(!result.ok){setMessage(result.reason);return;}}
      setMessage("");setState(run.state());setStep(s=>s+1);
    }}>Play this beat</button>
    {message&&<p role="alert">{message}</p>}
  </div>;
}
