"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {loadShelf,type Visit} from "@/lib/backstage";
import {bills,line} from "@/lib/theatre";
import "./theatre.css";
export function TheatreReport({teacher=false}:{teacher?:boolean}){
  const [visit,setVisit]=useState<Visit>(),[lang,setLang]=useState<"hi"|"kn">("hi");
  useEffect(()=>{const read=()=>setVisit(loadShelf(localStorage).visit);read();window.addEventListener("storage",read);return()=>window.removeEventListener("storage",read)},[]);
  const name=visit?visit.scene+"-"+visit.mode+"-"+lang:"";
  return <main className="theatre-report"><article className="report-paper"><Link href="/">← Paper Theatre</Link><h1>{teacher?"Teacher register":"Parent voice note"}</h1><p className="kicker">Latest visit on this phone</p>{visit?<><h2>{bills[visit.scene].title}</h2><a href={bills[visit.scene].url}>{bills[visit.scene].book} ↗</a><p>{({independent:"Directed independently",watched:"Watched the scene",together:"Explored or played together",unclear:"Couldn’t judge"})[visit.mode]}</p>
  {teacher?<><table><thead><tr><th>School idea</th><th>Evidence this visit</th></tr></thead><tbody>{(visit.scene==="stall"?[["Move a coin",visit.coins],["Return exact change",visit.change]]:[["Compare cold and warm spoons",visit.comparison],["Explain condensation",false]]).map(([label,observed])=><tr key={String(label)}><td>{label}</td><td>{observed?(visit.mode==="independent"?"Directed":"Played together"):"Couldn’t judge"}</td></tr>)}</tbody></table><p>{visit.scene==="stall"?"Try another price with the same note. Let the child choose the coins.":"Set two dry spoons beside the bottle. Invite the child to change one thing."}</p></>:<><div><button aria-pressed={lang==="hi"} onClick={()=>setLang("hi")}>हिन्दी</button> <button aria-pressed={lang==="kn"} onClick={()=>setLang("kn")}>ಕನ್ನಡ</button></div><p>{line(name).say}</p><audio key={name} src={"/theatre/"+name+".mp3"} controls preload="metadata"/><p>{lang==="hi"?(visit.scene==="stall"?"खाने पर पूछें — दो रुपये और किस तरह लौटा सकते हो?":"खाने पर पूछें — कौन सा चम्मच गीला हुआ?"):(visit.scene==="stall"?"ಊಟದಾಗ ಕೇಳಿ — ಎರಡು ರೂಪಾಯಿಯನ್ನು ಇನ್ನೊಂದು ರೀತಿಯಲ್ಲಿ ಹೇಗೆ ಕೊಡಬಹುದು?":"ಊಟದಾಗ ಕೇಳಿ — ಯಾವ ಚಮಚ ಒದ್ದೆಯಾಯಿತು?")}</p></>}</>:<p>After a theatre visit, its playbill and observations will appear here.</p>}<p><Link href={(teacher?"/teacher":"/parent")+"?sample=1"}>Open the earlier water-cycle sample ↗</Link></p></article></main>
}

