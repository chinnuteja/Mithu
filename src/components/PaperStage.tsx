import {MithuDoodle} from "./MithuDoodle";
import {amountGiven,coins,type Stall} from "@/lib/stall";

export function Mouse({x,y,walking=false}:{x:number;y:number;walking?:boolean}){
  return <g transform={`translate(${x} ${y})`}><g className={walking?"mouse walk":"mouse"}>
    <path d="M19 62 Q-12 72 -18 48 Q-22 33 -31 39" fill="none" stroke="#b76c71" strokeWidth="4"/>
    <path d="M9 64 Q-1 48 15 35 L27 21 Q38 8 50 25 L72 47 53 56 51 69Z" fill="#b0aaca"/>
    <path d="M21 29 Q7 2 24 3 Q38 1 39 28" fill="#cfb4c0"/><path d="M23 21 Q18 9 24 10 Q31 8 34 22" fill="#e7a6a2"/>
    <path d="M15 45 L35 48 44 67 10 65Z" fill="#4e8d88"/><path d="M15 48 L31 53 29 60 17 58Z" fill="#e8b95b"/>
    <circle cx="49" cy="36" r="2.8" fill="#332e32"/><circle cx="70" cy="47" r="3" fill="#8a4444"/>
    <path d="M53 46 l17 -6 m-15 10 19 2 M15 68 l-5 4 m33 -3 7 3" fill="none"/></g></g>;
}
export function Tin({x,y}:{x:number;y:number}){
  return <g transform={`translate(${x} ${y}) rotate(-7)`}><path d="M0 4 Q17 -2 35 3 L33 18 28 22 33 27 32 45 Q16 52 2 43Z" fill="#9eafaa"/><ellipse cx="17" cy="4" rx="18" ry="5" fill="#d6d3ba"/><path d="M4 34 q15 5 23 1 M22 8 l-2 9 5 4" fill="none"/><path d="M6 12 l3 18" stroke="#ebeee1"/></g>;
}
function Bird({x,y,shop=false}:{x:number;y:number;shop?:boolean}){
  return <g transform={`translate(${x} ${y})`}><svg width="144" height="155" viewBox="0 0 260 300"><MithuDoodle mood="idle" perch={false}/></svg>{shop && <g transform="translate(103 48) rotate(9)"><path d="M-16 4 q7 -14 15 -4 q6 -9 16 -1 l6 -2 q-3 12 -20 8 q-9 5 -17 -1" fill="#3c332d"/><path d="M-4 -6 l9 1 -1 8 -9 -1Z" fill="#deb574" opacity=".8"/></g>}</g>;
}
const ink={stroke:"#403a32",strokeWidth:2.4,strokeLinejoin:"round" as const,strokeLinecap:"round" as const};
function Guava({x,y}:{x:number;y:number}){
  return <g transform={`translate(${x} ${y})`}><path d="M0 -8 q-18 -11 -21 7 q-2 18 15 20 q18 1 22 -13 q2 -14 -10 -14Z" fill="#abb75b"/><path d="M-1 -8 q-2 -12 11 -13 q0 9 -9 12" fill="#558755"/><path d="M-14 -1 l-1 7 m6 -6 -1 9" stroke="#728648"/></g>;
}
export function ShopArt({shop,note,leave}:{shop:Stall;note?:boolean;leave?:boolean}){
  const swapped=shop.seller==="Chikki";
  return <svg className="scene-art" viewBox="0 0 700 275" role="img" aria-label={`Guava Shop. Price ₹${shop.price}, paid ₹${shop.paid}, ₹${amountGiven(shop)} in change. Seller: ${shop.seller}.`}>
    <g {...ink}><path d="M14 249 Q341 244 682 250" fill="none" stroke="#ad9676"/>
    <path d="M77 45 L82 224 M306 41 L309 217" stroke="#9e754d" strokeWidth="8"/>
    <path d="M62 24 L301 20 331 54 46 59Z" fill="#d56f52"/>
    {[0,1,2,3,4,5,6].map(i=><path key={i} d={`M${62+i*34} 24 l18 0 10 32 -23 1Z`} fill="#f7d69d" stroke="none"/>)}
    <path d="M47 57 q9 15 23 0 q10 14 22 0 q12 14 23 0 q12 13 23 0 q12 13 23 0 q12 12 24 0 q12 14 24 0 q12 13 23 0 q12 13 23 0 q12 13 23 0 q15 14 24 0 q18 12 29 -3" fill="#c65e4b"/>
    {shop.seller==="You"?<g><path d="M133 153 l-3 -29 q0 -11 7 -7 l5 9 -2 -39 q4 -7 8 -1 l4 33 0 -48 q4 -8 9 -1 l2 46 4 -32 q5 -6 7 1 l-1 39 6 -19 q5 -4 7 3 l-7 44Z" fill="#c9986c"/><text x="196" y="104" className="svg-small">You!</text></g>:<Bird x={swapped?450:107} y={swapped?90:40} shop={!swapped}/>}
    <Mouse x={swapped?162:495} y={swapped?95:148} walking={!swapped && leave}/>
    <path d="M65 163 L320 159 317 237 71 242Z" fill="#cb9a63"/><path d="M69 183 l244 -5 M74 221 l236 -6" stroke="#b58451"/>
    {[80,113,148,185].map((x,i)=><Guava key={x} x={x+12} y={146-i%2*4}/>)}
    <path d="M218 136 l65 -3 3 36 -70 3Z" fill="#ffda7b"/><text x="250" y="160" className="svg-hand" textAnchor="middle">₹{shop.price}</text>
    <g className={note?"note offering":"note"}><path d="M365 80 l73 -9 4 34 -73 9Z" fill="#c3cba3"/><text x="404" y="101" textAnchor="middle" className="svg-hand">₹{shop.paid}</text></g>
    <Tin x={23} y={200}/><path d="M339 226 q19 -7 31 -2 l31 0 q15 -8 28 0 q-12 17 -35 17 l-52 -2Z" fill="#c58664"/>
    {coins.map((c,category)=>Array.from({length:10},(_,i)=>{
      const inHand=i>=shop.till[c], pos=shop.purse.reduce<number[]>((out,v,idx)=>v===c?[...out,idx]:out,[])[9-i]??0;
      const x=inHand?351+(pos%9)*14:92+category*48, y=inHand?217-Math.floor(pos/9)*12:207-i*1.2;
      return <g key={c+"-"+i} className="moving-coin" style={{transform:`translate(${x}px,${y}px)`}}><circle r="13" fill={["#dfb875","#c1c8bc","#e7c45c"][category]}/><circle r="10" fill="none" strokeDasharray="2 3" strokeWidth="1"/><text className="coin-digit" textAnchor="middle" y="5">{c}</text></g>;
    }))}
    <text x="512" y="242" className="svg-small">{swapped?"Mithu":"Chikki"} · customer</text><text x="112" y="266" className="svg-small">{shop.seller} · till</text></g></svg>;
}
export function WaterArt({cold,warm,labels}:{cold:boolean;warm:boolean;labels:Partial<Record<"vapour"|"cooling"|"droplets",string>>}){
  return <svg className="scene-art" viewBox="0 0 700 275" aria-label={`Cold spoon ${cold?"has droplets":"off stage"}, warm spoon ${warm?"is dry":"off stage"}`} role="img"><g {...ink}>
    <path d="M17 230 Q346 225 677 230" stroke="#a78f6c" fill="none"/>
    <text x="30" y="29" className="svg-small">Same humid air · same time</text><Bird x={-2} y={55}/><Mouse x={566} y={141}/><Tin x={638} y={183}/>
    <path d="M157 71 l36 -1 2 14 q12 6 12 22 l3 92 q-23 12 -65 2 l1 -94 q0 -15 12 -20Z" fill="#a0b6b7"/>
    <path d="M155 58 l40 -1 1 15 -42 1Z" fill="#4e7778"/><path d="M155 104 l-1 81 m40 -87 2 77" stroke="#dbe3d8" strokeWidth="5"/>
    <path d="M102 177 l127 -9 4 47 -126 7Z" fill="#f4cf70"/><path d="M199 171 l30 -3 4 25 q-19 1 -34 -22" fill="#98b8ae"/><text className="svg-hand" x="126" y="205">रंगमंच</text>
    {[{on:warm,x:285,c:false},{on:cold,x:432,c:true}].map(({on,x,c})=><g key={x} opacity={on?1:.4} strokeDasharray={on?undefined:"5 5"} transform={`translate(${x} 83)`}>
      <path d="M18 59 Q1 47 8 20 Q13 -4 30 3 Q47 8 43 32 Q41 51 29 61 L59 117 Q60 128 51 126Z" fill={on?(c?"#a5c4d1":"#d8bda1"):"none"}/>
      {on&&c&&[0,1,2,3].map((v)=><path key={v} d={`M${13+v%2*15} ${17+Math.floor(v/2)*15} q-7 9 0 11 q8 0 0 -11Z`} fill="#6eafc4" stroke="#477b92" strokeWidth="1.8"/>)}
      <text x="24" y="157" textAnchor="middle" className="svg-small">{c?"cold":"warm"}</text></g>)}
    </g>{Object.entries(labels).map(([k,v],i)=><g key={k}><path d={`M${252+i*126} 51 q8 9 18 12`} fill="none" stroke="#6b887c" strokeDasharray="3 2"/><text className="idea-word" x={228+i*128} y={44+i%2*9}>{v.length>17?v.slice(0,16)+"…":v}</text><title>{v}</title></g>)}</svg>;
}
export function MarqueeArt(){return <svg className="marquee-art" viewBox="0 0 350 145" aria-hidden="true"><g {...ink}><path d="M14 5 L326 8 333 115 13 117Z" fill="#546f67"/><path d="M17 9 L168 9 Q142 64 19 104Z M324 9 L181 10 Q209 57 330 98Z" fill="#c57562"/><path d="M45 11 q15 41 -17 71 m51 -71 q-1 39 -46 61 M293 12 q-7 33 27 64" fill="none" stroke="#a15648"/><Bird x={109} y={18}/><path d="M22 86 q70 -10 137 -16 l-2 46 -137 2Z M178 71 q70 4 149 15 l1 32 -150 -4Z" fill="#ab6259"/><path d="M165 111 l-6 27 18 -15 1 -12" fill="#5eab78"/><Tin x={282} y={93}/></g></svg>}

