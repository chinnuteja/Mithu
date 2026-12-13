"use client";
import {memo,useLayoutEffect,useRef,type CSSProperties} from "react";
import {coins,amountGiven,type Stall,type Coin as CoinValue} from "@/lib/stall";
import type {Cue} from "@/lib/theatreIntent";
import {Chikki,Mithu,Place,Tinku,type Expression,type Look,type Pose,type TinkuBeat} from "./Cast";
import {CoinFace,Cut,Note,Pin,Reg,Shade,Tape,ink} from "./paper";
import {Hit,StageSvg,W,floorTop,lipTop} from "./Stage";

export const SCENE_H=520;
const H=SCENE_H, LIP=lipTop(H), FLOOR=floorTop(H);
export type Speaker="mithu"|"chikki"|"child"|"director"|null;
export type Beat={kind:TinkuBeat;n:number};
/** Story feelings set by the Show; when absent each set keeps its own defaults. */
export type Moods={mithu?:Expression;chikki?:Expression;mithuPose?:Pose};
const lookAt=(from:number,to:number):Look=>to<from-14?"left":to>from+14?"right":"child";
/** Eyes go to whoever is talking (or to the child); the talker looks at the child. */
function eyes(self:string,speaker:Speaker,talking:boolean,x:Record<string,number>,cause?:{x:number;look?:Look}):Look{
  if(cause)return cause.look??lookAt(x[self],cause.x);
  if(!talking||!speaker||speaker===self||speaker==="child"||speaker==="director")return "child";
  return lookAt(x[self],x[speaker]);
}
const reduced=()=>typeof window!=="undefined"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One coin: tip (70 ms) → travel (220 ms) → settle (80 ms), transform only. */
const Coin=memo(function Coin({value,x,y}:{value:CoinValue;x:number;y:number}){
  const ref=useRef<SVGGElement>(null), last=useRef<{x:number;y:number}|null>(null);
  useLayoutEffect(()=>{
    const el=ref.current, from=last.current;last.current={x,y};
    if(!el||!from||(from.x===x&&from.y===y)||reduced())return;
    el.animate([
      {transform:`translate(${from.x}px,${from.y}px)`},
      {transform:`translate(${from.x}px,${from.y-5}px) rotate(-12deg)`,offset:70/370},
      {transform:`translate(${x}px,${y-2}px) rotate(3deg)`,offset:290/370},
      {transform:`translate(${x}px,${y}px)`},
    ],{duration:370,easing:"ease-out"});
  },[x,y]);
  return <g ref={ref} className="coin" style={{transform:`translate(${x}px,${y}px)`}}><CoinFace value={value}/></g>;
});

const slotX:Record<CoinValue,number>={1:42,2:100,5:158};
function coinSpots(shop:Stall){
  const spots:{key:string;value:CoinValue;x:number;y:number;order:number}[]=[];
  for(const c of coins){
    const inPurse=shop.purse.flatMap((v,i)=>v===c?[i]:[]);
    for(let id=0;id<10;id++){
      if(id<shop.till[c]){spots.push({key:c+"-"+id,value:c,x:slotX[c],y:444-id*2.4,order:id});continue;}
      const p=inPurse[9-id]??0, row=Math.min(Math.floor(p/4),3);
      spots.push({key:c+"-"+id,value:c,x:[248,280,219,313][p%4]+(Math.floor(p/4)>3?4:0),y:440-row*7,order:100+(3-row)*10+(p%4)});
    }
  }
  return spots.sort((a,b)=>a.order-b.order);
}

const Guavas=memo(function Guavas(){
  const g=[[36,272],[60,276],[84,273],[48,258],[72,260],[108,276]];
  return <g aria-hidden="true">{g.map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}>
    <ellipse cx={1.5} cy={2.5} rx={12} ry={11} fill={ink.pencil} opacity={.22}/>
    <path d="M-11 0 Q-12 -11 0 -11 Q12 -11 11 1 Q10 11 0 11 Q-11 11 -11 0Z" fill={i%2?"#B9C25E":"#A8B654"} stroke={ink.pencil} strokeWidth={1.3}/>
    <path d="M-6 -3 q3 -4 7 -3" stroke="#E8EBA8" strokeWidth={1.4} fill="none"/>
    <path d="M1 -11 q6 -8 12 -5 q-5 7 -12 5Z" fill="#4E8A4A" stroke={ink.pencil} strokeWidth={.9}/>
  </g>)}</g>;
});
const Awning=memo(function Awning(){
  const scal=Array.from({length:8},(_,i)=>20+i*29.5);
  const shape=`M28 60 L250 56 L262 98 ${scal.slice().reverse().map(x=>`Q${x+14.75} 112 ${x} 98`).join(" ")}Z`;
  return <g aria-hidden="true">
    <path d="M31 92 L34 292 M240 90 L238 290" stroke={ink.woodDark} strokeWidth={7} strokeLinecap="round"/>
    <path d="M31 92 L34 292 M240 90 L238 290" stroke={ink.woodLight} strokeWidth={2.4} strokeLinecap="round"/>
    <Shade d={shape}/>
    <clipPath id="tt-awning"><path d={shape}/></clipPath>
    <path d={shape} fill={ink.cream}/>
    <g clipPath="url(#tt-awning)">{scal.map((x,i)=>i%2?null:<path key={x} d={`M${x+6} 50 L${x+29.5+4} 50 L${x+29.5} 116 L${x} 116Z`} fill={ink.vermilion}/>)}</g>
    <path d={shape} fill="none" stroke={ink.pencil} strokeWidth={1.5}/>
    <path d="M28 60 L250 56" stroke={ink.pencil} strokeWidth={2.2}/>
    <Pin x={33} y={92}/><Pin x={240} y={90}/><Reg x={262} y={70}/>
  </g>;
});
const Counter=memo(function Counter({price}:{price:number}){
  return <g aria-hidden="true">
    <Cut d="M14 290 L252 286 L250 382 L16 384Z" fill="#C48A52"/>
    <path d="M15 318 L251 315 M15 350 L250 347" stroke={ink.woodDark} strokeWidth={1} opacity={.6}/>
    <Cut d="M8 280 L258 276 L260 291 L10 295Z" fill={ink.woodLight}/>
    <Guavas/>
    <path d="M162 246 L163 281" stroke={ink.woodDark} strokeWidth={2.2}/>
    <Shade d="M130 230 L194 226 L198 258 L134 262Z"/>
    <path d="M130 230 L162 228 L194 226 L198 258 L166 260 L134 262Z" fill="#FFDA7B" stroke={ink.pencil} strokeWidth={1.4}/>
    <path d="M162 228 L166 260" stroke={ink.pencil} strokeWidth={.8} opacity={.5}/>
    <path d="M162 228 L194 226 L198 258 L166 260Z" fill={ink.pencil} opacity={.07}/>
    <text x={164} y={252} textAnchor="middle" className="ticket-num">₹{price}</text>
    <Pin x={164} y={233} r={3.5}/>
  </g>;
});
const Till=memo(function Till(){
  return <g aria-hidden="true">
    <Cut d="M8 400 L190 396 L192 472 L6 472Z" fill="#7D5130"/>
    {coins.map(c=><g key={c}><rect x={slotX[c]-26} y={404} width={52} height={62} rx={7} fill="#5E3B20" stroke={ink.pencil} strokeWidth={1}/><text x={slotX[c]} y={462} textAnchor="middle" className="slot-label">₹{c}</text></g>)}
    <Tape x={70} y={392} w={36} h={10} r={-3}/>
  </g>;
});
/** A thin paper tray. The receiving puppet's paws overlap its back edge. */
const ReceivingTray=memo(function ReceivingTray(){
  return <g aria-hidden="true">
    <Cut d="M211 414 Q275 409 341 415 L339 459 Q278 473 208 460 Q204 436 211 414Z" fill="#B79161" dx={2} dy={3}/>
    <path d="M214 417 Q277 414 337 419 L333 452 Q267 460 213 453Z" fill="#705743"/>
    <path d="M208 454 Q263 468 339 454 L339 460 Q269 474 208 461Z" fill="#DBB67B"/>
    <path d="M217 419 Q275 415 331 421L330 424Q271 419 218 423Z" fill="#A08263"/>
  </g>;
});
/** Chikki stands at the stage edge with the change tray within reach. */
const Crate=memo(function Crate(){
  return <g aria-hidden="true"><Cut d="M262 388 L342 386 L344 432 L260 434Z" fill="#C9A06A"/><path d="M262 400 L342 398 M263 418 L343 416 M290 388 L289 433 M316 387 L316 432" stroke={ink.woodDark} strokeWidth={1} opacity={.6}/><Tape x={300} y={392} w={22} h={8} r={8}/></g>;
});
const YouHand=memo(function YouHand(){
  return <g aria-hidden="true" transform="translate(96 150) scale(.9)"><Cut d="M37 153 l-3 -29 q0 -11 7 -7 l5 9 -2 -39 q4 -7 8 -1 l4 33 0 -48 q4 -8 9 -1 l2 46 4 -32 q5 -6 7 1 l-1 39 6 -19 q5 -4 7 3 l-7 44Z" fill="#E1B487"/><text x={100} y={104} className="svg-hand">You!</text></g>;
});

type ShopProps={shop:Stall;logicalShop?:Stall;secondTry?:boolean;note:"held"|"offering"|"kept";leave:boolean;speaker:Speaker;talking:boolean;thinking:boolean;blockedCoin:CoinValue|null;coinFocus:number;tinku:Beat;take:boolean;play:boolean;small:boolean;watching:boolean;act:(c:Cue)=>void;ring:()=>void;setTake:(t:boolean)=>void;moods?:Moods};
export const ShopSet=memo(function ShopSet({shop,logicalShop=shop,secondTry=false,note,leave,speaker,talking,thinking,blockedCoin,coinFocus,tinku,take,play,small,watching,act,ring,setTake,moods}:ShopProps){
  const seller=shop.seller, customer=seller==="Chikki"?"Mithu":"Chikki";
  const mithuAt=seller==="Mithu"?{x:76,y:96,w:120,h:210,flip:false}:seller==="Chikki"?{x:224,y:226,w:116,h:203,flip:true}:{x:12,y:150,w:92,h:161,flip:false};
  const chikkiAt=seller==="Chikki"?{x:104,y:188,w:100,h:100,flip:false}:{x:223,y:320,w:105,h:105,flip:true};
  const xs={mithu:mithuAt.x+mithuAt.w/2,chikki:chikkiAt.x+chikkiAt.w/2,tinku:229};
  const cause=coinFocus?{x:280,look:"down" as Look}:undefined;
  const custPose:Pose=coinFocus&&!leave?"lean":"idle";
  const label=`Guava Shop. Price ₹${shop.price}, paid ₹${shop.paid}, ₹${amountGiven(logicalShop)} in ${customer}’s hand. Seller: ${seller}.`;
  const mithu = <Place className={"actor"+(seller==="Chikki"&&leave?" leaving":"")} {...mithuAt} vw={120} vh={210}>
    <Mithu flip={mithuAt.flip} moustache={seller==="Mithu"} talking={talking&&speaker==="mithu"}
      look={eyes("mithu",speaker,talking,xs,cause)}
      pose={moods?.mithuPose??(thinking?"thinking":seller==="Chikki"?custPose:coinFocus?"point":"idle")}
      expression={moods?.mithu??(leave?"proud":thinking||secondTry?"thinking":"neutral")}/>
  </Place>;
  const chikki = <Place className={"actor"+(seller!=="Chikki"&&leave?" leaving":"")} {...chikkiAt} vw={110} vh={110}>
    <Chikki flip={chikkiAt.flip} talking={talking&&speaker==="chikki"} look={eyes("chikki",speaker,talking,xs,cause)}
      pose={seller==="Chikki"?"idle":custPose} expression={moods?.chikki??(seller!=="Chikki"&&leave?"happy":"neutral")}
      reaching={seller!=="Chikki"}/>
  </Place>;
  return <div className="tt-stage">
    <StageSvg h={H} label={label} back={<><Awning/>{seller==="You"&&<YouHand/>}{seller!=="Chikki"&&<Crate/>}</>} front={<><Till/>{blockedCoin&&<rect x={slotX[blockedCoin]-25} y={404} width={50} height={61} rx={7} className="empty-slot" aria-hidden="true"/>}<text x={276} y={LIP+31} textAnchor="middle" className="lip-label">{customer}’s hand</text>{coinSpots(shop).map(s=><Coin key={s.key} value={s.value} x={s.x} y={s.y}/>)}</>}>
      {seller==="Chikki"?chikki:mithu}
      <Counter price={shop.price}/>
      <ReceivingTray/>
      {seller==="Chikki"?mithu:chikki}
      <Place key={tinku.n} x={199} y={212} w={61} h={74} vw={72} vh={88}><Tinku beat={tinku.kind} look={eyes("tinku",speaker,talking,xs,cause)} pose={thinking?"thinking":"idle"}/></Place>
      <g className={"paper-note "+note} aria-hidden="true"><Note value={shop.paid}/></g>
    </StageSvg>
    <Hit x={14} y={LIP+1} w={170} h={48} stageH={H} className="tab till-tab" pressed={take} onClick={()=>setTake(!take)}>{take?"↶ Take back":"→ Give"}</Hit>
    {coins.map(c=><Hit key={c} x={slotX[c]-29} y={394} w={58} h={76} stageH={H} label={(take?"Take back ₹":"Give ₹")+c} onClick={()=>act({action:take?"take":"give",amount:c})}/>)}
    <Hit x={298} y={42} w={54} h={54} stageH={H} className="tab" label="Undo" onClick={()=>act({action:"undo"})}>↶</Hit>
    <Hit x={298} y={102} w={54} h={54} stageH={H} className="tab small-text" onClick={()=>act({action:"swap"})}>⇄<small>Swap</small></Hit>
    {small&&!watching&&<Hit x={298} y={162} w={54} h={54} stageH={H} className="tab small-text" onClick={()=>act({action:"again"})}>Big<small>shop</small></Hit>}
    {play&&<Hit x={198} y={210} w={62} h={78} stageH={H} label="Ring Tinku" onClick={ring}/>}
  </div>;
});

const Bottle=memo(function Bottle(){
  const body="M50 196 L76 196 L78 222 Q98 232 98 258 L97 422 Q62 434 28 422 L27 258 Q27 232 48 222Z";
  return <g aria-hidden="true">
    <Shade d={body}/>
    <path d={body} fill="#B5C6C8" stroke={ink.pencil} strokeWidth={1.6}/>
    <path d="M76 222 Q98 232 98 258 L97 422 Q86 427 76 428 Q84 300 76 222Z" fill="#8FA4A8"/>
    <path d="M38 262 L38 408 M46 256 L46 300" stroke="#F4FAF8" strokeWidth={3} strokeLinecap="round" opacity={.8}/>
    <Cut d="M46 178 L80 178 L81 198 L45 198Z" fill={ink.green}/>
    <path d="M50 182 v12 M57 182 v12 M64 182 v12 M71 182 v12" stroke="#173A32" strokeWidth={1}/>
    {[[86,330],[90,352],[84,376],[92,396]].map(([x,y])=><path key={y} d={`M${x} ${y} q-3 5 0 6 q3 -1 0 -6Z`} fill="#7FB3C8" stroke="#3E7590" strokeWidth={.8}/>)}
  </g>;
});
/** A damp scrap by the bottle sets up the leak theory. Its corner is the clue. */
const WetScrap=memo(function WetScrap(){
  return <g aria-hidden="true">
    <Cut d="M29 414 Q59 408 98 416 L109 437 Q66 444 35 439Z" fill="#EEE5CE"/>
    <path d="M74 414 Q88 412 98 416 L109 437 Q99 438 85 438 Q87 430 74 414Z" fill="#96B2B8"/>
    <path d="M98 418 Q102 424 102 430 Q96 428 94 423Z" fill="#C7D5D3"/>
  </g>;
});
const Rail=memo(function Rail(){
  return <g aria-hidden="true">
    <Cut d="M118 200 L278 196 L280 213 L120 217Z" fill={ink.woodLight}/>
    {[158,236].map(x=><g key={x}><path d={`M${x-6} 199 L${x+6} 198.5 L${x+5} 208 L${x-5} 208.5Z`} fill="#5E3B20"/><Pin x={x} y={212} r={3}/></g>)}
    <Pin x={124} y={207} r={3.5}/><Pin x={273} y={204} r={3.5}/>
    <text x={198} y={156} textAnchor="middle" className="svg-small">same air · same time</text>
    {[{x:158,t:"warm",sun:true},{x:236,t:"cold",sun:false}].map(s=><g key={s.t}>
      <Cut d={`M${s.x-27} 168 L${s.x+27} 166 L${s.x+28} 188 L${s.x-26} 190Z`} fill={s.sun?"#F6D8B8":"#D6E8EE"} o={.15}/>
      <text x={s.x+7} y={183} textAnchor="middle" className="svg-small">{s.t}</text>
      {s.sun?<g transform={`translate(${s.x-15} 178)`} stroke={ink.vermilion} strokeWidth={1.3}><circle r={3.4} fill="#F2B84B"/><path d="M0 -7v2M0 5v2M-7 0h2M5 0h2M-5 -5l1.4 1.4M3.6 3.6L5 5M-5 5l1.4 -1.4M3.6 -3.6L5 -5"/></g>
        :<g transform={`translate(${s.x-15} 178)`} stroke="#2F6886" strokeWidth={1.4} strokeLinecap="round"><path d="M0 -6v12M-5.2 -3l10.4 6M-5.2 3l10.4 -6"/></g>}
    </g>)}
  </g>;
});
function Spoon({x,on,cold,drops}:{x:number;on:boolean;cold:boolean;drops:boolean}){
  const handle="M-3 0 L3 0 L4.5 102 L-4.5 102Z", bowl="M0 98 Q17 100 16 124 Q14 146 0 147 Q-14 146 -16 124 Q-17 100 0 98Z";
  return <g transform={`translate(${x} 206)`} aria-hidden="true">
    <g opacity={on?0:.55}><path d={handle} fill="none" stroke={ink.pencil} strokeDasharray="4 4"/><path d={bowl} fill="none" stroke={ink.pencil} strokeDasharray="4 4"/></g>
    <g className={"spoon"+(on?" on":"")}>
      <Shade d={`${handle} ${bowl}`} dx={2.5} dy={3}/>
      <path d={handle} fill={cold?"#B9D3DD":"#DCC2A4"} stroke={ink.pencil} strokeWidth={1.3}/>
      <path d={bowl} fill={cold?"#A5C4D1":"#D8BDA1"} stroke={ink.pencil} strokeWidth={1.4}/>
      <path d="M-8 108 Q-10 120 -6 134" stroke="#FFFBEF" strokeWidth={2} fill="none" opacity={.8}/>
      {cold&&<g className={drops?"drops-on":"drops-off"}>
        {[[-6,112],[5,120],[-1,133]].map(([dx,dy],i)=><g key={i}>
          <path className="crayon" d={`M${dx-4} ${dy-2} l8 4`} stroke="#3F86AE" strokeWidth={2.6} strokeLinecap="round" style={{transformOrigin:`${dx}px ${dy}px`}}/>
          <path className="droplet" d={`M${dx} ${dy-5} q-4 6 0 8 q4 -2 0 -8Z`} fill="#6EAFC4" stroke="#2F6886" strokeWidth={1} style={{transformOrigin:`${dx}px ${dy}px`}}/>
        </g>)}
      </g>}
    </g>
  </g>;
}
function Tags({labels}:{labels:Partial<Record<"vapour"|"cooling"|"droplets",string>>}){
  const order=["vapour","cooling","droplets"] as const;
  return <g aria-hidden="true">{order.map((k,i)=>{const v=labels[k];if(!v)return null;const words=v.length>30?v.slice(0,29)+"…":v;const cut=words.length>15?words.lastIndexOf(" ",15)>4?words.lastIndexOf(" ",15):15:words.length;
    const x=18+i*92;return <g key={k} className="idea-tag">
      <Cut d={`M${x} 48 L${x+86} 46 L${x+88} 98 L${x+2} 100Z`} fill="#FFFBEB" o={.18}/>
      <Pin x={x+44} y={52} r={3.4}/>
      <text x={x+8} y={66} className="tag-head">{k}</text>
      <text x={x+8} y={80} className="tag-words">{words.slice(0,cut)}</text>
      <text x={x+8} y={93} className="tag-words">{words.slice(cut).trim()}</text>
    </g>;})}</g>;
}
function PaperCup({x,cold,drops}:{x:number;cold:boolean;drops:boolean}){
  const body="M-31 0 Q0 9 31 0 L22 89 Q0 100 -22 89Z";
  return <g transform={`translate(${x} 233)`} aria-hidden="true">
    <Shade d={body} dx={5} dy={5}/>
    <Cut d={body} fill={cold?"#99C6DA":"#E3A181"}/>
    <ellipse cy={0} rx={31} ry={8} fill={cold?"#D6E9EB":"#F1D0AE"} stroke={ink.pencil} strokeWidth={1.4}/>
    <path d="M-23 22 L-17 79 M-11 24 L-8 61" stroke="#FFFAE8" strokeWidth={2.5} opacity={.65} strokeLinecap="round"/>
    {drops&&<g className="cup-drops">
      {[[-13,41],[9,53],[-5,70],[13,80]].map(([dx,dy])=><path key={dy} className="cup-drop" d={`M${dx} ${dy} q-8 10 0 13 q8 -3 0 -13Z`} fill="#73B6D7" stroke="#286381" strokeWidth={1.3}/>)}
    </g>}
  </g>;
}

type SpoonProps={cups?:{revealed:boolean;wet?:"warm"|"cold"};revealDelayMs:number;warm:boolean;cold:boolean;labels:Partial<Record<"vapour"|"cooling"|"droplets",string>>;speaker:Speaker;talking:boolean;thinking:boolean;focus:"cold"|"warm"|null;leak:boolean;stamp:boolean;tinku:Beat;play:boolean;act:(c:Cue)=>void;ring:()=>void;moods?:Moods};
export const SpoonSet=memo(function SpoonSet({cups,revealDelayMs,warm,cold,labels,speaker,talking,thinking,focus,leak,stamp,tinku,play,act,ring,moods}:SpoonProps){
  const xs={mithu:292,chikki:152,tinku:228};
  const cause=focus?{x:focus==="cold"?236:158}:undefined;
  const lean:Pose=focus?"point":thinking?"thinking":"idle";
  return <div className="tt-stage" style={{"--spoon-observe-delay":revealDelayMs+"ms"} as CSSProperties}>
    <StageSvg h={H} label={cups?(cups.revealed?`Cup comparison. Drops on the ${cups.wet} cup.`:"Two empty cups, one warm and one cold. No observations yet."):`Magic Spoon. Warm spoon ${warm?"in its slot and dry":"not placed"}. Cold spoon ${cold?"in its slot with drops":"not placed"}.`}
      back={<>{cups?<><text x={180} y={120} textAnchor="middle" className="cup-science">Same air · Same time</text><text x={117} y={191} textAnchor="middle" className="cup-temperature">Warm cup</text><text x={239} y={191} textAnchor="middle" className="cup-temperature">Cold cup</text></>:<><Tags labels={labels}/><Bottle/><Rail/></>}{stamp&&<g className="rote-stamp" aria-hidden="true" transform="rotate(-9 300 150)"><rect x={258} y={132} width={88} height={34} rx={4} fill="none" stroke={ink.vermilion} strokeWidth={2.4}/><text x={302} y={157} textAnchor="middle" className="stamp-text">रट्टा!</text></g>}</>}
      front={cups?undefined:<WetScrap/>}>
      {cups?<><PaperCup x={117} cold={false} drops={cups.revealed&&cups.wet==="warm"}/><PaperCup x={239} cold drops={cups.revealed&&cups.wet==="cold"}/></>:<><Spoon x={158} on={warm} cold={false} drops={false}/><Spoon x={236} on={cold} cold drops={cold}/></>}
      <Place className="actor" x={112} y={342} w={92} h={92} vw={110} vh={110}><Chikki talking={talking&&speaker==="chikki"} look={eyes("chikki",speaker,talking,xs,cause)} pose={lean} expression={moods?.chikki??(cold&&warm?"happy":"neutral")}/></Place>
      <Place key={tinku.n} x={201} y={369} w={51} h={62} vw={72} vh={88}><Tinku beat={tinku.kind} look={cause?"up":"child"} pose={thinking&&!focus?"thinking":"idle"}/></Place>
      <Place className="actor" x={241} y={273} w={101} h={177} vw={120} vh={210} flip><Mithu flip talking={talking&&speaker==="mithu"} look={eyes("mithu",speaker,talking,xs,cause)} pose={moods?.mithuPose??(focus==="cold"?"hop":lean)} expression={moods?.mithu??(leak?"proud":focus==="cold"?"surprised":thinking?"thinking":"neutral")}/></Place>
      <g className={"placard"+(leak?" raised":"")} aria-hidden="true">
        <path d="M309 330 L307 420" stroke={ink.woodDark} strokeWidth={3}/>
        <Cut d="M276 312 L342 308 L344 340 L278 344Z" fill={ink.cream}/>
        <text x={309} y={334} textAnchor="middle" className="placard-text">LEAK!</text>
      </g>
      <Reg x={W-30} y={FLOOR+20}/>
    </StageSvg>
    {cups?!cups.revealed&&<>
      <Hit x={78} y={200} w={78} h={132} stageH={H} label="Warm cup" onClick={()=>act({action:"warm"})}/>
      <Hit x={199} y={200} w={79} h={132} stageH={H} label="Cold cup" onClick={()=>act({action:"cold"})}/>
    </>:<>
    <Hit x={130} y={196} w={56} h={166} stageH={H} label="Warm spoon" onClick={()=>act({action:"warm"})}/>
    <Hit x={208} y={196} w={56} h={166} stageH={H} label="Cold spoon" onClick={()=>act({action:"cold"})}/>
    <Hit x={298} y={42} w={54} h={54} stageH={H} className="tab" label="Undo" onClick={()=>act({action:"undo"})}>↶</Hit>
    <Hit x={286} y={102} w={66} h={54} stageH={H} className="tab small-text" label="Say the book line" onClick={()=>act({action:"rote"})}>Book<small>line</small></Hit>
    </>}
    {play&&<Hit x={196} y={354} w={64} h={78} stageH={H} label="Ring Tinku" onClick={ring}/>}
  </div>;
});
