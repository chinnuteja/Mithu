import {memo} from "react";
import {CoinFace,Pin,Shade,ink} from "./paper";

/**
 * The cast as layered cut paper. Every movable part is its own named group with a pivot
 * (`data-part` + a class), so later phases can animate parts without redrawing.
 * Idle = completely still except the eyelid blink (CSS). Pupils and posture move by CSS transition:
 * pupils first (90 ms), body ~120 ms later.
 */
export type Look="left"|"right"|"child"|"up"|"down";
export type Mouth="closed"|"narrow"|"open"|"round";
export type Pose="idle"|"lean"|"bow"|"hop";
const flipLook=(l:Look):Look=>l==="left"?"right":l==="right"?"left":l;

function Eye({cx,cy,r,look,lid}:{cx:number;cy:number;r:number;look:Look;lid:string}){
  const d={left:[-.38,0],right:[.38,.02],child:[0,.16],up:[.06,-.32],down:[.1,.36]}[look];
  return <g data-part="eye">
    <circle cx={cx} cy={cy} r={r} fill="#FFFBEF" stroke={ink.pencil} strokeWidth={1.3}/>
    <g className="pupil" style={{transform:`translate(${d[0]*r}px,${d[1]*r}px)`}}>
      <circle cx={cx} cy={cy} r={r*.47} fill={ink.pencil}/><circle cx={cx-r*.16} cy={cy-r*.2} r={r*.15} fill="#FFFBEF"/>
    </g>
    <circle className="lid" cx={cx} cy={cy} r={r+.6} fill={lid} style={{transformOrigin:`${cx}px ${cy-r}px`}}/>
  </g>;
}

/** Mithu: long folded green body, oversized beak with three poses, mismatched tail strips, brass shoulder pin. Local box 120×210, facing right. */
export const Mithu=memo(function Mithu({look="child",mouth="closed",talking=false,moustache=false,flip=false,pose="idle"}:{look?:Look;mouth?:Mouth;talking?:boolean;moustache?:boolean;flip?:boolean;pose?:Pose}){
  const eye=flip?flipLook(look):look;
  return <g className={`cast mithu pose-${pose} mouth-${mouth==="round"?"open":mouth}${talking?" talking":""}`}>
    <g className="m-tail" data-part="tail" style={{transformOrigin:"52px 150px"}}>
      <path d="M46 147 L25 203 L34 207 L56 151Z" fill="#2E7443" stroke={ink.pencil} strokeWidth={1.3}/>
      <path d="M55 149 L62 198 L72 195 L64 147Z" fill="#93BF55" stroke={ink.pencil} strokeWidth={1.3}/>
      <path d="M27 200 l5 1.5" stroke={ink.pencil} strokeWidth={.8}/>
    </g>
    <g className="m-body" data-part="body" style={{transformOrigin:"54px 160px"}}>
      <path d="M44 156 l-6 11 M50 158 l1 11 M56 157 l5 10" stroke={ink.woodDark} strokeWidth={2.6} strokeLinecap="round"/>
      <Shade d="M40 68 Q33 108 39 154 L63 158 Q77 116 70 70Z"/>
      <path d="M40 68 Q33 108 39 154 L52 158 L54 70Z" fill="#6DB45E"/>
      <path d="M54 70 L52 158 L63 158 Q77 116 70 70Z" fill="#3F8F4E"/>
      <path d="M40 68 Q33 108 39 154 L63 158 Q77 116 70 70Z" fill="none" stroke={ink.pencil} strokeWidth={1.6} strokeLinejoin="round"/>
      <path d="M54 70 L52 158" stroke="#2A6238" strokeWidth={.9}/>
      <path d="M43 104 l4 -3 M42 114 l5 -3 M43 124 l4 -3" stroke={ink.pencil} strokeWidth={.8} opacity={.35}/>
      <g className="m-wing" data-part="wing" style={{transformOrigin:"58px 88px"}}>
        <Shade d="M57 86 Q83 100 75 142 L64 139 Q68 106 53 92Z" dx={2} dy={3}/>
        <path d="M57 86 Q83 100 75 142 L64 139 Q68 106 53 92Z" fill="#2E7443" stroke={ink.pencil} strokeWidth={1.4}/>
        <path d="M66 108 l6 4 M67 120 l6 3 M67 131 l5 2" stroke="#93BF55" strokeWidth={1.1}/>
      </g>
      <Pin x={58} y={88} r={4}/>
      <g className="m-head" data-part="head" style={{transformOrigin:"56px 70px"}}>
        <Shade d="M36 50 Q35 26 58 22 Q80 22 82 44 Q84 66 62 72 Q40 74 36 50Z"/>
        <path d="M36 50 Q35 26 58 22 Q80 22 82 44 Q84 66 62 72 Q40 74 36 50Z" fill="#6DB45E" stroke={ink.pencil} strokeWidth={1.6}/>
        <path d="M62 23 Q80 22 82 44 Q84 66 62 72 Q71 48 62 23Z" fill="#529F50"/>
        <path d="M38 61 Q58 77 80 59" stroke={ink.vermilion} strokeWidth={3} fill="none" strokeLinecap="round"/>
        <path d="M37 65.5 Q58 81 81 63" stroke={ink.pencil} strokeWidth={1.5} fill="none"/>
        <path className="m-brow" data-part="brow" d="M45 30 L67 24.5 L68 29 L46 34.5Z" fill="#2A6238" style={{transformOrigin:"56px 30px"}}/>
        <Eye cx={57} cy={43} r={10.5} look={eye} lid="#5FA757"/>
        <g className="m-beak" data-part="beak">
          <g className="beak-pose beak-open" data-part="beak-open"><path d="M80 50 L105 52 L97 68 L80 61Z" fill="#5B1E18"/><path d="M79 50 Q94 49 103 53 Q93 60 80 57Z" transform="rotate(25 80 50)" fill="#9C3A2B" stroke={ink.pencil} strokeWidth={1.3}/></g>
          <g className="beak-pose beak-narrow" data-part="beak-narrow"><path d="M80 50 L104 52 L98 60 L80 58Z" fill="#5B1E18"/><path d="M79 50 Q94 49 103 53 Q93 60 80 57Z" transform="rotate(11 80 50)" fill="#9C3A2B" stroke={ink.pencil} strokeWidth={1.3}/></g>
          <g className="beak-pose beak-closed" data-part="beak-closed"><path d="M79 50 Q94 49 103 53 Q93 60 80 57Z" fill="#9C3A2B" stroke={ink.pencil} strokeWidth={1.3}/></g>
          <Shade d="M76 33 Q100 26 114 46 Q112 54 104 52 Q96 44 79 50Z" dx={2} dy={3}/>
          <path d="M76 33 Q100 26 114 46 Q112 54 104 52 Q96 44 79 50Z" fill={ink.vermilion} stroke={ink.pencil} strokeWidth={1.5} strokeLinejoin="round"/>
          <path d="M83 35 Q98 31 108 42" stroke="#E08A6E" strokeWidth={1.6} fill="none"/>
        </g>
        {moustache&&<g className="m-moustache" data-part="moustache"><path d="M70 57 q8 7 16 -1 q4 -5 9 1 q5 -6 10 0 q8 8 16 -1 q-2 14 -17 9 q-6 4 -11 0 q-13 7 -23 -8Z" fill="#3A2E2B" stroke={ink.pencil} strokeWidth={1}/><path d="M93 56 l5 1 -1 5 -5 -1Z" fill="#E2BE86"/></g>}
      </g>
    </g>
  </g>;
});

/** Chikki: compact triangular mouse, one folded ear, graphite-smudged paws, a tool apron with two slots. Local box 110×110, facing right. */
export const Chikki=memo(function Chikki({look="child",mouth="closed",talking=false,holding=null,flip=false,pose="idle",ruler=true}:{look?:Look;mouth?:Mouth;talking?:boolean;holding?:1|2|5|null;flip?:boolean;pose?:Pose;ruler?:boolean}){
  const eye=flip?flipLook(look):look;
  return <g className={`cast chikki pose-${pose} mouth-${mouth}${talking?" talking":""}`}>
    <path className="c-tail" data-part="tail" d="M20 97 Q-5 101 3 80 Q6 72 13 75" stroke="#8E869F" strokeWidth={3.2} fill="none" strokeLinecap="round"/>
    <g className="c-body" data-part="body" style={{transformOrigin:"55px 104px"}}>
      <path className="c-ear2" data-part="ear-folded" d="M70 58 L85 37 L89 62Z" fill="#9E96B4" stroke={ink.pencil} strokeWidth={1.3} strokeLinejoin="round"/>
      <path d="M81 45 L87 60" stroke={ink.pencil} strokeWidth={.8} opacity={.6}/>
      <Shade d="M10 103 Q12 70 40 52 Q70 58 102 80 Q104 94 92 104Z"/>
      <path d="M10 103 Q12 70 40 52 L60 104Z" fill="#CFC8DD"/>
      <path d="M40 52 Q70 58 102 80 Q104 94 92 104 L60 104Z" fill="#ADA5C2"/>
      <path d="M10 103 Q12 70 40 52 Q70 58 102 80 Q104 94 92 104Z" fill="none" stroke={ink.pencil} strokeWidth={1.6} strokeLinejoin="round"/>
      <path d="M40 52 L60 104" stroke="#8E869F" strokeWidth={.9}/>
      <g className="c-ear" data-part="ear" style={{transformOrigin:"62px 56px"}}><path d="M54 58 Q44 36 60 32 Q76 30 72 54Z" fill="#CFC8DD" stroke={ink.pencil} strokeWidth={1.4}/><path d="M57 55 Q51 40 60 38 Q68 37 67 52Z" fill="#E6A9A6"/></g>
      <Eye cx={83} cy={70} r={4.8} look={eye} lid="#ADA5C2"/>
      <circle cx={103} cy={81} r={3.6} fill="#D9837E" stroke={ink.pencil} strokeWidth={1}/>
      <path d="M98 85 l14 -4 M98 87 l15 2" stroke={ink.pencil} strokeWidth={.8} opacity={.6}/>
      <g className="c-mouth" data-part="mouth">
        <path className="mouth-pose m-closed" d="M89 92 q4 2.5 8 0" stroke={ink.pencil} strokeWidth={1.3} fill="none" strokeLinecap="round"/>
        <path className="mouth-pose m-open" d="M89 91 q4 7 8 0Z" fill="#5B1E18" stroke={ink.pencil} strokeWidth={1}/>
        <circle className="mouth-pose m-round" cx={93} cy={92.5} r={2.6} fill="#5B1E18"/>
      </g>
      <g className="c-apron" data-part="apron">
        {ruler&&<g className="c-ruler" data-part="ruler"><path d="M67 88 L69 69 L75 69.6 L73 88.6Z" fill="#E3C36E" stroke={ink.pencil} strokeWidth={1}/><path d="M69.6 73 h3 M69.4 77 h2 M69.2 81 h3" stroke={ink.pencil} strokeWidth={.7}/></g>}
        <path d="M55 86 L53 73 L57 71.5 L59.5 86Z" fill={ink.brass} stroke={ink.pencil} strokeWidth={.9}/>
        <Shade d="M50 74 L80 80 L77 102 L47 100Z" dx={2} dy={2}/>
        <path d="M50 74 L80 80 L77 102 L47 100Z" fill="#3C7A6A" stroke={ink.pencil} strokeWidth={1.3}/>
        <path d="M52.5 86 l9 1.6 M65.5 88 l9 1.6" stroke={ink.cream} strokeWidth={1.5} strokeLinecap="round"/>
      </g>
      {holding&&<g className="c-held" data-part="held-coin" transform="translate(70 86) scale(.62)"><CoinFace value={holding}/></g>}
      <g data-part="paws">
        <ellipse cx={84} cy={101} rx={5.4} ry={3.4} fill="#DCD5E6" stroke={ink.pencil} strokeWidth={1.1}/>
        <ellipse cx={95} cy={102} rx={5.4} ry={3.4} fill="#DCD5E6" stroke={ink.pencil} strokeWidth={1.1}/>
        <path d="M80 100 q3 -2 6 0 q-2 2.6 -6 0Z M92 101 q3 -1.6 5 .4 q-2.4 2 -5 -.4Z" fill="#56555B" opacity={.5}/>
      </g>
    </g>
  </g>;
});

/** Tinku: a dented tea tin (dent always on his left), off-centre lid, handle that swings a beat late. Never speaks. Local box 72×88. */
export type TinkuBeat="none"|"bell"|"thunder"|"tilt"|"bow";
export const Tinku=memo(function Tinku({beat="none",look="child"}:{beat?:TinkuBeat;look?:Look}){
  return <g className={`cast tinku beat-${beat}`}>
    <g className="t-body" data-part="body" style={{transformOrigin:"36px 86px"}}>
      <path className="t-handle" data-part="handle" d="M8 28 Q36 -8 64 28" stroke={ink.pencil} strokeWidth={2.4} fill="none" strokeLinecap="round" style={{transformOrigin:"36px 27px"}}/>
      <Shade d="M9 26 L63 26 L61 80 Q36 88 11 80 L13 58 Q20 52 12 46Z"/>
      <path d="M9 26 L63 26 L61 80 Q36 88 11 80 L13 58 Q20 52 12 46Z" fill="#A9BAB5"/>
      <path d="M45 26 L63 26 L61 80 Q53 84 45 85.5Z" fill="#8FA29C"/>
      <path d="M11 40 L62 40 L61.5 61 L13 61 Q18.5 54 11.6 47Z" fill={ink.brass}/>
      <path d="M9 26 L63 26 L61 80 Q36 88 11 80 L13 58 Q20 52 12 46Z" fill="none" stroke={ink.pencil} strokeWidth={1.6} strokeLinejoin="round"/>
      <path d="M25 26 L24 85" stroke={ink.pencil} strokeWidth={.8} opacity={.5}/>
      <path d="M14.5 48 Q19 52.5 14.5 57" stroke="#F4F7F2" strokeWidth={1} fill="none"/>
      <path d="M48 56 q5 -9 12 -5 q-3 8 -12 5Z" fill={ink.green}/>
      <Eye cx={27} cy={50} r={3.6} look={look} lid={ink.brass}/>
      <Eye cx={39} cy={50} r={3.6} look={look} lid={ink.brass}/>
      <g className="t-lid" data-part="lid" style={{transformOrigin:"9px 25px"}}>
        <path d="M8 26 Q10 15 41 16.5 Q71 18 70 25 Q66 31.5 38 30.5 Q10 30 8 26Z" fill="#C3D0CB" stroke={ink.pencil} strokeWidth={1.5}/>
        <path d="M37 17 q0 -6 5 -6 q4.5 0 4.5 6" fill={ink.brass} stroke={ink.pencil} strokeWidth={1}/>
      </g>
    </g>
  </g>;
});

/** Places a cast member's local drawing on a stage. `w`/`h` set the drawn size; flip mirrors it. */
export function Place({x,y,w,h,vw,vh,flip=false,className,children}:{x:number;y:number;w:number;h:number;vw:number;vh:number;flip?:boolean;className?:string;children:React.ReactNode}){
  return <g className={className} style={{transform:`translate(${x}px,${y}px)`}}>
    <svg width={w} height={h} viewBox={`0 0 ${vw} ${vh}`} overflow="visible">{flip?<g transform={`translate(${vw} 0) scale(-1 1)`}>{children}</g>:children}</svg>
  </g>;
}
