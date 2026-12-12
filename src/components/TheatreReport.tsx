"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {loadPropBox,type Visit} from "@/lib/propBox";
import {notebookStorage,readNotebooks} from "@/lib/profiles";
import {packs,showCards,spokenLine} from "@/lib/theatre";
import {readLanguage,type SpokenLanguage} from "@/lib/voice/languages";
import "./theatre.css";
export function TheatreReport({teacher=false}:{teacher?:boolean}){
  const [visit,setVisit]=useState<Visit>(),[lang,setLang]=useState<SpokenLanguage>("en");
  useEffect(()=>{const read=()=>{try{const id=readNotebooks(localStorage).active;if(!id){setVisit(undefined);return;}const db=notebookStorage(localStorage,id);setLang(readLanguage(db).language);setVisit(loadPropBox(db).visit);}catch{/* Storage may be unavailable. */}};read();window.addEventListener("storage",read);return()=>window.removeEventListener("storage",read)},[]);
  const pack=visit?packs[visit.scene]:undefined;
  const recording=pack&&visit?spokenLine(pack.parent.recordings[visit.mode][lang==="kn"?"kn":"hi"],lang):undefined;
  const rows=pack?.teacher.rows??[];
  return <main className="theatre-report"><article className="report-paper"><Link href="/">← Mithu’s Paper Theatre</Link><h1>{teacher?"Teacher register":"Parent voice note"}</h1><p className="kicker">Latest show on this phone</p>{visit?<><h2>{showCards[visit.scene].title}</h2><p className="report-source">{showCards[visit.scene].subject} · <a href={showCards[visit.scene].url}>{showCards[visit.scene].book} ↗</a></p><p>{({independent:"Directed independently",watched:"Watched the show",together:"Explored or played together",unclear:"Couldn’t judge"})[visit.mode]}</p>
  {teacher?<><table><thead><tr><th>School idea</th><th>Evidence this visit</th></tr></thead><tbody>{rows.map(r=><tr key={r.idea}><td>{r.idea}</td><td>{"unchecked" in r?<><span className="not-checked">Not checked yet</span><small className="row-note">{r.unchecked}</small></>:visit[r.evidence]?(visit.mode==="independent"?"Directed":"Played together"):"Couldn’t judge"}</td></tr>)}</tbody></table><p>{pack?.teacher.tip}</p></>:<><div><button type="button" aria-pressed={lang==="en"} onClick={()=>setLang("en")}>English</button> <button aria-pressed={lang==="hi"} onClick={()=>setLang("hi")}>हिन्दी</button> <button aria-pressed={lang==="kn"} onClick={()=>setLang("kn")}>ಕನ್ನಡ</button></div><p>{recording?.say}</p><audio key={recording?.id+"-"+lang} src={recording?.audio} controls preload="metadata"/><p>{lang==="en"?pack?.explainQuestions[0]:pack?.parent.prompt[lang]}</p></>}</>:<p>After a show, its Show Card and notes will appear here.</p>}</article></main>
}
