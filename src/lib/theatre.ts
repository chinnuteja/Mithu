import guava from "../../content/packs/guava-shop/pack.json";
import spoon from "../../content/packs/magic-spoon/pack.json";
import shared from "@/data/theatreLines.json";
import prompts from "@/data/voicePrompts.json";
import type {SpokenLanguage} from "./voice/languages";
import {packSchema,recipeSchemas,type ChapterPack} from "@/packs/schema";
import {shopRecipe,startShop,type Deal,type Role,type Stall} from "@/engine/shop";
import {experimentRecipe,type ExperimentState,type Setup} from "@/engine/experiment";
import type {DemoCall} from "./types";
import type {Scene} from "./propBox";
import {allPacks,chapterPacks} from "@/packs/library";
import type {ShowId} from "@/packs/ids";

export const packs:Record<Scene,ChapterPack>={stall:packSchema.parse(guava),water:packSchema.parse(spoon)};
const salesPack=packs.stall, spoonsPack=packs.water;
function readLine(id:string,entry: ChapterPack["lines"][string]){
  const {hi,kn,en}=entry.translations;
  return {id,voice:entry.speaker,hi:hi?.text??"",english:en?.text??"",en:en?.text??"",
    say:hi?.ttsText??kn?.ttsText??"",audio:hi?.audio??kn?.audio,durationMs:entry.durationMs};
}
const library=new Map<string,Pick<ReturnType<typeof readLine>,"id"|"voice"|"hi"|"en"|"say"|"audio">>([
  ...shared.map(l=>[l.id,{...l,voice:l.voice as ChapterPack["lines"][string]["speaker"],audio:"/theatre/"+l.id+".mp3"}] as const),
  ...Object.values(packs).flatMap(p=>Object.entries(p.lines).map(([id,l])=>[id,readLine(id,l)] as const)),
]);
export function line(id:string){
  const entry=library.get(id);
  if(!entry)throw new Error("Unknown theatre line "+id);
  return entry;
}
export const showCards={
  stall:showCard(salesPack),water:showCard(spoonsPack),
};
export const allShowCards=Object.fromEntries(Object.entries(allPacks).map(([id,pack])=>[id,showCard(pack)])) as Record<ShowId,ReturnType<typeof showCard>>;
function showCard(pack:ChapterPack){
  return {title:pack.title,tagline:pack.tagline,subject:`Class ${pack.class} · ${pack.subject}`,
    book:`${pack.book} – ${pack.chapter.title}`,chapter:pack.chapter,url:pack.chapter.link};
}
function makeCall(scene:Scene):DemoCall {
  const pack=packs[scene];
  const turns=pack.watch.steps.map(({line:id})=>{
    const l=readLine(id,pack.lines[id]);
    return {id,durationMs:l.durationMs,audioDurationMs:l.durationMs,audioSrc:l.audio,speaker:l.voice==="child"?"child" as const:"mithu" as const,hinglish:l.hi,english:l.en,effect:"none" as const,featherUpdates:[]};
  });
  const {targetMs,gapMs:padding}=pack.watch;
  const gapMs=targetMs?Math.max(padding,Math.round((targetMs-turns.reduce((n,t)=>n+t.durationMs,0))/(turns.length-1))):padding;
  return {id:scene,chapterId:scene,gapMs,skipToTurnId:turns[0].id,openingNote:"",ideas:[],turns};
}
export const calls={stall:makeCall("stall"),water:makeCall("water")};
export const scripts={stall:salesPack.watch.steps.map(s=>({...s,id:s.line})),water:spoonsPack.watch.steps.map(s=>({...s,id:s.line}))};

export function defaultShop(pack:ChapterPack,deal:Deal,role:Role,seed?:number,level:"intro"|"practice"|"challenge"="challenge"):Stall {
  if(pack.recipe.id!=="shop")return startShop({deal:"ordinary",seller:role,price:13,paid:20,stock:10});
  const base={...pack.recipe.config,seller:role};
  if(deal==="small"){
    const guided=recipeSchemas.shop.config.parse(pack.help.config);
    const independent=seed===undefined?undefined:base.examples?.find(example=>
      example.paid-example.price<=5&&(example.price!==guided.price||example.paid!==guided.paid));
    return startShop({...guided,...independent,seller:role});
  }
  if(deal==="fifty")return startShop({...base,deal,paid:50});
  return startShop(seed===undefined?base:shopRecipe.variants(base,seed,level));
}
export function defaultExperiment(pack:ChapterPack,seed?:number,level:"intro"|"practice"|"challenge"="challenge"){
  const config=pack.recipe.id==="experiment"?pack.recipe.config:{air:"humid room",wetSetup:"cold" as const,observeMs:600};
  return experimentRecipe.start(seed===undefined?config:experimentRecipe.variants(config,seed,level));
}
/** In the original show, the animated reveal is the observation interval. */
export function placeForShow(state:ExperimentState,setup:Setup){
  const placed=experimentRecipe.apply(state,{action:"place",setup}).state;
  return experimentRecipe.apply(placed,{action:"wait",setup,ms:state.config.observeMs}).state;
}
function shopFrames(pack:ChapterPack){
  let state=defaultShop(pack,"ordinary","Mithu");
  return pack.watch.steps.map(step=>{
    for(const a of step.moves)state=shopRecipe.apply(state,recipeSchemas.shop.action.parse(a)).state;
    return state;
  });
}
function spoonFrames(pack:ChapterPack){
  let state=defaultExperiment(pack);
  return pack.watch.steps.map(step=>{
    for(const a of step.moves)state=experimentRecipe.apply(state,recipeSchemas.experiment.action.parse(a)).state;
    return state;
  });
}
const shopWatch=shopFrames(salesPack),spoonWatch=spoonFrames(spoonsPack);
export function shopFrame(index:number){return shopWatch[index]??defaultShop(salesPack,"ordinary","Mithu");}
export function experimentFrame(index:number){return spoonWatch[index]??defaultExperiment(spoonsPack);}
const localisedLibrary:Record<string,ChapterPack["lines"][string]>={...prompts as Record<string,ChapterPack["lines"][string]>,...salesPack.lines,...spoonsPack.lines,...Object.assign({},...Object.values(chapterPacks).map(pack=>pack.lines))};

export function spokenLine(id:string,language:SpokenLanguage){
  const entry=localisedLibrary[id];
  if(!entry) return line(id);
  const english=entry.translations.en;
  const preferred=entry.translations[language];
  const chosen=preferred??english??entry.translations.hi??entry.translations.kn;
  const primary=chosen?.text??"";
  return {id,voice:entry.speaker,hi:primary,en:english?.text===primary?"":english?.text??"",
    say:chosen?.ttsText??primary,audio:chosen?.audio??english?.audio,durationMs:chosen?.durationMs??entry.durationMs};
}
export function lineAudio(id:string,language?:SpokenLanguage){
  return language?spokenLine(id,language).audio:line(id).audio;
}
export function callFor(scene:Scene,language:SpokenLanguage):DemoCall{
  if(language==="hi")return calls[scene];
  return {...calls[scene],turns:calls[scene].turns.map(turn=>{
    const clip=spokenLine(turn.id,language);
    return {...turn,hinglish:clip.hi,english:clip.en,audioSrc:clip.audio,
      durationMs:"durationMs" in clip?clip.durationMs:turn.durationMs,
      audioDurationMs:"durationMs" in clip?clip.durationMs:turn.audioDurationMs};
  })};
}
