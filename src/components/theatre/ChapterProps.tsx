import {Mithu,Chikki,Place,Tinku} from "./Cast";
import {Cut,Pin,ink} from "./paper";
import {StageSvg} from "./Stage";
import {openPack} from "@/packs/check";
import type {ChapterPack} from "@/packs/schema";

type RecipeId=ChapterPack["recipe"]["id"];
type PaperState=ReturnType<ReturnType<typeof openPack>["state"]>;

export function ChapterDrawing({recipe}:{recipe:RecipeId}){
  if(recipe==="sorter")return <g>
    <Cut d="M19 40L79 37L73 84H27Z" fill="#679888"/><Cut d="M15 32L84 30L82 43L15 43Z" fill="#95aa68"/>
    <path d="M29 54V75M34 52V67" fill="none" stroke="#ead0a4" strokeWidth="2" strokeLinecap="round"/>
    <Cut d="M42 31Q29 17 41 14Q54 31 69 12Q76 24 60 32Z" fill="#ddbc51"/><Pin x={71} y={37} r={3}/>
  </g>;
  if(recipe==="journey")return <g>
    <Cut d="M9 25L86 18L90 82L16 87Z" fill="#e6cf97"/>
    <path d="M35 23L41 84M60 21L66 84M11 47L88 42M13 65L89 62" stroke="#a28c69" strokeWidth="1"/>
    <path d="M23 73H47V51H70V31" fill="none" stroke="#ae553b" strokeWidth="4" strokeLinecap="round"/>
    <path d="M74 35V21L88 24L74 30" fill="#ba5640" stroke="#332d28" strokeWidth="1.3"/>
    <Pin x={15} y={26} r={3}/>
  </g>;
  if(recipe==="judge")return <g>
    <Cut d="M16 29L84 23L87 83L14 84Z" fill="#e3bb72"/>
    <path d="M50 35V71M24 46L76 40M29 45L21 61H39ZM70 41L61 57H79ZM40 71H61" fill="#a4b68b" stroke={ink.pencil} strokeWidth="2" strokeLinejoin="round"/>
    <path d="M24 33L39 31" stroke="#ffe4b5" strokeWidth="2" strokeLinecap="round"/><Pin x={79} y={28} r={3}/>
  </g>;
  return <g>
    <Cut d="M16 54L39 19L62 51L42 80Z" fill="#c87352"/>
    <path d="M39 24L42 75M20 54L58 51M42 79Q57 88 64 72" fill="none" stroke={ink.pencil} strokeWidth="1.6"/>
    <Cut d="M61 45L87 44L87 71Q75 80 62 72Z" fill="#66998c"/>
    <ellipse cx="74" cy="45" rx="13" ry="5" fill="#efd9a9" stroke={ink.pencil} strokeWidth="1.4"/>
    <path d="M66 54L68 68" stroke="#c8dcae" strokeWidth="2" strokeLinecap="round"/><Pin x={38} y={31} r={3}/>
  </g>;
}

const label=(value:string)=>value.replaceAll("-"," ");
function Ticket({x,y,width,text}:{x:number;y:number;width:number;text:string}){
  return <g transform={`translate(${x} ${y})`}>
    <Cut d={`M1 3L${width} 0L${width-2} 32L3 34Z`} fill="#f8e5b3"/>
    <Pin x={width-6} y={7} r={3}/>
    <text x={width/2} y={22} textAnchor="middle" className="svg-hand" fontSize="12">{text}</text>
  </g>;
}

export function ChapterSet({pack,state,acting=false,speaker}:{pack:ChapterPack;state:PaperState;acting?:boolean;speaker?:"mithu"|"chikki"}){
  const names=pack.interactive?.labels??{};
  const named=(key:string)=>names[key]??label(key);
  const map="point" in state;
  return <div className={"tt-stage chapter-stage "+pack.recipe.id}>
    <StageSvg h={map?414:430} label={pack.title}>
      {map?<g transform="translate(47 76)">
        <Cut d="M-15 -9L275 -14L272 220L-14 223Z" fill="#ead19a"/>
        <Pin x={-5} y={-1} r={4}/><Pin x={262} y={-3} r={4}/>
        {Array.from({length:state.config.width*state.config.height},(_,i)=>{
          const x=i%state.config.width,y=Math.floor(i/state.config.width);
          const w=260/state.config.width,h=204/state.config.height;
          const wall=state.config.walls.some(([a,b])=>a===x&&b===y);
          const target=state.config.target[0]===x&&state.config.target[1]===y;
          const here=state.point[0]===x&&state.point[1]===y;
          return <g key={i} transform={`translate(${x*w} ${y*h})`}>
            <rect width={w} height={h} fill={wall?"#8d9b77":i%2?"#f5e3b0":"#efdaa2"} stroke="#8a7556" strokeWidth=".7"/>
            {wall&&<path d={`M${w*.16} ${h*.83}L${w*.44} ${h*.18}L${w*.8} ${h*.83}Z`} fill="#456c58" stroke={ink.pencil} strokeWidth="1"/>}
            {target&&<path d={`M${w*.7} ${h*.8}v-${h*.6}l${w*.24} ${h*.1}l-${w*.24} ${h*.12}`} fill="#c5654d" stroke={ink.pencil} strokeWidth="2"/>}
            {here&&<Place x={w*.15} y={0} w={h*.87} h={h*.87} vw={110} vh={110}><Chikki pose="idle"/></Place>}
          </g>;
        })}
        <path d="M270 49V22l-6 10m6-10l6 10" stroke={ink.pencil} strokeWidth="2" fill="none"/>
        <text x="270" y="18" textAnchor="middle" className="svg-hand">N</text>
      </g>:<>
        <g transform="translate(125 60) scale(1.13)"><ChapterDrawing recipe={pack.recipe.id}/></g>
        {Object.hasOwn(state,"placed")&&"placed" in state&&"groups" in state.config&&state.config.groups.slice(0,3).map((group,i)=><g key={group}>
          <Cut d={`M${40+i*102} 241h75l-7 58h-60Z`} fill={["#8fa46b","#84a5a4","#d5aa66"][i]}/>
          <Ticket x={40+i*102} y={246} width={74} text={named(group)}/>
          <text x={76+i*102} y={291} textAnchor="middle" className="svg-hand">{Object.values(state.placed).filter(v=>v===group).length}</text>
        </g>)}
        {"scene" in state&&<Ticket x={77} y={195} width={205} text={state.scene.lines[state.line]?named(state.scene.lines[state.line].id):"Choose what happens next"}/>}
        {"verdict" in state&&<Ticket x={55} y={199} width={250} text={state.config.cases[state.index]?named(state.config.cases[state.index].id):"Meeting finished"}/>}
      </>}
      {acting&&<Ticket x={98} y={map?289:339} width={119} text="Mithu’s try"/>}
      <Place x={29} y={map?278:189} w={72} h={125} vw={120} vh={210}><Mithu pose={acting?"thinking":"idle"} talking={speaker==="mithu"}/></Place>
      {!map&&<Place x={249} y={182} w={73} h={73} vw={110} vh={110}><Chikki pose="idle" talking={speaker==="chikki"}/></Place>}
      <Place x={259} y={map?293:303} w={49} h={59} vw={72} vh={88}><Tinku beat="none" pose="idle"/></Place>
    </StageSvg>
  </div>;
}
