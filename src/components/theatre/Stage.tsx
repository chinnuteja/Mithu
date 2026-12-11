import {memo} from "react";
import {Cut,Pin,Reg,Shade,Tape,ink} from "./paper";

/** Every stage is 360 units wide. Height varies by screen (scene 520, bow 400). */
export const W=360;
export const floorTop=(h:number)=>h-90, lipTop=(h:number)=>h-50;

/** Static defs: lamp light from the top-left and the one baked grain tile. */
const Defs=memo(function Defs({h}:{h:number}){
  return <defs>
    <radialGradient id={`tt-lamp-${h}`} cx="12%" cy="4%" r="115%" gradientUnits="objectBoundingBox">
      <stop offset="0" stopColor="#FFF6D8" stopOpacity=".55"/><stop offset=".45" stopColor="#FFE9B8" stopOpacity="0"/>
      <stop offset=".85" stopColor="#3A2614" stopOpacity=".16"/><stop offset="1" stopColor="#3A2614" stopOpacity=".26"/>
    </radialGradient>
    <pattern id="tt-grain" width="96" height="96" patternUnits="userSpaceOnUse"><image href="/theatre/grain.png" width="96" height="96"/></pattern>
    <linearGradient id="tt-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={ink.woodLight}/><stop offset="1" stopColor={ink.wood}/></linearGradient>
  </defs>;
});

/** Rear wall: the raised back cover, lined with a cream notebook page. */
export const BackWall=memo(function BackWall({h}:{h:number}){
  const f=floorTop(h), lines=Array.from({length:Math.floor((f-40)/22)},(_,i)=>40+i*22);
  return <g aria-hidden="true">
    <rect width={W} height={h} fill={ink.green}/>
    <path d={`M14 10 L346 6 L347 ${f} L13 ${f}Z`} fill={ink.cream}/>
    {lines.map(y=><path key={y} d={`M14 ${y} L346 ${y-1}`} stroke="#8FB3B4" strokeWidth={.8} opacity={.55}/>)}
    <path d={`M44 8 L45 ${f}`} stroke={ink.vermilion} strokeWidth={.9} opacity={.4}/>
    <Reg x={30} y={f-14}/><Reg x={330} y={58}/>
  </g>;
});

/** Floorboards and the cut front edge nearest the child. */
export const Floor=memo(function Floor({h}:{h:number}){
  const f=floorTop(h), l=lipTop(h);
  return <g aria-hidden="true">
    <path d={`M8 ${f} L352 ${f-2} L356 ${l} L4 ${l}Z`} fill="url(#tt-wood)"/>
    {[0.33,0.66].map(k=><path key={k} d={`M8 ${f+(l-f)*k} L352 ${f+(l-f)*k-1}`} stroke={ink.woodDark} strokeWidth={.9} opacity={.5}/>)}
    <path d={`M8 ${f} L352 ${f-2}`} stroke={ink.pencil} strokeWidth={1.4}/>
  </g>;
});
export const FrontLip=memo(function FrontLip({h}:{h:number}){
  const l=lipTop(h);
  return <g aria-hidden="true">
    <Shade d={`M0 ${l} L360 ${l-2} L360 ${h} L0 ${h}Z`} dy={-3} o={.25}/>
    <path d={`M0 ${l+1} L120 ${l-1} L240 ${l+1.5} L360 ${l-1} L360 ${h} L0 ${h}Z`} fill={ink.woodDark}/>
    <path d={`M0 ${l+1} L120 ${l-1} L240 ${l+1.5} L360 ${l-1}`} stroke={ink.pencil} strokeWidth={1.6} fill="none"/>
    <path d={`M0 ${l+7} L360 ${l+6}`} stroke="#A9733F" strokeWidth={1.2}/>
    <Tape x={150} y={l-6} w={40} h={12} r={2}/><Reg x={350} y={h-10}/>
  </g>;
});

/** Side flats (green cover board), the two triangular braces, and the scalloped valance with brass pins. */
export const Proscenium=memo(function Proscenium({h}:{h:number}){
  const l=lipTop(h), sc=Array.from({length:12},(_,i)=>i*30);
  return <g aria-hidden="true">
    <Cut d={`M0 0 L16 0 L14 ${h*.3} L17 ${h*.62} L14 ${l} L0 ${l}Z`} fill={ink.green} dx={3} dy={0} o={.25}/>
    <Cut d={`M360 0 L344 0 L346 ${h*.42} L343 ${h*.7} L346 ${l} L360 ${l}Z`} fill={ink.green} dx={-3} dy={0} o={.25}/>
    <path d={`M14 ${l} L14 ${l-46} L44 ${l}Z`} fill="#1F473E" stroke={ink.pencil} strokeWidth={1.2}/>
    <path d={`M346 ${l} L346 ${l-46} L316 ${l}Z`} fill="#1F473E" stroke={ink.pencil} strokeWidth={1.2}/>
    <Shade d={`M0 0 L360 0 L360 26 ${sc.map(x=>`Q${360-x-15} 40 ${360-x-30} 26`).join(" ")}Z`} o={.22}/>
    <path d={`M0 0 L360 0 L360 26 ${sc.map(x=>`Q${360-x-15} 40 ${360-x-30} 26`).join(" ")}Z`} fill={ink.vermilion} stroke={ink.pencil} strokeWidth={1.4}/>
    {sc.map(x=><path key={x} d={`M${x+15} 4 L${x+15} 30`} stroke="#8E3326" strokeWidth={1} opacity={.6}/>)}
    <Pin x={22} y={12}/><Pin x={338} y={12}/>
  </g>;
});

/** Two vermilion halves on a red binding thread. `down` covers the stage. */
export const Curtain=memo(function Curtain({h,down,className=""}:{h:number;down:boolean;className?:string}){
  const l=lipTop(h), pleats=[30,62,94,126,158,202,234,266,298,330];
  return <g className={"curtain "+(down?"down ":"up ")+className} style={{transform:down?"none":`translateY(${-(l-24)}px)`}} aria-hidden="true">
    <path d={`M180 ${-h} L180 ${l-8}`} stroke="#C0392B" strokeWidth={2} className="thread"/>
    <Shade d={`M12 0 L180 0 L178 ${l-6} Q96 ${l+4} 12 ${l-4}Z`} o={.25}/>
    <path d={`M12 0 L180 0 L178 ${l-6} Q96 ${l+4} 12 ${l-4}Z`} fill={ink.vermilion} stroke={ink.pencil} strokeWidth={1.4}/>
    <path d={`M348 0 L180 0 L182 ${l-6} Q264 ${l+4} 348 ${l-4}Z`} fill="#A8402F" stroke={ink.pencil} strokeWidth={1.4}/>
    {pleats.map(x=><path key={x} d={`M${x} 4 L${x+(x<180?-3:3)} ${l-8}`} stroke="#7E2C20" strokeWidth={1.2} opacity={.55}/>)}
    <circle cx={180} cy={l-8} r={4} fill={ink.brass} stroke={ink.pencil}/>
  </g>;
});

/** Lamp light + grain over everything, never animated. */
export const Lamp=memo(function Lamp({h}:{h:number}){
  return <g pointerEvents="none" aria-hidden="true"><rect width={W} height={h} fill={`url(#tt-lamp-${h})`}/><rect width={W} height={h} fill="url(#tt-grain)" opacity={.5}/></g>;
});

/** The stage SVG with its fixed layer order: wall, back set, floor, cast and props, front edge, front props, curtain, frame, light. */
export function StageSvg({h,label,back,front,curtain=false,curtainClass,children}:{h:number;label:string;back?:React.ReactNode;front?:React.ReactNode;curtain?:boolean;curtainClass?:string;children?:React.ReactNode}){
  return <svg className="stage-svg" viewBox={`0 0 ${W} ${h}`} role="img" aria-label={label}>
    <Defs h={h}/><BackWall h={h}/>{back}<Floor h={h}/>{children}<FrontLip h={h}/>{front}
    <Curtain h={h} down={curtain} className={curtainClass}/><Proscenium h={h}/><Lamp h={h}/>
  </svg>;
}

/** Transparent tap target placed over the art in stage units; at least 52 px on a phone. */
export function Hit({x,y,w,h,stageH,label,onClick,pressed,className="",children}:{x:number;y:number;w:number;h:number;stageH:number;label?:string;onClick:()=>void;pressed?:boolean;className?:string;children?:React.ReactNode}){
  return <button type="button" className={"hit "+className} aria-label={label} aria-pressed={pressed} onClick={onClick}
    style={{left:`${x/W*100}%`,top:`${y/stageH*100}%`,width:`${w/W*100}%`,height:`${h/stageH*100}%`}}>{children}</button>;
}
