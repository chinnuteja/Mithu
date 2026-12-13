"use client";

import {useState} from "react";
import {packSchema,type ChapterPack} from "@/packs/schema";
import {compatibleStudioRecipe,type chapters,type studioRecipes,type waveChapters} from "@/packs/studioPresets";
import {ChapterPreview} from "./ChapterPreview";
import "./theatre.css";
import "./notebooks.css";
import "./studio.css";

type Choice=typeof studioRecipes[number];
type StudioProps={chapters:typeof chapters;recipes:typeof studioRecipes;wave:typeof waveChapters};
const section=(name:string)=>name.replace(/([A-Z])/g," $1");
type Mechanics={
  validation?:{issues:string[];missingTranslations:string[]};
  simulation?:{runs:number;goals:number;deadEnds:number;violations:number;unreachableGoals:number};
};
type Review="curriculum"|"language"|"teacher"|"children";
const reviewDetails:Record<Review,[string,string]>={
  curriculum:["Curriculum alignment","An educator checks the idea, task and intended evidence."],
  language:["Language review","A fluent reviewer checks each intended language."],
  teacher:["Teacher approval","A teacher reviews the draft for classroom use."],
  children:["Child testing","Observed child sessions are needed before claiming this is tested."],
};

export function Studio({chapters,recipes,wave}:StudioProps){
  const [chapter,setChapter]=useState(chapters.find(c=>c.title===wave[0].title)?.key??chapters[0].key);
  const [recipe,setRecipe]=useState<Choice>("story");
  const [useAi,setUseAi]=useState(false);
  const [editing,setEditing]=useState<Record<string,string>>({});
  const [pack,setPack]=useState<ChapterPack>();
  const [source,setSource]=useState("");
  const [version,setVersion]=useState(0);
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState("");
  const [result,setResult]=useState<unknown>();
  const [mechanics,setMechanics]=useState<Mechanics>({});
  const [review,setReview]=useState<Partial<Record<Review,boolean>>>({});
  const fit=compatibleStudioRecipe(chapter)===recipe;
  function edited(){setMechanics({});setReview({});setResult(undefined);setFeedback("Edits need fresh checks.");}
  function edit(next:ChapterPack){
    setEditing(Object.fromEntries(Object.entries(next).map(([key,value])=>[key,JSON.stringify(value,null,2)])));
    setPack(next);setVersion(v=>v+1);setMechanics({});setReview({});
  }
  function written(){
    return packSchema.parse(Object.fromEntries(Object.entries(editing).filter(([,v])=>v.trim()).map(([key,value])=>[key,JSON.parse(value)])));
  }
  async function send(action:"draft"|"validate"|"simulate"|"export"){
    if(busy||action==="draft"&&!fit)return;
    setFeedback("");setResult(undefined);setBusy(true);
    try{
      const body=action==="draft"?{action,chapter,recipe,useAi}:{action,pack:written()};
      const response=await fetch("/api/studio",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const payload=await response.json();
      if(payload.error)throw new Error(payload.error);
      if(payload.pack){edit(packSchema.parse(payload.pack));setSource(payload.source);}
      else{
        setResult(payload);
        if(action==="validate")setMechanics(current=>({...current,validation:payload}));
        if(action==="simulate")setMechanics(current=>({...current,simulation:payload.simulation}));
        setFeedback(action==="validate"?(payload.issues.length?"Needs changes":"Validation passed"):action==="simulate"?"Simulation complete":"Draft exported");
      }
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
      edited();setEditing(current=>({...current,lines:JSON.stringify(value.lines,null,2)}));
    }catch(error){setFeedback(error instanceof Error?error.message:"Invalid lines");}
  }
  const checks=mechanics.validation,simulation=mechanics.simulation;
  const simulationPass=!!simulation&&simulation.runs===simulation.goals&&simulation.violations===0&&simulation.deadEnds===0&&simulation.unreachableGoals===0;
  return <main className="studio"><header className="studio-heading"><span>Mithu’s Paper Theatre</span><h1>Chapter Studio</h1><p>Internal authoring preview</p></header>
    <form className="studio-inputs" onSubmit={event=>{event.preventDefault();void send("draft");}}>
      <label>NCERT chapter<select disabled={busy} value={chapter} onChange={event=>{
        setChapter(event.target.value);
        const match=wave.find(w=>w.title===chapters.find(c=>c.key===event.target.value)?.title);
        if(match)setRecipe(match.recipe);
      }}>{chapters.map(c=><option value={c.key} key={c.key}>Class {c.class} · {c.book} · {c.title}</option>)}</select></label>
      <label>Recipe<select disabled={busy} value={recipe} onChange={event=>setRecipe(recipes.find(r=>r===event.target.value)??"story")}>
        {recipes.map(name=><option key={name}>{name}</option>)}</select></label>
      <label className="studio-check"><input type="checkbox" disabled={busy} checked={useAi} onChange={event=>setUseAi(event.target.checked)}/> Draft with AI</label>
      <button type="submit" disabled={busy||!fit}>{busy?"Working…":"Draft pack"}</button>
    </form>
    {!fit&&<p className="studio-fit">{compatibleStudioRecipe(chapter)?"Select the suggested recipe for this chapter.":"This chapter is mapped. It still needs an authored recipe."}</p>}
    <p role="status" className="studio-status">{feedback}</p>
    {pack&&<div className="studio-layout">
      <section className="studio-paper readiness" aria-label="Chapter readiness">
        <p className="studio-eyebrow">{source} · Draft</p><h2>{pack.title}</h2>
        <h3>Chapter readiness</h3>
        <div className="studio-actions">
          <button type="button" disabled={busy} onClick={()=>void send("validate")}>Validate</button>
          <button type="button" disabled={busy} onClick={()=>void send("simulate")}>Simulate</button>
        </div>
        <div className="readiness-group"><h4>Mechanical checks</h4>
          <div className="readiness-row"><div><strong>Structure and rule proofs</strong><small>{checks?checks.issues.length+" issues · "+checks.missingTranslations.length+" translation gaps":"Checks references and replays the authored moves."}</small></div>
            <span className={checks&&!checks.issues.length?"passed":""}>{checks?checks.issues.length?"Fix needed":"Passed":"Pending"}</span></div>
          <div className="readiness-row"><div><strong>Playthrough simulation</strong><small>{simulation?simulation.runs+" runs · "+simulation.deadEnds+" dead ends · "+simulation.violations+" rule violations":"Tests recovery and whether the goal remains reachable."}</small></div>
            <span className={simulationPass?"passed":""}>{simulation?simulationPass?"Passed":"Fix needed":"Pending"}</span></div>
        </div>
        <div className="readiness-group"><h4>Human checks</h4>
          {(Object.entries(reviewDetails) as [Review,[string,string]][]).map(([key,[label,detail]])=><div className="readiness-row" key={key}>
            <div><strong>{label}</strong><small>{detail}</small></div><span className={review[key]?"passed":""}>{review[key]?"Marked":"Needed"}</span>
          </div>)}
        </div>
        <details className="review-entry"><summary>Record a completed review</summary>
          <p>These marks apply to this session and are cleared on edit. Use them after someone has done the review.</p>
          {(Object.keys(reviewDetails) as Review[]).map(key=><label key={key}>
            <input type="checkbox" disabled={busy} checked={!!review[key]} onChange={event=>setReview({...review,[key]:event.target.checked})}/>
            {reviewDetails[key][0]}
          </label>)}
        </details>
        {result!==undefined&&<details><summary>Check details</summary><pre className="studio-result">{JSON.stringify(result,null,2)}</pre></details>}
      </section>
      <section className="studio-paper studio-preview" aria-label="Stage preview"><h2>Stage preview</h2>
        <button type="button" disabled={busy} onClick={preview}>Update preview</button><ChapterPreview pack={pack} key={version}/>
      </section>
      <section className="studio-paper studio-editor" aria-label="Pack fields"><h2>Pack fields</h2><p>{pack.status}</p>
        <div className="studio-actions">
          <button type="button" disabled={busy} onClick={()=>void send("export")}>Export draft</button>
          <button type="button" disabled={busy} onClick={download}>Download JSON</button>
        </div>
        {Object.entries(editing).map(([key,value])=><details key={key} open={key==="title"}>
          <summary>{section(key)}</summary><label className="studio-json">{section(key)} (JSON)<textarea disabled={busy} spellCheck={false} value={value} rows={Math.min(15,Math.max(2,value.split("\n").length))} onChange={event=>{edited();setEditing({...editing,[key]:event.target.value});}}/></label>
          {key==="lines"&&Object.keys(pack.lines).filter(id=>pack.lines[id].draft).map(id=><button type="button" disabled={busy} key={id} onClick={()=>approve(id)}>Approve {id}</button>)}
        </details>)}
      </section>
    </div>}
  </main>;
}
