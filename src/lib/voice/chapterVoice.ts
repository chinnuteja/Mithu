import {chapterPacks} from "../../packs/library.ts";
import {isChapterId,type ShowId} from "../../packs/ids.ts";
import type {ChapterMove} from "../../packs/chapterMoves.ts";
import {readNumbers} from "./numbers.ts";

const phrase=(text:string,words:string)=>(" "+text+" ").includes(" "+words.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}'₹\s]/gu," ").trim()+" ");

export function chapterNamed(text:string){
  for(const [id,pack] of Object.entries(chapterPacks)){
    if([pack.title,...pack.interactive?.aliases??[]].some(alias=>phrase(text,alias)))return id as keyof typeof chapterPacks;
  }
}

const directionNames={
  north:["north","up","uttar","उत्तर","ಉತ್ತರಕ್ಕೆ","ಉತ್ತರ"],
  east:["east","right","purab","पूरब","ಪೂರ್ವಕ್ಕೆ","ಪೂರ್ವ"],
  south:["south","down","dakshin","दक्षिण","ದಕ್ಷಿಣಕ್ಕೆ","ದಕ್ಷಿಣ"],
  west:["west","left","paschim","पश्चिम","ಪಶ್ಚಿಮಕ್ಕೆ","ಪಶ್ಚಿಮ"],
};
const sortingItems={
  peel:["banana peel","peel","chhilka","छिलका","ಸಿಪ್ಪೆ"],
  paper:["clean paper","paper","kagaz","कागज़","ಕಾಗದ"],
  jar:["clean jar","jar","bottle","जार","ಬಾಟಲಿ"],
};
const sortingGroups={
  compost:["compost","khaad","खाद","ಗೊಬ್ಬರಕ್ಕೆ"],
  recycle:["recycle","recycling","रीसायकल","ಮರುಸಂಸ್ಕರಣೆಗೆ"],
  reuse:["reuse","use again","again","dobara","इस्तेमाल","ಬಳಸು"],
};
function matched<K extends string>(text:string,lexicon:Record<K,string[]>){
  return (Object.keys(lexicon) as K[]).find(key=>lexicon[key].some(word=>phrase(text,word)));
}

export function chapterMove(text:string,scene:ShowId):ChapterMove|undefined {
  if(!isChapterId(scene))return;
  const pack=chapterPacks[scene];
  if(scene==="maps-and-locations"){
    const direction=matched(text,directionNames),[distance]=readNumbers(text);
    if(direction)return {action:"walk",direction,steps:distance?.value??1};
  }
  for(const hints of Object.values(pack.voiceHints)){
    for(const [key,words] of Object.entries(hints)){
      const control=pack.interactive?.controls[key];
      if(control&&words.some(word=>phrase(text,word)))return control.move;
    }
  }
  if(scene==="taking-charge-of-waste"){
    const item=matched(text,sortingItems),group=matched(text,sortingGroups);
    if(item&&group)return {action:"place",item,group};
  }
  if(scene==="talking-toys"&&phrase(text,"kite says hello"))return {action:"say",line:"greeting",speaker:"Kite"};
}
