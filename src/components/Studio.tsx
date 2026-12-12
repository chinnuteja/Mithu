"use client";

import {useState} from "react";
import {packSchema,type ChapterPack} from "@/packs/schema";
import type {chapters,studioRecipes,waveChapters} from "@/packs/studioPresets";
import {ChapterPreview} from "./ChapterPreview";
import "./theatre.css";
import "./notebooks.css";
import "./studio.css";

type Choice=typeof studioRecipes[number];
type StudioProps={chapters:typeof chapters;recipes:typeof studioRecipes;wave:typeof waveChapters};
const section=(name:string)=>name.replace(/([A-Z])/g," $1");

export function Studio({chapters,recipes,wave}:StudioProps){
  const [chapter,setChapter]=useState(chapters.find(c=>c.title===wave[0].title)?.key??chapters[0].key);
  const [recipe,setRecipe]=useState<Choice>("story");
  const [useAi,setUseAi]=useState(true);
  const [editing,setEditing]=useState<Record<string,string>>({});
  const [pack,setPack]=useState<ChapterPack>();
  const [source,setSource]=useState("");
  const [version,setVersion]=useState(0);
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState("");
  const [result,setResult]=useState<unknown>();
  function edit(next:ChapterPack){
    setEditing(Object.fromEntries(Object.entries(next).map(([key,value])=>[key,JSON.stringify(value,null,2)])));
    setPack(next);setVersion(v=>v+1);
  }
  function written(){
    return packSchema.parse(Object.fromEntries(Object.entries(editing).filter(([,v])=>v.trim()).map(([key,value])=>[key,JSON.parse(value)])));
  }
  async function send(action:"draft"|"validate"|"simulate"|"export"){
    setFeedback("");setResult(undefined);setBusy(true);
    try{
      const body=action==="draft"?{action,chapter,recipe,useAi}:{action,pack:written()};
      const response=await fetch("/api/studio",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const payload=await response.json();
      if(payload.error)throw new Error(payload.error);
      if(payload.pack){edit(packSchema.parse(payload.pack));setSource(payload.source);}
      else {setResult(payload);setFeedback(action==="validate"?(payload.issues.length?"Needs changes":"Validation passed"):action==="simulate"?"Simulation complete":"Pack exported");}
      if(payload.warning)setFeedback(payload.warning);
    }catch(error){setFeedback(error instanceof Error?error.message:"Studio request failed");}
    finally{setBusy(false);}
  }
  function preview(){
    try{setPack(written());setVersion(v=>v+1);setFeedback("Preview updated");}catch(error){setFeedback(error instanceof Error?error.message:"Invalid pack");}
  }
  function download(){
    try{
      const value=written();
      const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)+"\n"],{type:"application/json"}));
      const link=document.createElement("a");link.href=url;link.download=value.id+".json";link.click();URL.revokeObjectURL(url);
    }catch(error){setFeedback(error instanceof Error?error.message:"Invalid pack");}
  }
  function approve(id:string){
    try{
      const value=written();
      delete value.lines[id].draft;
      setEditing(current=>({...current,lines:JSON.stringify(value.lines,null,2)}));
    }catch(error){setFeedback(error instanceof Error?error.message:"Invalid lines");}
  }
  return <main className="studio"><header><span>Mithu’s Paper Theatre</span><h1>Chapter Studio</h1></header>
    <form className="studio-inputs" onSubmit={event=>{event.preventDefault();void send("draft");}}>
      <label>NCERT chapter<select value={chapter} onChange={event=>{
        setChapter(event.target.value);
        const match=wave.find(w=>w.title===chapters.find(c=>c.key===event.target.value)?.title);
        if(match)setRecipe(match.recipe);
      }}>{chapters.map(c=><option value={c.key} key={c.key}>Class {c.class} · {c.book} · {c.title}</option>)}</select></label>
      <label>Recipe<select value={recipe} onChange={event=>setRecipe(recipes.find(r=>r===event.target.value)??"story")}>
        {recipes.map(name=><option key={name}>{name}</option>)}</select></label>
      <label className="studio-check"><input type="checkbox" checked={useAi} onChange={event=>setUseAi(event.target.checked)}/> Draft with AI</label>
      <button type="submit" disabled={busy}>{busy?"Working…":"Draft pack"}</button>
    </form>
    <p role="status" className="studio-status">{feedback}</p>
    {pack&&<div className="studio-layout">
      <section className="studio-paper" aria-label="Pack fields"><h2>{pack.title}</h2><p>{source} · {pack.status}</p>
        <div className="studio-actions">
          <button type="button" onClick={preview}>Update preview</button>
          {(["validate","simulate","export"] as const).map(action=><button type="button" key={action} disabled={busy} onClick={()=>void send(action)}>{action[0].toUpperCase()+action.slice(1)}</button>)}
          <button type="button" onClick={download}>Download JSON</button>
        </div>
        {result!==undefined&&<pre className="studio-result">{JSON.stringify(result,null,2)}</pre>}
        {Object.entries(editing).map(([key,value])=><details key={key} open={key==="title"}>
          <summary>{section(key)}</summary><label className="studio-json">{section(key)} (JSON)<textarea spellCheck={false} value={value} rows={Math.min(15,Math.max(2,value.split("\n").length))} onChange={event=>setEditing({...editing,[key]:event.target.value})}/></label>
          {key==="lines"&&Object.keys(pack.lines).filter(id=>pack.lines[id].draft).map(id=><button type="button" key={id} onClick={()=>approve(id)}>Approve {id}</button>)}
        </details>)}
      </section>
      <section className="studio-paper" aria-label="Stage preview"><h2>Stage preview</h2><ChapterPreview pack={pack} key={version}/></section>
    </div>}
  </main>;
}
