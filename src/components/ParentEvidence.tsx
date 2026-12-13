"use client";

import Link from "next/link";
import {useEffect,useState} from "react";
import {deleteNotebook,notebookName,notebookStorage,readNotebooks,type Notebook} from "@/lib/profiles";
import {readEvidence,type LocalEvidenceVisit} from "@/lib/evidence";
import {loadPropBox} from "@/lib/propBox";
import {classPost,disconnectNotebook,pauseSharing,readMembership,saveMembership,sharingPaused,syncEvidence} from "@/lib/classes/client";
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
  const [includeHistory,setIncludeHistory]=useState(false);
  const [paused,setPaused]=useState(false);
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  const [audioStatus,setAudioStatus]=useState("");

  useEffect(()=>{
    function load(){
      const index=readNotebooks(localStorage);
      const selected=index.notebooks.find(book=>book.id===index.active);
      setNotebook(selected);
      if(!selected){setVisits([]);setMember(undefined);setPaused(false);return;}
      const db=notebookStorage(localStorage,selected.id);
      const history=readEvidence(db).sort((a,b)=>b.date.localeCompare(a.date));
      const legacy=loadPropBox(db).visit;
      setVisits(history);
      setJustWatched(history[0]?.scene===legacy?.scene&&legacy?.mode==="watched");
      setLanguage(readLanguage(db).language);
      setMember(readMembership(db));setPaused(sharingPaused(db));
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
      try{src=lineAudio(ids[index],language);}catch{/* Text stays available without audio. */}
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
    play(0);
  }
  async function join(){
    if(!notebook||busy)return;
    setBusy(true);setStatus("");
    const excluded=includeHistory?[]:visits.map(visit=>visit.id);
    try{
      const response=await classPost({action:"join",code:code.trim().toUpperCase(),notebook});
      const membership=membershipSchema.parse((response as {membership:unknown}).membership);
      saveMembership(notebookStorage(localStorage,notebook.id),membership,excluded);
      setMember(membership);setPaused(false);
      await syncEvidence(notebook.id,visits);
      setStatus(includeHistory?"Joined and synced.":"Joined. Future visits will be shared.");
    }catch(error){setStatus(error instanceof Error?error.message:"Couldn’t join the class.");}
    finally{setBusy(false);}
  }

  async function leave(){
    if(!notebook||!member||busy)return;
    if(!window.confirm("Leave this class and remove this notebook’s results from the class register?"))return;
    setBusy(true);setPaused(true);setStatus("Removing the class copy…");
    try{
      if(await disconnectNotebook(notebook.id,member)){
        setMember(undefined);setPaused(false);setStatus("Left the class. The school copy was removed. This device still has the notebook.");
      }
    }catch{
      setStatus("Sharing is paused on this device. Go online and retry to remove the school copy.");
    }finally{setBusy(false);}
  }

  function eraseLocal(){
    if(!notebook||busy)return;
    const ask=member?"Delete this notebook from this device? The school copy will remain. Use Leave class first if you want to remove it from the register.":"Delete this notebook and its visits from this device?";
    if(!window.confirm(ask))return;
    if(member)pauseSharing(notebookStorage(localStorage,notebook.id));
    stage.endStage("navigate");
    if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();
    deleteNotebook(localStorage,notebook.id);
    window.dispatchEvent(new Event("storage"));
    setStatus("");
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
      {member?<><p>{paused?"Sharing paused for ":"Connected to "}{member.code}.</p>{!paused&&<button className="link-button" type="button" disabled={busy} onClick={async()=>{
        try{await syncEvidence(notebook.id,visits);setStatus("Synced.");}catch{
          const suspended=sharingPaused(notebookStorage(localStorage,notebook.id));
          setPaused(suspended);setStatus(suspended?"This class connection has expired. Sharing is paused.":"Try syncing again when you’re online.");
        }
      }}>Sync visits</button>}<button className="link-button" type="button" disabled={busy} onClick={()=>void leave()}>{paused?"Retry leaving class":"Leave class"}</button></>:<form onSubmit={event=>{event.preventDefault();void join();}}>
        <p>Joining shares the notebook’s mark, optional nickname and future idea results with its teacher.</p>
        <label className="share-history"><input type="checkbox" checked={includeHistory} onChange={event=>setIncludeHistory(event.target.checked)}/> Include earlier visits</label>
        <label>Enter a class code <input value={code} onChange={event=>setCode(event.target.value.toUpperCase())} autoComplete="off" maxLength={6} required minLength={6}/></label>
        <button type="submit" className="bar-button" disabled={busy}>Join class</button>
      </form>}
      <p role="status">{status}</p>
    </section>}
    <details id="data-and-sharing" className="privacy-note">
      <summary>Data and sharing</summary>
      <p>The device keeps the notebook, dated idea results and the receipt. A class can receive dated idea results when you connect it. The receipt stays on this device.</p>
      <p>Live speech is sent to Sarvam for transcription. If optional model checks are enabled, their configured provider can receive transcripts. Mithu does not save raw audio or transcripts.</p>
      {notebook&&<button type="button" disabled={busy} className="delete-notebook" onClick={eraseLocal}>Delete this notebook from this device</button>}
    </details>
    <Link href="/parent?sample=1">View Sample class note</Link>
  </article></main>;
}
