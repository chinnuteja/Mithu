"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {loadPropBox,type Visit} from "@/lib/propBox";
import {showCards,line} from "@/lib/theatre";
import "./theatre.css";
type Row={idea:string;seen:boolean}|{idea:string;unchecked:string};
export function TheatreReport({teacher=false}:{teacher?:boolean}){
  const [visit,setVisit]=useState<Visit>(),[lang,setLang]=useState<"hi"|"kn">("hi");
  useEffect(()=>{const read=()=>{try{setVisit(loadPropBox(localStorage).visit);}catch{/* Storage may be unavailable. */}};read();window.addEventListener("storage",read);return()=>window.removeEventListener("storage",read)},[]);
  const name=visit?visit.scene+"-"+visit.mode+"-"+lang:"";
  const rows:Row[]=visit?.scene==="stall"?[{idea:"Move a coin",seen:visit.coins},{idea:"Return exact change",seen:visit.change}]
    :[{idea:"Compare cold and warm spoons",seen:Boolean(visit?.comparison)},{idea:"Explain condensation",unchecked:"This version does not assess spoken explanations."}];
  return <main className="theatre-report"><article className="report-paper"><Link href="/">← Mithu’s Paper Theatre</Link><h1>{teacher?"Teacher register":"Parent voice note"}</h1><p className="kicker">Latest show on this phone</p>{visit?<><h2>{showCards[visit.scene].title}</h2><p className="report-source">{showCards[visit.scene].subject} · <a href={showCards[visit.scene].url}>{showCards[visit.scene].book} ↗</a></p><p>{({independent:"Directed independently",watched:"Watched the show",together:"Explored or played together",unclear:"Couldn’t judge"})[visit.mode]}</p>
  {teacher?<><table><thead><tr><th>School idea</th><th>Evidence this visit</th></tr></thead><tbody>{rows.map(r=><tr key={r.idea}><td>{r.idea}</td><td>{"unchecked" in r?<><span className="not-checked">Not checked yet</span><small className="row-note">{r.unchecked}</small></>:r.seen?(visit.mode==="independent"?"Directed":"Played together"):"Couldn’t judge"}</td></tr>)}</tbody></table><p>{visit.scene==="stall"?"Try another price with the same note. Let the child choose the coins.":"Set two dry spoons beside the bottle. Invite the child to change one thing."}</p></>:<><div><button aria-pressed={lang==="hi"} onClick={()=>setLang("hi")}>हिन्दी</button> <button aria-pressed={lang==="kn"} onClick={()=>setLang("kn")}>ಕನ್ನಡ</button></div><p>{line(name).say}</p><audio key={name} src={"/theatre/"+name+".mp3"} controls preload="metadata"/><p>{lang==="hi"?(visit.scene==="stall"?"खाने पर पूछें — दो रुपये और किस तरह लौटा सकते हो?":"खाने पर पूछें — कौन सा चम्मच गीला हुआ?"):(visit.scene==="stall"?"ಊಟದಾಗ ಕೇಳಿ — ಎರಡು ರೂಪಾಯಿಯನ್ನು ಇನ್ನೊಂದು ರೀತಿಯಲ್ಲಿ ಹೇಗೆ ಕೊಡಬಹುದು?":"ಊಟದಾಗ ಕೇಳಿ — ಯಾವ ಚಮಚ ಒದ್ದೆಯಾಯಿತು?")}</p></>}</>:<p>After a show, its Show Card and notes will appear here.</p>}</article></main>
}
