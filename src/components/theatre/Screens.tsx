"use client";
import {memo,useEffect,useState} from "react";
import type {Pin as PropPin} from "@/lib/propBox";
import {Chikki,Mithu,MithuTail,Place,Tinku} from "./Cast";
import {Cut,Note,Pin,Reg,Shade,Tape,ink} from "./paper";
import {StageSvg,W,lipTop} from "./Stage";
import {allShowCards as showCards} from "@/lib/theatre";
import {allPacks} from "@/packs/library";
import {isChapterId,showIds,type ShowId} from "@/packs/ids";
import {ChapterDrawing} from "./ChapterProps";

export const propNames:Record<PropPin,string>={spoon:"Cold spoon",moustache:"Paper moustache",fifty:"₹50 note"};

/** Props drawn as real paper objects (no silhouettes). Box 90×56. */
export const PropArt=memo(function PropArt({pin}:{pin:PropPin}){
  return <svg viewBox="0 0 90 56" aria-hidden="true" className="prop-art">{pin==="spoon"?<g transform="rotate(-24 45 28)">
      <Shade d="M14 28 Q14 16 28 16 Q42 16 42 28 Q42 40 28 40 Q14 40 14 28Z M40 25 L82 23 Q86 27 82 31 L40 31Z"/>
      <path d="M40 25 L82 23 Q86 27 82 31 L40 31Z" fill="#B9D3DD" stroke={ink.pencil} strokeWidth={1.4}/>
      <path d="M14 28 Q14 16 28 16 Q42 16 42 28 Q42 40 28 40 Q14 40 14 28Z" fill="#A5C4D1" stroke={ink.pencil} strokeWidth={1.5}/>
      <path d="M22 24 q-2 4 0 8 M30 22 q3 3 1 6" stroke="#2F6886" strokeWidth={1.6} fill="none" strokeLinecap="round"/></g>
    :pin==="fifty"?<g transform="translate(12 10) rotate(-6 32 17)"><Note value={50}/></g>
    :<g transform="translate(4 12)"><Shade d="M2 14 q18 12 26 -2 q8 -11 15 0 q8 -11 16 0 q10 14 24 -2 q-3 26 -38 14 q-28 16 -43 -10Z"/><path d="M2 14 q18 12 26 -2 q8 -11 15 0 q8 -11 16 0 q10 14 24 -2 q-3 26 -38 14 q-28 16 -43 -10Z" fill="#3A2E2B" stroke={ink.pencil} strokeWidth={1.2}/><path d="M37 2 l11 2 -2 12 -11 -1Z" fill="#E2BE86" stroke={ink.pencil} strokeWidth={.8}/></g>}</svg>;
});

/** A small wooden box. Owned props lie in it as real objects; an empty box stays shut. */
export function PropBox({pins,onPlay,opening=false,empty="Finish a show to get a prop."}:{pins:PropPin[];onPlay?:(p:PropPin)=>void;opening?:boolean;empty?:string}){
  const open=pins.length>0;
  // Only a box that is already full when Bow Time starts plays the slow lid entrance.
  const [enter]=useState(opening&&open);
  return <div className={"prop-box"+(open?" open":" shut")+(enter?" enter":"")}>
    <svg className="box-back" viewBox="0 0 220 120" aria-hidden="true">
      <g className="box-lid" style={{transformOrigin:"110px 46px"}}><Cut d="M14 46 L206 46 L200 8 L20 10Z" fill="#9A6A3F"/><path d="M30 20 L190 18 M26 34 L196 33" stroke={ink.woodDark} strokeWidth={1} opacity={.6}/><Pin x={110} y={14} r={3.6}/></g>
      <path d="M14 46 L206 46 L204 110 L16 110Z" fill="#5E3B20"/>
    </svg>
    <div className="box-items">{open?pins.map(p=>onPlay
      ?<button key={p} type="button" className="box-prop" onClick={()=>onPlay(p)} aria-label={`Play again with the ${propNames[p]}`}><PropArt pin={p}/></button>
      :<span key={p} className="box-prop"><PropArt pin={p}/></span>)
      :<p className="box-note">{empty}</p>}</div>
    <svg className="box-front" viewBox="0 0 220 60" aria-hidden="true">
      <Cut d="M8 4 L212 2 L214 56 L6 58Z" fill="#B98450"/>
      <path d="M10 20 L212 18 M10 38 L212 37" stroke={ink.woodDark} strokeWidth={1} opacity={.55}/>
      <Cut d="M70 14 L150 12 L151 40 L71 42Z" fill={ink.cream} o={.15}/><text x={110} y={33} textAnchor="middle" className="box-label">Prop Box</text>
      <Reg x={196} y={48}/>
    </svg>
  </div>;
}

/** Small illustrations for the Show Cards. */
function GuavaArt(){return <svg viewBox="0 0 90 70" aria-hidden="true"><ellipse cx={47} cy={44} rx={24} ry={21} fill={ink.pencil} opacity={.2}/><path d="M22 40 Q20 16 44 16 Q68 16 68 40 Q68 62 44 62 Q22 62 22 40Z" fill="#B3BE5A" stroke={ink.pencil} strokeWidth={1.6}/><path d="M31 32 q5 -8 13 -6" stroke="#E8EBA8" strokeWidth={2.4} fill="none"/><path d="M44 16 q10 -14 24 -9 q-9 13 -24 9Z" fill="#4E8A4A" stroke={ink.pencil} strokeWidth={1.2}/><g transform="translate(58 44) rotate(8)"><path d="M0 0 L26 -2 L28 14 L2 16Z" fill="#FFDA7B" stroke={ink.pencil} strokeWidth={1.2}/><text x={14} y={11} textAnchor="middle" className="mini-ticket">₹13</text></g></svg>;}
function SpoonArt(){return <svg viewBox="0 0 90 70" aria-hidden="true"><g transform="rotate(-30 45 35)"><path d="M10 37 Q10 22 28 22 Q46 22 46 37 Q46 52 28 52 Q10 52 10 37Z" fill="#A5C4D1" stroke={ink.pencil} strokeWidth={1.6}/><path d="M44 33 L86 31 Q90 35 86 39 L44 41Z" fill="#B9D3DD" stroke={ink.pencil} strokeWidth={1.4}/>{[[20,32],[30,38],[24,45]].map(([x,y])=><path key={y} d={`M${x} ${y-5} q-4 6 0 8 q4 -2 0 -8Z`} fill="#6EAFC4" stroke="#2F6886" strokeWidth={1}/>)}</g></svg>;}

export type Scene="water"|"stall";
const cardArt={water:<SpoonArt/>,stall:<GuavaArt/>};
const STAGE_H=520;
/** The open theatre features one playbill, with keepsakes below the cast. */
export function CardsStage({pins,onPick,onPlay,notebookClass=3,curtainDown=false,className=""}:{pins:PropPin[];onPick:(s:ShowId)=>void;onPlay:(p:PropPin)=>void;notebookClass?:3|5;curtainDown?:boolean;className?:string}){
  const feature=notebookClass===5?"water":"stall", other=feature==="stall"?"water":"stall";
  return <div className={"tt-stage cards-stage "+className}>
    <StageSvg h={STAGE_H} label="Mithu’s Paper Theatre. Pick a show." curtain={curtainDown} curtainClass="opening-curtain">
      <Place className="actor gag-hide" x={16} y={299} w={88} h={153} vw={120} vh={210}><Mithu look="right"/></Place>
      <Place className="actor gag-hide" x={264} y={356} w={76} h={76} vw={110} vh={110} flip><Chikki flip look="left"/></Place>
      <g className="gag-hide" aria-hidden="true">
        <Cut d="M112 365Q143 363 171 364L171 375L111 376Z" fill={ink.woodLight}/>
        <Pin x={119} y={369} r={2.4}/><Pin x={163} y={369} r={2.4}/>
        <Place x={120} y={314} w={44} h={54} vw={72} vh={88}><Tinku look="right"/></Place>
      </g>
    </StageSvg>
    <div className="feature-playbill">
      <p>Today’s show</p>
      <button type="button" className="feature-ticket show-card" tabIndex={curtainDown?-1:undefined} disabled={curtainDown} onClick={()=>onPick(feature)}>
        <span className="card-pin" aria-hidden="true"/>
        <span className="feature-art">{cardArt[feature]}</span>
        <span className="feature-name">{showCards[feature].title}</span>
        <span className="feature-story">{feature==="stall"?"Chikki is buying guavas. Help Mithu give change.":"A wet corner! Mithu blames the bottle."}</span>
        <span className="feature-go">{feature==="stall"?"Play shop":"Test two spoons"} <span aria-hidden="true">▶</span></span>
      </button>
      <button type="button" className="other-ticket show-card" tabIndex={curtainDown?-1:undefined} disabled={curtainDown} onClick={()=>onPick(other)}>
        <span className="other-art" aria-hidden="true">{cardArt[other]}</span>
        <span><b>{showCards[other].title}</b><small>{other==="stall"?"Play shop":"Test two spoons"}</small></span>
        <span className="other-go" aria-hidden="true">▶</span>
      </button>
    </div>
    {pins.length>0&&<div className="floor-box"><PropBox pins={pins} onPlay={onPlay}/></div>}
  </div>;
}

export function ShowCatalogue({notebookClass,onPick,onClose}:{notebookClass:3|5;onPick:(show:ShowId)=>void;onClose:()=>void}){
  useEffect(()=>{
    const escape=(event:KeyboardEvent)=>{if(event.key==="Escape")onClose();};
    window.addEventListener("keydown",escape);
    return ()=>window.removeEventListener("keydown",escape);
  },[onClose]);
  return <div className="sheet-backdrop" onClick={onClose}>
    <div className="mode-sheet catalogue-sheet" role="dialog" aria-modal="true" aria-label="More shows" onClick={event=>event.stopPropagation()}>
      <div className="sheet-head"><h2>More shows</h2><button type="button" autoFocus aria-label="Close" onClick={onClose}>×</button></div>
      <div className="six-show-cards">
      {[true,false].map(current=><section key={String(current)} aria-label={current?"Class "+notebookClass+" shows":"Other shows"}>
        <h2>{current?"Class "+notebookClass+" shows":"Other shows"}</h2>
        <div className="show-card-row">{showIds.filter(id=>(allPacks[id].class===notebookClass)===current).map(s=>
          <button key={s} type="button" className={"show-card "+s} onClick={()=>onPick(s)}>
            <span className="card-pin" aria-hidden="true"/>
            {isChapterId(s)?<svg aria-hidden="true" viewBox="0 0 100 100"><ChapterDrawing recipe={allPacks[s].recipe.id}/></svg>:cardArt[s]}
            <span className="show-card-title">{showCards[s].title}</span><span className="show-card-class">{showCards[s].subject}{isChapterId(s)?" · Draft preview":""}</span>
          </button>)}</div>
      </section>)}
      </div>
    </div>
  </div>;
}

/** The closed notebook, seen from above. The lifted corner is the tap target. */
export const ClosedBook=memo(function ClosedBook(){
  return <svg className="book-svg" viewBox="0 0 360 520" preserveAspectRatio="none" aria-hidden="true">
    <path d="M24 30 L350 22 L354 506 L22 512Z" fill={ink.pencil} opacity={.3} transform="translate(6 8)"/>
    <path d="M22 26 L346 20 L350 502 L20 508Z" fill="#EFE2C2" stroke={ink.pencil} strokeWidth={1.4}/>
    <path d="M18 22 L342 16 L346 498 Q300 499 270 500 L16 504Z" fill={ink.green} stroke={ink.pencil} strokeWidth={1.8}/>
    {Array.from({length:22},(_,i)=><path key={i} d={`M58 ${40+i*21} L336 ${36+i*21}`} stroke="#1F473E" strokeWidth={1} opacity={.35}/>)}
    <path d="M16 22 L54 21 L52 503 L16 504Z" fill="#1F473E" stroke={ink.pencil} strokeWidth={1.4}/>
    {Array.from({length:12},(_,i)=><path key={i} d={`M30 ${50+i*38} l14 6 M44 ${56+i*38} l-14 6`} stroke="#C0392B" strokeWidth={2} strokeLinecap="round"/>)}
    <g transform="translate(47 302) rotate(16) scale(.85)">
      <g className="caught-tail"><MithuTail/></g>
    </g>
    <Shade d="M88 140 L314 132 L318 262 L92 270Z" o={.3}/>
    <path d="M88 140 L314 132 L318 262 L92 270Z" fill={ink.cream} stroke={ink.pencil} strokeWidth={1.5}/>
    <path d="M100 158 L304 152 M102 244 L306 238" stroke={ink.vermilion} strokeWidth={1.2} opacity={.7}/>
    <text x={203} y={196} textAnchor="middle" className="book-label">Mithu’s</text>
    <text x={204} y={232} textAnchor="middle" className="book-label big">Paper Theatre</text>
    <Tape x={180} y={124} w={46} h={14} r={-3}/>
    <path d="M346 404 L346 498 L252 500 Q300 470 346 404Z" fill="#F7EBCB" stroke={ink.pencil} strokeWidth={1.2}/>
    <path d="M346 404 L254 500 L240 474 Q290 420 346 404Z" fill="#33695C" stroke={ink.pencil} strokeWidth={1.6}/>
    <path d="M346 404 L254 500" stroke={ink.pencil} strokeWidth={1} opacity={.6}/>
    <Reg x={326} y={44}/>
  </svg>;
});

/** The opening gag: Mithu stuck in the curtain, Chikki frees his tail with her ruler. Plays once, no words. */
export const OpeningGag=memo(function OpeningGag(){
  return <svg className="gag-svg" viewBox="0 0 360 520" aria-hidden="true">
    <g className="gag-tail"><g transform="translate(192 215) scale(.62)"><MithuTail/></g></g>
    <clipPath id="tt-gag-clip"><rect x={0} y={0} width={360} height={206}/></clipPath>
    <g clipPath="url(#tt-gag-clip)"><g className="gag-mithu"><svg x={128} y={104} width={110} height={192} viewBox="0 0 120 210" overflow="visible"><Mithu look="child" mouth="open" expression="surprised"/></svg></g></g>
    <g className="gag-chikki"><svg x={196} y={340} width={92} height={92} viewBox="0 0 110 110" overflow="visible"><g transform="translate(110 0) scale(-1 1)"><Chikki flip look="up" pose="point" ruler={false}/></g></svg>
      <g className="gag-ruler" style={{transformOrigin:"204px 380px"}}><path d="M204 380 L170 268 L177 266 L211 378Z" fill="#E3C36E" stroke={ink.pencil} strokeWidth={1.1}/><path d="M198 360 h5 M192 340 h5 M186 320 h5 M180 300 h5 M175 284 h5" stroke={ink.pencil} strokeWidth={.8}/></g></g>
  </svg>;
});

/** Braces that unfold during the opening (the frame's own braces are drawn in the Proscenium). */
export const Braces=memo(function Braces(){
  return <svg className="brace-svg" viewBox="0 0 360 520" aria-hidden="true">
    <g className="brace left" style={{transformOrigin:"14px 470px"}}><path d="M14 470 L14 380 L74 470Z" fill="#2B5E52" stroke={ink.pencil} strokeWidth={1.4}/><path d="M14 470 L74 470" stroke={ink.pencil}/></g>
    <g className="brace right" style={{transformOrigin:"346px 470px"}}><path d="M346 470 L346 380 L286 470Z" fill="#2B5E52" stroke={ink.pencil} strokeWidth={1.4}/></g>
  </svg>;
});

const BOW_H=400;
/** Bow Time: curtain drops, the cast bows together (Tinku tilts). */
export function BowStage({title}:{title:string}){
  const l=lipTop(BOW_H);
  return <div className="tt-stage bow-stage">
    <StageSvg h={BOW_H} label={`Bow Time. ${title}. Mithu, Chikki and Tinku take a bow.`} curtain curtainClass="dropping"/>
    <svg className="bow-cast" viewBox={`0 0 ${W} ${BOW_H}`} aria-hidden="true">
      <Place className="bower" x={40} y={128} w={116} h={203} vw={120} vh={210}><Mithu look="child" pose="bow"/></Place>
      <Place className="bower" x={174} y={230} w={102} h={102} vw={110} vh={110}><Chikki look="child" pose="bow"/></Place>
      <Place className="bower" x={265} y={256} w={62} h={76} vw={72} vh={88}><Tinku beat="bow"/></Place>
      <g transform={`translate(${W/2} ${l+33})`}><text textAnchor="middle" className="lip-label">{title}</text></g>
    </svg>
  </div>;
}

/** Tiny speaker faces for the caption chit. */
export function Face({who}:{who:string}){
  return <svg className="face" viewBox="0 0 40 40" aria-hidden="true">{who==="mithu"?
      <svg width={40} height={40} viewBox="17 8 104 88"><Mithu/></svg>
    :who==="chikki"?
      <svg width={40} height={40} viewBox="19 3 90 72"><Chikki/></svg>
    :who==="child"?<g><circle cx={20} cy={21} r={14} fill="#E7C39A" stroke={ink.pencil} strokeWidth={1.4}/><path d="M6 17 Q10 4 22 6 Q34 6 34 18 Q26 10 16 14Z" fill="#302F2A"/><circle cx={15} cy={21} r={1.8} fill={ink.pencil}/><circle cx={25} cy={21} r={1.8} fill={ink.pencil}/><path d="M15 28 q5 4 10 0" stroke={ink.pencil} strokeWidth={1.4} fill="none"/></g>
    :<g transform="rotate(-40 20 20)"><path d="M6 17 L30 17 L36 20 L30 23 L6 23Z" fill={ink.brass} stroke={ink.pencil} strokeWidth={1.2}/><path d="M30 17 L36 20 L30 23Z" fill="#E7C39A"/><path d="M2 17 L6 17 L6 23 L2 23Z" fill="#E6A9A6" stroke={ink.pencil}/></g>}</svg>;
}
