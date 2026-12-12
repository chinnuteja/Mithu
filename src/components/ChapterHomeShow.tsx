"use client";

import {useState} from "react";
import {chapterPacks} from "@/packs/library";
import type {ChapterId} from "@/packs/ids";
import {openPack} from "@/packs/check";
import {controlsFor,moveLabel,type ChapterMove} from "@/packs/chapterMoves";
import {tinku} from "@/lib/sounds";
import {ChapterSet} from "./theatre/ChapterProps";
import "./homeShow.css";

export function ChapterHomeShow({scene,onExit}:{scene:ChapterId;onExit:()=>void}){
  const pack=chapterPacks[scene];
  const [run,setRun]=useState(()=>openPack(pack));
  const [view,setView]=useState(()=>run.state());
  const [caption,setCaption]=useState("");
  function move(action:ChapterMove){
    const result=run.apply(action);
    if(result.ok){setView(run.state());setCaption(moveLabel(pack,action));}
  }
  return <main className="home-show">
    <header><button type="button" onClick={onExit}>← Back</button><h1>Home Show</h1><strong className="home-mic">■ Mic off</strong></header>
    <div className="home-layout">
      <div className="home-set" inert aria-hidden="true"><ChapterSet pack={pack} state={view}/></div>
      <section className="home-cues" aria-label="Cue paddles">
        <h2>{pack.title}</h2>
        <div className="home-roles">
          {controlsFor(pack,view).map(control=><button key={control.id} disabled={run.goal()} type="button" onClick={()=>move(control.move)}>{control.label}</button>)}
        </div>
        <p className="home-line" aria-live="polite">{caption||"Tell the family what happens next."}</p>
        <div className="home-roles">
          <button type="button" onClick={()=>tinku("bell")}>Ring for the bow</button>
          <button type="button" onClick={()=>{const next=openPack(pack);setRun(next);setView(next.state());setCaption("");}}>Start again</button>
        </div>
      </section>
    </div>
  </main>;
}
