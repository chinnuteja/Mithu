/** Shared cut-paper pieces for the Thread-Pull Theatre. Everything here is static and drawn once. */
export const ink = {
  cream: "#FFF2D3", green: "#28594E", vermilion: "#B74836", pencil: "#302F2A", brass: "#D9AA46",
  wood: "#B98450", woodDark: "#8A5A33", woodLight: "#D7A46B",
};
/** Pre-drawn offset shadow: the same outline shifted down-right (lamp is top-left). No blur filters. */
export function Shade({d,dx=3,dy=4,o=0.2}:{d:string;dx?:number;dy?:number;o?:number}){
  return <path d={d} transform={`translate(${dx} ${dy})`} fill={ink.pencil} opacity={o}/>;
}
/** A cut-paper shape with its own offset shadow and a pencil edge. */
export function Cut({d,fill,shadow=true,stroke=true,dx,dy,o,className}:{d:string;fill:string;shadow?:boolean;stroke?:boolean;dx?:number;dy?:number;o?:number;className?:string}){
  return <g className={className}>{shadow&&<Shade d={d} dx={dx} dy={dy} o={o}/>}<path d={d} fill={fill} stroke={stroke?ink.pencil:"none"} strokeWidth={stroke?1.6:0} strokeLinejoin="round"/></g>;
}
/** Brass paper-fastener pin. */
export function Pin({x,y,r=4.5}:{x:number;y:number;r?:number}){
  return <g aria-hidden="true"><circle cx={x+1} cy={y+1.4} r={r} fill={ink.pencil} opacity={.3}/><circle cx={x} cy={y} r={r} fill={ink.brass} stroke="#7A5A1C" strokeWidth={1}/><circle cx={x-r*.35} cy={y-r*.35} r={r*.32} fill="#F6DF9C"/></g>;
}
/** Masking tape with torn ends. */
export function Tape({x,y,w=34,h=11,r=-6}:{x:number;y:number;w?:number;h?:number;r?:number}){
  return <path aria-hidden="true" transform={`translate(${x} ${y}) rotate(${r})`} d={`M0 1 L3 0 L${w-3} 0.5 L${w} 2 L${w-2} ${h/2} L${w} ${h-1} L${w-4} ${h} L2 ${h-0.5} L0 ${h-2} L2 ${h/2}Z`} fill="#E9D49A" opacity={.78}/>;
}
/** Pencil registration mark: shows it was cut by hand. */
export function Reg({x,y}:{x:number;y:number}){
  return <g aria-hidden="true" stroke={ink.pencil} strokeWidth={0.9} opacity={.45} fill="none"><circle cx={x} cy={y} r={3.2}/><path d={`M${x-6} ${y}h12M${x} ${y-6}v12`}/></g>;
}
/** One paper coin, centred on 0,0. Big readable number. */
export function CoinFace({value,r=19}:{value:1|2|5;r?:number}){
  const face={1:"#EBCB7C",2:"#C9D0C4",5:"#D9AA46"}[value], rim={1:"#A07A2A",2:"#6E7768",5:"#7A5A1C"}[value];
  return <g>
    <ellipse cx={1.5} cy={2.5} rx={r} ry={r*.96} fill={ink.pencil} opacity={.28}/>
    <circle r={r} fill={face} stroke={rim} strokeWidth={1.6}/>
    <circle r={r-4} fill="none" stroke={rim} strokeWidth={1} strokeDasharray="2 2.6" opacity={.8}/>
    <path d={`M${-r*.62} ${-r*.5} A${r*.8} ${r*.8} 0 0 1 ${r*.2} ${-r*.78}`} stroke="#FFF7DC" strokeWidth={2} fill="none" opacity={.7}/>
    <text y={r*.36} textAnchor="middle" className="coin-num" fontSize={r*.95}>₹{value}</text>
  </g>;
}
/** A folded paper currency note. */
export function Note({value,w=64,h=34}:{value:number;w?:number;h?:number}){
  const fill=value===50?"#B7C9A8":"#C9BBD9";
  return <g>
    <path d={`M3 4 L${w+3} 6 L${w+2} ${h+5} L4 ${h+4}Z`} fill={ink.pencil} opacity={.22}/>
    <path d={`M0 0 L${w*.52} 2 L${w} 0 L${w-1} ${h} L${w*.52} ${h+1.5} L1 ${h}Z`} fill={fill} stroke={ink.pencil} strokeWidth={1.4}/>
    <path d={`M${w*.52} 2 L${w*.52} ${h+1.5}`} stroke={ink.pencil} strokeWidth={.8} opacity={.45}/>
    <path d={`M${w*.52} 2 L${w} 0 L${w-1} ${h} L${w*.52} ${h+1.5}Z`} fill={ink.pencil} opacity={.08}/>
    <circle cx={w*.24} cy={h/2} r={h*.26} fill="none" stroke={ink.pencil} strokeWidth={.9} opacity={.5}/>
    <text x={w*.76} y={h*.66} textAnchor="middle" className="note-num" fontSize={h*.5}>₹{value}</text>
  </g>;
}
