"use client";

import Link from "next/link";
import {useEffect,useState} from "react";
import {notebookName,notebookStorage,readNotebooks,type Notebook} from "@/lib/profiles";
import {readEvidence,type LocalEvidenceVisit} from "@/lib/evidence";
import {loadPropBox} from "@/lib/propBox";
import {classPost,readMembership,saveMembership,syncEvidence} from "@/lib/classes/client";
import {membershipSchema,type Membership} from "@/lib/classes/contract";
import {ParentReceipt} from "./ParentReceipt";
import {parentNote} from "@/lib/parentEvidence";
import {readLanguage,saveLanguage,type SpokenLanguage} from "@/lib/voice/languages";
import {lineAudio,allShowCards as showCards} from "@/lib/theatre";
import {stage} from "@/lib/stageSession";
import {speakOnDevice} from "@/lib/localSpeech";
import "./theatre.css";
import "./notebooks.css";
import "./adultReports.css";

export function ParentEvidence(){
  const [notebook,setNotebook]=useState<Notebook>();
  const [visits,setVisits]=useState<LocalEvidenceVisit[]>([]);
  const [language,setLanguage]=useState<SpokenLanguage>("en");
  const [justWatched,setJustWatched]=useState(false);
  const [member,setMember]=useState<Membership>();
  const [code,setCode]=useState("");
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  const [audioStatus,setAudioStatus]=useState("");

  useEffect(()=>{
    function load(){
      const index=readNotebooks(localStorage);
      const selected=index.notebooks.find(book=>book.id===index.active);
      setNotebook(selected);
      if(!selected)return;
      const db=notebookStorage(localStorage,selected.id);
      const history=readEvidence(db).sort((a,b)=>b.date.localeCompare(a.date));
      const legacy=loadPropBox(db).visit;
      setVisits(history);
      setJustWatched(history[0]?.scene===legacy?.scene&&legacy?.mode==="watched");
      setLanguage(readLanguage(db).language);
      setMember(readMembership(db));
    }
    load();
    window.addEventListener("storage",load);
    return ()=>{window.removeEventListener("storage",load);stage.endStage("navigate");if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();};
  },[]);
  const latest=visits[0],note=latest?parentNote(latest,language,justWatched):undefined;

  function changeLanguage(next:SpokenLanguage){
    stage.endStage("navigate");
    if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();
    setLanguage(next);
    if(notebook)saveLanguage(notebookStorage(localStorage,notebook.id),next);
  }
  function playNote(){
    if(!note)return;
    stage.endStage("navigate");setAudioStatus("");
    if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();
    const lease=stage.claim();
    const ids=note.ids;
    function play(index:number){
      if(!lease.live()||index>=ids.length)return;
      let src:string|undefined;
      try{const id=ids[index];if(id)src=lineAudio(id,language);}catch{/* Text stays available without audio. */}
      const fallback=()=>{
        if(!lease.live())return;
        if(!speakOnDevice(note!.items.map(i=>i.title+". "+i.text).join(" ")+note!.dinner,language))
          setAudioStatus("This phone cannot play the note right now. The note is below.");
      };
      if(!src){fallback();return;}
      const audio=stage.clip(new Audio(src));
      audio.onended=()=>play(index+1);
      void audio.play().catch(fallback);
    }
    if(ids.includes(null)){
      if(!speakOnDevice(note.items.map(item=>item.title+". "+item.text).join(" ")+note.dinner,language))
        setAudioStatus("This phone cannot play the note right now. Read it below.");
    }else play(0);
  }
  async function join(){
    if(!notebook||busy)return;
    setBusy(true);setStatus("");
    try{
      const response=await classPost({action:"join",code:code.trim().toUpperCase(),notebook});
      const membership=membershipSchema.parse((response as {membership:unknown}).membership);
      saveMembership(notebookStorage(localStorage,notebook.id),membership);
      setMember(membership);
      await syncEvidence(notebook.id,visits);
      setStatus("Joined and synced.");
    }catch(error){setStatus(error instanceof Error?error.message:"Couldn’t join the class.");}
    finally{setBusy(false);}
  }

  return <main className="theatre-report"><article className="report-paper evidence-page adult-report parent-report">
    <Link className="report-back" href="/">← Mithu’s Paper Theatre</Link>
    <h1>Parent voice note</h1>
    {notebook&&<p className="kicker">{notebookName(notebook)}’s notebook</p>}
    {latest&&note?<><ParentReceipt visit={latest} language={language} playedTitle={showCards[latest.scene].title} watched={justWatched}/>
      <div className="note-controls"><div className="evidence-language" aria-label="Voice note language">
        {(["en","hi","kn"] as const).map((id,i)=><button key={id} type="button" aria-pressed={id===language} onClick={()=>changeLanguage(id)}>{["English","हिन्दी","ಕನ್ನಡ"][i]}</button>)}
      </div>
      <button className="bar-button play-note" onClick={playNote}>▶ Play voice note</button></div>
      {audioStatus&&<p role="status">{audioStatus}</p>}
      <section className="dinner-note"><h3>Dinner question</h3><p>{note.dinner}</p></section>
      <h3 className="report-minor">Visit history</h3>
      {visits.map(visit=><details key={visit.id}><summary>{new Date(visit.date).toLocaleDateString("en-IN")} · {showCards[visit.scene].title}</summary>
        {parentNote(visit,language,visit.id===latest.id&&justWatched).items.map(item=><p key={item.title}>{item.title} {item.text}</p>)}
      </details>)}
    </>:<p>After a show, its visits will appear here.</p>}
    {notebook&&<section className="notebook-picker" aria-label="Connect to a class">
      <h2>Class code</h2>
      {member?<><p>Connected to {member.code}.</p><button className="link-button" type="button" onClick={async()=>{
        try{await syncEvidence(notebook.id,visits);setStatus("Synced.");}catch{setStatus("Try syncing again when you’re online.");}
      }}>Sync visits</button></>:<form onSubmit={event=>{event.preventDefault();void join();}}>
        <p>Optional. Joining shares this notebook’s mark, nickname and recorded idea results with its teacher, including earlier visits.</p>
        <label>Enter a class code <input value={code} onChange={event=>setCode(event.target.value.toUpperCase())} autoComplete="off" maxLength={6} required minLength={6}/></label>
        <button type="submit" className="bar-button" disabled={busy}>Join class</button>
      </form>}
      <p role="status">{status}</p>
    </section>}
    <Link href="/parent?sample=1">View Sample class note</Link>
  </article></main>;
}
