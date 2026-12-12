import type {ChapterPack} from "./schema.ts";
import type {openPack} from "./check.ts";

type View=ReturnType<ReturnType<typeof openPack>["state"]>;
export type ChapterMove={action:string;[field:string]:unknown};
export type Control={id:string;label:string;move:ChapterMove};

export function moveLabel(pack:ChapterPack,move:ChapterMove){
  const controls=Object.values(pack.interactive?.controls??{});
  const match=controls.find(control=>Object.keys(control.move).every(key=>control.move[key]===move[key]));
  if(match)return match.label;
  if(move.action==="walk")return String(move.direction)+" "+String(move.steps);
  if(move.action==="place")return String(move.item)+" into "+String(move.group);
  return String(move.choice??move.option??move.line??move.reason??move.action);
}

export function controlsFor(pack:ChapterPack,state:View):Control[]{
  const authored=Object.entries(pack.interactive?.controls??{}).map(([id,value])=>({id,...value}));
  if("point" in state){
    const directions=["north","east","south","west"] as const;
    return directions.map(direction=>({id:direction,label:direction[0].toUpperCase()+direction.slice(1),move:{action:"walk",direction,steps:1}}));
  }
  if("scene" in state){
    const beat=state.scene.lines[state.line];
    if(beat){
      const valid=authored.find(c=>c.move.action==="say"&&c.move.line===beat.id&&c.move.speaker===beat.speaker);
      const wrongSpeaker=beat.speaker==="Drum"?"Kite":"Drum";
      return [valid??{id:beat.id,label:beat.speaker+" speaks",move:{action:"say",line:beat.id,speaker:beat.speaker}},
        {id:"other-speaker",label:wrongSpeaker+" says it",move:{action:"say",line:beat.id,speaker:wrongSpeaker}}];
    }
    return authored.filter(c=>c.move.action==="choose"&&typeof c.move.choice==="string"&&Object.hasOwn(state.scene.choices,c.move.choice));
  }
  if("verdict" in state){
    if(!state.heard)return authored.filter(c=>c.move.action==="hear");
    return authored.filter(c=>c.move.action==="decide"||state.verdict&&c.move.action==="reason");
  }
  if("placed" in state)return authored.filter(c=>!Object.hasOwn(state.placed,String(c.move.item)));
  return authored;
}
