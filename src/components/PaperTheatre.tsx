"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {DoodleDefs} from "./Doodles";
import {MarqueeArt,Mouse,Tin} from "./PaperStage";
import {MithuFace} from "./MithuDoodle";
import {TheatreMic} from "./TheatreMic";
import {Show} from "./Show";
import {bills} from "@/lib/theatre";
import {loadShelf,saveShelf,pinToShelf,type Pin,type Shelf,type Visit,type Scene} from "@/lib/backstage";
import {dabba,unlockAudio} from "@/lib/sounds";
import "./theatre.css";
export const pinNames={spoon:"Cold spoon",moustache:"Paper moustache",fifty:"₹50 customer"};
function Prop({pin}:{pin:Pin}){
  return <svg viewBox="0 0 90 48" aria-hidden="true" fill="none" stroke="#463c36" strokeWidth="2.5">{pin==="spoon"?<g transform="rotate(-23 40 23)"><ellipse cx="24" cy="23" rx="17" ry="12" fill="#b4ccd1"/><path d="M40 21 l39 -2 q7 3 0 7 l-39 -1Z" fill="#bccbcc"/></g>:pin==="fifty"?<g transform="rotate(-5 45 22)"><path d="M5 9 L82 7 84 38 6 40Z" fill="#99c2ac"/><text x="25" y="31" stroke="none" fill="#3e5147" fontSize="22">₹50</text></g>:<g><path d="M4 21 q18 10 25 -4 q9 -10 16 0 q8 -10 16 1 q10 12 23 -1 q-4 28 -38 14 q-29 17 -42 -10Z" fill="#483837"/><path d="M39 8 l12 2 -2 14 -12 -1Z" fill="#e2be86"/></g>}</svg>;
}
export function PaperTheatre({live,available}:{live:boolean;available:boolean}){
  const [page,setPage]=useState<"closed"|"bills"|"scene"|"curtain">("closed");
  const [scene,setScene]=useState<Scene>("stall"),[pin,setPin]=useState<Pin|null>(null);
  const [shelf,setShelf]=useState<Shelf>({pins:[]}),[pinned,setPinned]=useState(false);
  const [limit,setLimit]=useState(5),[showChoice,setShowChoice]=useState(true);
  const thanks=useRef<HTMLAudioElement|null>(null);
  useEffect(()=>()=>thanks.current?.pause(),[]);
  function save(s:Shelf){setShelf(s);saveShelf(localStorage,s);}
  function open(){setShelf(loadShelf(localStorage));const n=Number(localStorage.getItem("mithu.theatre.limit"));if([2,3,5].includes(n))setLimit(n);unlockAudio();dabba("creak");setPage("bills");}
  function start(s:Scene,p:Pin|null=null){thanks.current?.pause();unlockAudio();dabba("bell");setScene(s);setPin(p);setPinned(false);setShowChoice(true);setPage("scene");}
  function end(v:Visit,abrupt:boolean){save({...shelf,visit:v});if(abrupt){window.dispatchEvent(new Event("theatre-mic-off"));thanks.current?.pause();setPage("closed");return;}setPage("curtain");dabba("bell");thanks.current=new Audio("/theatre/thanks.mp3");void thanks.current.play().catch(()=>{});}
  function stop(){window.dispatchEvent(new Event("theatre-mic-off"));thanks.current?.pause();setPage("closed");}
  const seasonRole=shelf.role??"Mithu";
  const shelfCards=<section className="shelf"><div className="shelf-heading"><h2>Backstage shelf</h2><span>your playbills</span></div><div className="shelf-cards">{shelf.pins.length?shelf.pins.map(p=><button key={p} className="prop-card" onClick={()=>start(p==="spoon"?"water":"stall",p)}><Prop pin={p}/>{pinNames[p]} ↗</button>):<p>Pin a prop after either show.</p>}</div></section>;
  return <main className="theatre-desk"><DoodleDefs boil={false}/><div className="theatre-wrap"><header className="theatre-nav"><Link href="/" className="wordmark">Mithu<span>’s</span></Link><nav><Link href="/parent">Parent note</Link><Link href="/teacher">Teacher register</Link>{available&&<Link href={live?"/":"/?mode=live"}>{live?"Keyless demo":"Live voice"} ↗</Link>}</nav></header><TheatreMic scene={page==="closed"?"home":page==="scene"?scene:page} live={live} onMiss={()=>window.dispatchEvent(new Event("theatre-unheard"))} onCue={c=>{if(page==="scene"){window.dispatchEvent(new CustomEvent("theatre-direction",{detail:c}));}else if(c.action==="stop")stop();else if(c.action==="open"&&page==="closed")open();}}/>
    {page==="closed"?<div className="closed-desk"><button className="closed-book" onClick={open} aria-label="Open the notebook"><span className="binding"/><span className="book-ticket">स्कूल की कॉपी</span><span className="book-title">Paper<br/>Theatre</span><span className="book-bird"><MithuFace/></span><span className="book-open">Khol do · Open ↗</span></button></div>:
    page==="scene"?<Show scene={scene} role={seasonRole} deal={pin==="fifty"?"fifty":"ordinary"} watchFirst={!live&&!pin&&(scene==="water"||!shelf.role)} limitMs={limit*60000} onClose={end}/>:
    <article className={"open-book "+(page==="curtain"?"closing":"")}><div className="book-thread"/><div className="marquee"><div><span className="kicker">Panna Palto!</span><h1>{page==="curtain"?"Curtain call":"Paper Theatre"}</h1><p>{page==="curtain"?bills[scene].title:"Mithu, Tilli & Dabba"}</p></div><MarqueeArt/></div>
    {page==="bills"?<><div className="playbills">{(["water","stall"] as const).map(s=><div className={"bill "+s} key={s}><span className="kicker">Planned for this week</span><button className="bill-open" onClick={()=>start(s)}><span className="bill-prop"><Prop pin={s==="water"?"spoon":"moustache"}/></span><span>{bills[s].title}</span><small>{bills[s].subject}</small></button><a href={bills[s].url} target="_blank" rel="noreferrer">{bills[s].book} ↗</a></div>)}</div>{shelfCards}<div className="book-foot"><button onClick={stop}>Close notebook</button><label>Family time limit <select value={limit} onChange={e=>{const n=Number(e.target.value);setLimit(n);localStorage.setItem("mithu.theatre.limit",String(n));}}>{[2,3,5].map(n=><option key={n} value={n}>{n} min</option>)}</select></label></div></>:
    <><div className="curtain-main"><h2>{pinned?"Pinned backstage":"Pin something from the show"}</h2><div className="pin-picker">{(scene==="stall"?["moustache","fifty"]:["spoon"]).map(k=>{const p=k as Pin;return <button disabled={pinned} className="prop-card" key={p} onClick={()=>{save(pinToShelf(shelf,p));setPinned(true);}}><Prop pin={p}/>{pinNames[p]}</button>;})}</div>
    {showChoice&&<div className="teaser"><svg aria-hidden="true" viewBox="0 0 108 80"><Mouse x={14} y={0}/><Tin x={75} y={31}/></svg><div><h3>Next time, who runs the shop?</h3>{(["You","Tilli"] as const).map(role=><button key={role} onClick={()=>{save({...shelf,role});setShowChoice(false);}}>{role}</button>)}</div></div>}{!showChoice&&<p>Next shopkeeper · {shelf.role}</p>}</div>{shelfCards}<div className="book-foot"><button onClick={()=>{thanks.current?.pause();setPage("bills");}}>Back to playbills</button><button onClick={stop}>■ Stop / Bas</button></div></>}
    </article>}</div></main>;
}

