"use client";
import {memo,useCallback,useEffect,useEffectEvent,useLayoutEffect,useMemo,useRef,useState} from "react";
import {useCallTimeline} from "@/lib/useCallTimeline";
import {packs,showCards,callFor,spokenLine,lineAudio,scripts,shopFrame,experimentFrame,defaultExperiment,defaultShop,placeForShow} from "@/lib/theatre";
import {experimentRecipe,type LabelIdea,type Setup} from "@/engine/experiment";
import {planTransfer,shopRecipe,type Move,type Stall} from "@/engine/shop";
import {recipeSchemas} from "@/packs/schema";
import {balanced,amountGiven,changeOwed,countLine,type Coin,type Deal,type Role} from "@/lib/stall";
import {tinku} from "@/lib/sounds";
import {stage,type StageEndReason} from "@/lib/stageSession";
import type {SpokenLanguage} from "@/lib/voice/languages";
import type {Cue} from "@/lib/theatreIntent";
import type {Repair,TurnCue} from "@/lib/voice/router";
import {createLoopBreaker,createMoveIds} from "@/lib/voice/turns";
import {VoiceRepair} from "./VoiceRepair";
import {afterAction,afterMiss,showsRepairPanel} from "@/lib/voice/repairPanel";
import {HelpSteps,type HelpStep} from "./HelpSteps";
import {TeachPrompt} from "./TeachPrompt";
import {compareCups,nextCustomer,slipMoves,thirdCustomer} from "@/lib/secondTry";
import {secondTryLines,type SecondTryLine} from "@/lib/secondTryLines";
import {combineExplanation,focusIdea,isLegacyIdeaId,type Explanation,type LegacyIdeaId,type IdeaId} from "@/lib/explainRubric";
type Estimate={idea:IdeaId;label:Explanation["label"];misconception:Explanation["misconception"]};
import {applyShopInstruction,strongerAction,type ActionEvidence,type Adaptation,type IdeaEvidence,type VisitReceipt} from "@/lib/evidence";
import {misconceptions,rubricFor} from "@/lib/explainRubric";
import type {TurnOutcome,VoiceJournal} from "@/lib/voice/journal";
import mouthCues from "@/data/theatreMouthCues.json";
import type {Scene,Visit} from "@/lib/propBox";
import {TheatreMic,type Heard} from "./TheatreMic";
import {shopReaction,shopReply,shortLine,teachLine,waterReply} from "@/lib/storyFlow";
import durations from "@/data/theatreDurations.json";
import {ShopSet,SpoonSet,type Beat,type Moods,type Speaker} from "./theatre/Sets";
import {Face} from "./theatre/Screens";
import {turnCue,type MicState,type TurnCueView} from "@/lib/turnCue";

type Mode="watch"|"direct"|"play";
type Idea=LabelIdea;
type SecondTry={kind:"shop";done:boolean}|{kind:"cups";result?:{wet:Setup;correct:boolean}};
/** The flagship story arc. Round 1 the child plays, 2 Mithu asks the child, 3 Mithu tries alone and slips.
 *  Phases other than play are Mithu's or Chikki's beats; child moves wait until play. step guards late continuations. */
type StoryPhase="play"|"celebrate"|"teach"|"listen"|"reply"|"slip"|"finale";
type Story={round:1|2|3;phase:StoryPhase};
type Banner={title:string;sub?:string;finale?:boolean};
const lengths:Record<string,number>=durations;
type Caption={id?:string;hi:string;en:string;who:string};
const envelopes: Record<string, string> = mouthCues.clips;
const caption=(id:string,language:SpokenLanguage):Caption=>{const l=spokenLine(id,language);return {id,hi:l.hi,en:l.en,who:l.voice};};
function shopCaption(language:SpokenLanguage,lines:Record<SpokenLanguage,string>){
  return {hi:lines[language],en:language==="en"?"":lines.en};
}
function numberClips(n:number){return n<=20||n%10===0?["number-"+n]:["number-"+(n-n%10),"number-"+(n%10)];}
const modes=[
  {id:"watch",label:"Just watch",note:"Mithu and friends do it"},
  {id:"direct",label:"I’ll do it",note:"You move the props"},
  {id:"play",label:"Free play",note:"Try anything"},
  {id:"help",label:"Help me",note:"Make it easier"},
  {id:"why",label:"Why?",note:"Hear why it works"},
] as const;
const speakers:Record<string,string>={child:"Kid",director:"You",mithu:"Mithu",chikki:"Chikki"};

/** The paper chit pinned under the stage. Memoised: it only changes when the line changes. */
const CaptionChit=memo(function CaptionChit({cap,speaking=false,turn}:{cap:Caption;speaking?:boolean;turn?:TurnCueView}){
  return <div className={"caption-chit"+(speaking?" speaking":"")} data-turn={turn?.kind}><span className="chit-pin" aria-hidden="true"/><Face who={cap.who}/><div aria-live="polite"><b>{speakers[cap.who]??cap.who}</b><p>{cap.hi}</p>{cap.en&&<small>{cap.en}</small>}</div>
    {turn&&<p className={"turn-cue "+turn.kind} role="status"><span className="turn-marker" aria-hidden="true"/><b>{turn.text}</b>{turn.detail&&<span> {turn.detail}</span>}</p>}</div>;
});
/** Child-facing questions that replace the chit line while it is the child's move. Sentence shapes only, never answers. */
const prompts={
  shopFirst:{who:"mithu",hi:"How much should I give back?",en:""},
  shopSecond:{who:"mithu",hi:"My turn! A new customer. What change should I give back?",en:""},
  spoonFirst:{who:"mithu",hi:"Which spoon shall we try first?",en:""},
  cups:{who:"mithu",hi:"Which cup will get drops outside?",en:""},
  spoonOther:{who:"mithu",hi:"Now try the other spoon.",en:""},
} satisfies Record<string,Caption>;

export function Show({scene,role,deal,watchFirst,limitMs,live,grading,onClose,variantSeed,language,autoMic,onBack,onSpokenBow,moveIds,journal,adaptation}:{scene:Scene;adaptation?:Adaptation;journal:VoiceJournal;moveIds:ReturnType<typeof createMoveIds>;autoMic:boolean;onBack:()=>void;onSpokenBow:()=>void;language:SpokenLanguage;variantSeed?:number;role:Role;deal:Deal;watchFirst:boolean;limitMs:number;live:boolean;grading:boolean;onClose:(v:Visit,how:StageEndReason,rows:IdeaEvidence[],receipt?:VisitReceipt)=>void}){
  const pack=packs[scene], isShop=pack.recipe.id==="shop";
  const call=useMemo(()=>callFor(scene,language),[scene,language]);
  const player=useCallTimeline(call);
  const intro=pack.presentation.byVariant?.[deal==="fifty"?"fifty":role!=="Mithu"?"role":""]??pack.presentation.intro;
  const [mode,setMode]=useState<Mode>(watchFirst?"watch":"direct");
  const [sheet,setSheet]=useState(false);
  const seed=variantSeed??adaptation?.seed;
  const difficulty=adaptation?.reason==="practice"?"intro":"challenge";
  const [second,setSecond]=useState<SecondTry|null>(null);
  const [animatedShop,setAnimatedShop]=useState<Stall>();
  const [shop,setShop]=useState(()=>defaultShop(pack,deal,role,seed,difficulty));
  const [experiment,setExperiment]=useState(()=>defaultExperiment(pack,seed,difficulty));
  const variedShop=isShop&&(seed!==undefined||deal==="fifty");
  const [actOut,setActOut]=useState(Boolean(adaptation?.misconception));
  const previewCaption:Caption={who:"chikki",...shopCaption(language,{
    hi:`दाम ₹${shop.price}। खरीदार के पास ₹${shop.paid} हैं।`,
    kn:`ಬೆಲೆ ₹${shop.price}. ಕೊಳ್ಳುವವರ ಬಳಿ ₹${shop.paid} ಇದೆ.`,
    en:`Price ₹${shop.price}. The buyer has ₹${shop.paid}.`,
  })};
  const [manual,setManual]=useState<Caption>(()=>variedShop?previewCaption:caption(intro[0],language));
  const [voiceOn,setVoiceOn]=useState(false);
  const [micState,setMicState]=useState<MicState>({status:"off",directions:false,thinking:false});
  const [stamp,setStamp]=useState(false);
  const [take,setTake]=useState(false);
  const [assisted,setAssisted]=useState(watchFirst);
  const [touched,setTouched]=useState(false);
  const [moved,setMoved]=useState(false);
  const [unheard,setUnheard]=useState(false);
  const [repair,setRepair]=useState<Repair|null>(null);
  const [misses,setMisses]=useState(0);
  const [thinking,setThinking]=useState(false);
  const [blockedCoin,setBlockedCoin]=useState<Coin|null>(null);
  const loop=useRef(createLoopBreaker());
  // The story arc runs whenever explanations are not graded by a model (the default venue setup).
  const storyOn=!grading;
  const [arc,setStoryState]=useState<Story>({round:1,phase:"play"});
  const step=useRef(0), storyNow=useRef<Story>(arc);
  function setStory(next:Story){step.current++;storyNow.current=next;setStoryState(next);}
  const [hearKey,setHearKey]=useState(0);
  const [moods,setMoods]=useState<Moods|undefined>();
  const [banner,setBanner]=useState<Banner|null>(null);
  const mistake=useRef(false), teachTries=useRef(0), shortSeen=useRef(""), explained=useRef<Heard|undefined>(undefined);
  const sales=useRef<Stall[]>([]);
  /** Play lines, then continue after a short gap, unless the story moved on (a reset, Stop or a new beat). */
  function sayThen(ids:string[],then:()=>void,gap=600){
    const mine=step.current;
    speak(ids,true,()=>{stage.later(()=>{if(step.current===mine&&!ended.current)then();},gap);});
  }
  function resetStory(){setStory({round:1,phase:"play"});setHearKey(0);setMoods(undefined);setBanner(null);mistake.current=false;teachTries.current=0;shortSeen.current="";}
  const [teach,setTeach]=useState<{idea:LegacyIdeaId;previous?:Explanation;result?:Explanation}|null>(null);
  const receipt=useRef<VisitReceipt|undefined>(undefined);
  const estimates=useRef(new Map<IdeaId,Estimate>());
  const actions=useRef(new Map<IdeaId,ActionEvidence>());
  function record(ideas:IdeaId[],method:ActionEvidence){
    for(const idea of ideas)actions.current.set(idea,strongerAction(actions.current.get(idea),method));
  }
  function results():IdeaEvidence[]{
    return [...new Set([...actions.current.keys(),...estimates.current.keys()])].map(idea=>{
      const estimate=estimates.current.get(idea);
      return {idea,action:actions.current.get(idea),explanation:estimate?.label,misconception:estimate?.misconception??undefined};
    });
  }
  const [help,setHelp]=useState<HelpStep|null>(null);
  const blocked=useRef({idea:"",count:0});
  const [cause,setCause]=useState<{kind:"palm"|"cold"|"warm";n:number}|null>(null);
  const [beat,setBeat]=useState<Beat>({kind:"none",n:0});
  const stageArt = useRef<HTMLDivElement>(null);
  const ended=useRef(false), sound=useRef<HTMLAudioElement|null>(null), soundId=useRef(0);
  // voiceOn follows the clip's own playing/pause events, so the beak moves only while sound plays.
  // A story beat waits for its line. Silencing a line (a new line, the mic opening) still lets the beat continue.
  const pendingDone=useRef<(()=>void)|null>(null);
  function silence(){stageArt.current?.removeAttribute("data-mouth");soundId.current++;if(sound.current){sound.current.onended=null;sound.current.onerror=null;sound.current.pause();sound.current=null;}
    const done=pendingDone.current;pendingDone.current=null;if(done)queueMicrotask(done);}
  const lineCaption=(id:string):Caption=>Object.hasOwn(secondTryLines,id)?{id,who:"mithu",...shopCaption(language,secondTryLines[id as SecondTryLine])}:caption(id,language);
  function speak(ids:string[],followCaptions=false,done?:()=>void){silence();const id=soundId.current;pendingDone.current=done??null;
    function finish(){if(id!==soundId.current)return;const d=pendingDone.current;pendingDone.current=null;d?.();}
    function next(i:number){if(id!==soundId.current || ended.current)return;if(i>=ids.length){finish();return;}if(followCaptions)setManual(lineCaption(ids[i]));const src=Object.hasOwn(secondTryLines,ids[i])?`/theatre/${ids[i]}-${language}.mp3`:lineAudio(ids[i],language);if(!src){next(i+1);return;}const a=stage.clip(new Audio(src));sound.current=a;
      // If a clip cannot play, the show still moves on after the clip's length, with its caption showing.
      let skipped=false;const skip=()=>{if(skipped)return;skipped=true;setVoiceOn(false);stage.later(()=>next(i+1),lengths[ids[i]]??1800);};
      a.onplaying=()=>setVoiceOn(true);a.onpause=()=>setVoiceOn(false);a.onended=()=>{setVoiceOn(false);next(i+1);};a.onerror=skip;void a.play().catch(skip);}next(0);}
  function say(id:string){setManual(caption(id,language));speak([id]);}
  function secondLine(id:SecondTryLine){setManual({id,who:"mithu",...shopCaption(language,secondTryLines[id])});speak([id]);}
  function poke(kind:Beat["kind"]){setBeat(b=>({kind,n:b.n+1}));}
  function notice(kind:"palm"|"cold"|"warm"){setCause(c=>({kind,n:(c?.n??0)+1}));}
  const visit=():Visit=>{
    const change=touched && shop.deal!=="small" && balanced(shop);
    const comparison=touched && experimentRecipe.goal(experiment);
    const evidence:Visit["mode"]=!touched&&assisted?"watched":unheard&&!touched?"unclear":assisted&&touched?"together":change||comparison?"independent":touched?"together":"unclear";
    return {scene,mode:evidence,coins:moved,change,comparison};
  };
  // The one recorder. However the stage ends (Stop, spoken stop, timer, Bow Time, a hidden page,
  // navigation or unmount), endStage runs this, so the visit so far is always saved.
  const hangUp=()=>{player.silence();player.hangUp();};
  /** The receipt carries what a story explanation mentioned (never the words) once a sale or prediction exists. */
  const finalReceipt=():VisitReceipt|undefined=>receipt.current&&explained.current?{...receipt.current,explained:{heard:explained.current.heard,mentions:explained.current.mentions}}:receipt.current;
  const latest=useRef({visit,onClose,silence,hangUp,results,finalReceipt});
  useLayoutEffect(()=>{latest.current={visit,onClose,silence,hangUp,results,finalReceipt};});
  useEffect(()=>{
    ended.current=false;
    let mounted=false;
    queueMicrotask(()=>{mounted=true;});
    const off=stage.onEnd(how=>{if(ended.current)return;ended.current=true;const l=latest.current;l.silence();l.hangUp();if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();l.onClose(l.visit(),how,l.results(),l.finalReceipt());});
    return()=>{if(mounted&&!ended.current)stage.endStage("unmount");off();};
  },[]);
  function close(how:StageEndReason){if(!ended.current)stage.endStage(how);}
  const exit=useEffectEvent((how:StageEndReason)=>close(how));
  useEffect(()=>stage.later(()=>exit("timer"),limitMs),[limitMs]);
  useEffect(()=>{
    const hidden=()=>{if(document.visibilityState==="hidden")exit("hidden");};
    const gone=()=>exit("hidden");
    document.addEventListener("visibilitychange",hidden);window.addEventListener("pagehide",gone);
    return()=>{document.removeEventListener("visibilitychange",hidden);window.removeEventListener("pagehide",gone);};
  },[]);
  const ask=storyOn?(isShop?(role==="Mithu"?["flow-ask-shop"]:[]):["flow-spoon-first"]):[];
  const initial=useEffectEvent(()=>{if(watchFirst)player.play();else if(!variedShop)speak([...intro,...ask],true);else if(ask.length)speak(ask,true);});
  useEffect(()=>{initial()},[]);
  useEffect(()=>{if(mode==="watch"&&player.ended)exit("bow")},[mode,player.ended]);
  const clearCause=useEffectEvent(()=>setCause(null));
  useEffect(()=>{if(cause)return stage.later(clearCause,1600);},[cause]);
  const watching=mode==="watch";
  const index=player.frame.index, script=scripts[scene], entry=script[index];
  const frameShop=useMemo(()=>watching&&isShop?shopFrame(index):shop,[watching,isShop,index,shop]);
  const shownExperiment=watching&&!isShop?experimentFrame(index):experiment;
  const shownWet={warm:!!shownExperiment.setups.warm,cold:!!shownExperiment.setups.cold};
  const shownLabels=shownExperiment.labels;
  const actionMode:ActionEvidence=assisted||mode==="play"?"with help":"alone";
  useEffect(()=>{
    if(!watching)return;
    const observed:IdeaId[]=isShop?(frameShop.purse.length?["move-coin"]:[]):shownWet.warm&&shownWet.cold?["change-temperature","notice-droplets"]:[];
    if(isShop&&balanced(frameShop))observed.push("exact-change");
    if(!isShop&&experimentRecipe.goal(shownExperiment))observed.push("fair-comparison");
    record(observed,"watched");
  },[watching,isShop,frameShop,shownWet.warm,shownWet.cold,shownExperiment]);
  const story=adaptation?.misconception?misconceptions[adaptation.idea][adaptation.misconception]:undefined;
  const demonstration=actOut&&adaptation?.misconception==="return-whole-note"?frameShop.paid:
    actOut&&adaptation?.misconception==="add-price"?frameShop.paid+frameShop.price:0;
  const shownShop=demonstration?(planTransfer(frameShop,"give",demonstration)??[]).reduce((state,action)=>shopRecipe.apply(state,action).state,frameShop):frameShop;
  useEffect(()=>{if(watching&&entry.effect?.sound)tinku(entry.effect.sound);},[entry,watching]);
  // While watching, reactions follow the scripted line rather than stored state.
  const scripted=entry.effect?.focus;
  const seenCause=watching?(scripted?{kind:scripted,n:1000+index}:null):cause;
  const seenBeat:Beat=watching?{kind:entry.effect?.tin??"none",n:entry.effect?.tin?1000+index:beat.n}:beat;
  function manualMode(next:Mode){
    if(watching){player.pause();if(isShop)setShop(frameShop);else setExperiment(shownExperiment);setManual(caption(entry.id,language));}
    silence();setMode(next);
  }
  function cue(c:TurnCue):TurnOutcome|void{
    if(ended.current)return;
    moveIds.invalidate();
    if(c.action==="second-try"){startSecondTry();return;}
    if(c.action==="teach"){if(canTeach&&!teach)beginTeaching();return;}
    if(c.action==="stop"){close("spoken-stop");return;}
    if(c.action==="finish"){close("bow");return;}
    if(c.action==="watch"){
      setSecond(null);setTeach(null);setAssisted(true);silence();resetStory();
      setHelp(null);setMode("watch");player.restart();return;
    }
    if(c.action==="direct"||c.action==="play"){manualMode(c.action);if(c.action==="play"){setAssisted(true);say("voice-directions");}return;}
    // While Mithu or Chikki has a story beat, props wait. Stop, modes and questions still work.
    const propMove=["give","take","undo","swap","goal","compound","warm","cold","label","rote"].includes(c.action);
    const cupAnswer=second?.kind==="cups"&&storyNow.current.round===3&&(c.action==="warm"||c.action==="cold");
    if(storyOn&&propMove&&storyNow.current.phase!=="play"&&!(cupAnswer&&storyNow.current.phase==="slip"))return {layer:"rule-blocked",change:"Waiting for the story beat."};
    setActOut(false);manualMode(mode==="play"?"play":"direct");
    if(c.action==="chat"||c.action==="redirect"){say(c.action==="chat"?"voice-chat":"voice-redirect");return;}
    if(c.action==="ask"){
      if(c.topic!=="given")setAssisted(true);
      if(c.topic==="why"||!isShop){say(isShop?"voice-why-shop":"voice-why-water");return;}
      const given=c.topic==="given",amount=given?amountGiven(frameShop):changeOwed(frameShop);
      const prompt=given?"voice-count-start":"voice-count-due";
      const primary=spokenLine(prompt,language).hi;
      setManual({who:"chikki",hi:primary+" ₹"+amount,en:language==="en"?"":(given?"In the hand: ":"Change due: ")+"₹"+amount});
      speak([prompt,...numberClips(amount)]);return;
    }
    if(c.action==="goal"||c.action==="compound"){
      if(isShop){
        const hand=amountGiven(frameShop),due=changeOwed(frameShop);
        // When Mithu has overpaid, naming the right change (“three”) means take back the difference.
        if(storyOn&&storyNow.current.round===3&&c.action==="goal"&&c.direction==="give"&&c.amount===due&&hand>due)
          return transfer(planTransfer(frameShop,"take",hand-due));
        return transfer(c.action==="goal"?planTransfer(frameShop,c.direction,c.amount):c.moves);
      }
      return;
    }
    if(c.action==="why"){setAssisted(true);say(pack.why.line);return;}
    if(c.action==="help"){setMisses(0);setRepair(null);beginHelp();return;}
    if(c.action==="again"){resetStory();setSecond(null);setTeach(null);setHelp(null);setShop(defaultShop(pack,deal,role,seed,difficulty));setExperiment(defaultExperiment(pack,seed,difficulty));setTake(false);setMoved(false);setTouched(false);if(variedShop)setManual(previewCaption);else say(intro[0]);return;}
    if(second?.kind==="cups"){
      if(c.action==="warm"||c.action==="cold")return storyOn&&storyNow.current.round===3?slipCups(c.action):revealCups(c.action);
      return;
    }
    if(!isShop){
      if(c.action==="undo"){const result=experimentRecipe.apply(shownExperiment,{action:"undo"});if(result.ok){setExperiment(result.state);say("voice-spoon-back");return {change:"Returned the last spoon to its previous position."};}
        say("voice-miss");offerAfterBlock("fair-comparison");return {layer:"rule-blocked",change:result.reason};}
      if(c.action==="warm"||c.action==="cold"){setTouched(true);const next=placeForShow(shownExperiment,c.action);setExperiment(next);if(experimentRecipe.goal(next))record(["change-temperature","fair-comparison"],actionMode);if(help==="together"&&experimentRecipe.goal(next)){setExperiment(defaultExperiment(pack,1));setAssisted(false);setHelp("alone");say("p5-help-water-alone");return {change:"Finished the shared comparison."};}
        if(storyOn&&!help){
          notice(c.action);
          if(experimentRecipe.goal(next)){spoonSuccess();return {change:"Placed the "+c.action+" spoon. Both spoons are out."};}
          const line=pack.presentation.actionLines?.[c.action];
          speak([...(line?[line]:[]),"flow-spoon-other"],true);
          return {change:"Placed the "+c.action+" spoon."};
        }
        const lineId=pack.presentation.actionLines?.[c.action];if(lineId)say(lineId);notice(c.action);if(c.action==="cold"){tinku("thunder");poke("thunder");}return {change:"Placed the "+c.action+" spoon."};}
      if(c.action==="label"){setExperiment(experimentRecipe.apply(shownExperiment,{...c,idea:c.idea as Idea}).state);setTouched(true);setManual({hi:c.words,en:"Your words are on the wall!",who:"director"});}
      if(c.action==="rote"){setStamp(true);const lineId=pack.presentation.actionLines?.rote;if(lineId)say(lineId);}return;
    }
    if(c.action==="give"||c.action==="take"||c.action==="undo"||c.action==="swap"){
      const requested:Move="amount" in c?c:{action:c.action};
      return transfer([requested]);
    }
  }
  function presentCoins(next:Stall,c:Move,earned:IdeaId[]){
      record(earned,actionMode);
      if(earned.includes("exact-change")){
        const previous=receipt.current?.kind==="shop"?receipt.current:{kind:"shop" as const};
        const slot=storyOn?(["first","second","third"] as const)[storyNow.current.round-1]:second?.kind==="shop"?"second":"first";
        if(previous[slot]?.action!=="alone"||actionMode==="alone")
          receipt.current={...previous,[slot]:{paid:next.paid,price:next.price,change:amountGiven(next),action:actionMode,...(storyOn&&mistake.current?{fixed:true}:{})}};
      }
      if(help==="together"&&balanced(next)){setShop(defaultShop(pack,"small",role,1));setAssisted(false);setHelp("alone");say("p5-help-stall-alone");return;}
      setShop(next);setTouched(true);
      if("amount" in c){tinku(c.amount);setMoved(true);poke("tilt");notice("palm");}
      if(repeatPosition(next))return;
      if(c.action==="swap"){
        setManual({who:"chikki",...shopCaption(language,{
          en:next.seller==="You"?"You run the shop now.":next.seller+" runs the shop now.",
          hi:next.seller==="You"?"अब दुकान तुम्हारी है।":next.seller+" अब दुकान चलाएगा।",
          kn:next.seller==="You"?"ಈಗ ಅಂಗಡಿ ನಿನ್ನದು.":"ಈಗ ಅಂಗಡಿ "+next.seller+" ಅವರದು.",
        })});return;
      }
      if(storyOn&&mode!=="watch"&&!help){
        const reaction=shopReaction(amountGiven(next),changeOwed(next));
        if(reaction==="exact"&&earned.includes("exact-change")){shopSuccess(next);return;}
        if(reaction==="over"){mistake.current=true;setMoods({mithu:"sad"});poke("tilt");speak(["flow-over","flow-fix"],true);return;}
        setMoods(undefined);
      }
      if(second?.kind==="shop")setSecond({...second,done:balanced(next)});
      if(second?.kind==="shop"&&balanced(next)&&earned.includes("exact-change")){
        secondLine("second-shop-win");ring();return;
      }
      const n=amountGiven(next),due=changeOwed(next);
      setManual({...shopCaption(language,countLine(next,actionMode!=="alone")),who:"chikki"});
      const reaction=pack.presentation.coinLines?.find(l=>l.given===n&&l.due===due&&
        (l.price===undefined||l.price===next.price)&&(l.paid===undefined||l.paid===next.paid)&&l.unlessSeller!==next.seller);
      if(actionMode!=="alone"&&reaction)speak([reaction.line]);
      else if(actionMode!=="alone")speak(["hand-count",...numberClips(n),"hand-due",...numberClips(due)]);
      else if(language!=="hi")speak(["hand-count",...numberClips(n)]);
  }
  function transfer(moves:Move[]|undefined):TurnOutcome{
    const result=applyShopInstruction(frameShop,moves);
    const before=amountGiven(frameShop),owed=changeOwed(frameShop);
    const plan=moves?.map(move=>"amount" in move?`${move.action==="take"?"Take back":"Give"} ₹${move.amount}`:move.action)??[];
    if(!result.ok){
      if(result.blockedMove&&"amount" in result.blockedMove)markBlocked(result.blockedMove.amount);
      else say(result.blockedMove?"voice-dry-till":"voice-missing-coin");
      offerAfterBlock("move-coin");repeatPosition(frameShop);
      return {layer:"rule-blocked",change:result.reason,shop:{before,after:before,owed,plan,evidence:[]}};
    }
    const {state,steps,earned}=result;
    const last=steps[steps.length-1].move;
    presentCoins(state,last,earned);
    if(steps.length>1&&help!=="together"){
      const lease=moveIds.next();
      const timers:Array<()=>void>=[];
      setAnimatedShop(steps[0].state);
      const clear=()=>{
        for(const cancel of timers)cancel();
        setAnimatedShop(undefined);
      };
      const unbind=lease.onCancel(clear);
      steps.slice(1).forEach((step,index)=>{
        timers.push(stage.later(()=>{
          if(index===steps.length-2){unbind();clear();}
          else setAnimatedShop(step.state);
        },180*(index+1)));
      });
    }
    const after=amountGiven(state);
    return {change:last.action==="swap"?state.seller+" runs the shop.":
      after>owed?`₹${after} in the hand. Excess change.`:`₹${after} in the hand.`,
      shop:{before,after,owed,plan,evidence:earned.map(idea=>`${idea} (${actionMode})`)}};
  }
  function markBlocked(amount:Coin){
    setBlockedCoin(amount);stage.later(()=>setBlockedCoin(null),1500);say("voice-dry-till");
  }
  function repeatPosition(s:Stall){
    if(!loop.current.record(JSON.stringify([s.seller,s.purse])))return false;
    setMisses(2);say("voice-loop");setHelp(current=>current??"offer");return true;
  }
  // Stable handles for the memoised sets, so they never re-render just because the clock ticked.
  const cueRef=useRef(cue);useLayoutEffect(()=>{cueRef.current=cue;});
  // A tap on a prop is a completed action: it clears the voice-help panel, as a heard direction does.
  const act=useCallback((c:Cue)=>{const cleared=afterAction();setRepair(cleared.repair);setMisses(cleared.misses);return cueRef.current(c);},[]);
  const ring=useCallback(()=>{tinku("bell");setBeat(b=>({kind:"bell",n:b.n+1}));},[]);
  const missRef=useRef<(timedOut?:boolean)=>void>(()=>{});
  useLayoutEffect(()=>{missRef.current=(timedOut)=>{setRepair(null);setUnheard(true);setMisses(m=>afterMiss({misses:m,repair:null},timedOut).misses);if(mode==="watch")manualMode("direct");say("voice-miss");};});
  const onMiss=useCallback((timedOut?:boolean)=>missRef.current(timedOut),[]);
  function heard(direction:TurnCue):TurnOutcome|void{
    if(direction.action==="choose-repair"){
      const chosen=repair?.choices[direction.index];
      if(chosen)return heard(chosen);
      onMiss();return;
    }
    setRepair(null);setMisses(0);
    if(direction.action==="back"){onBack();return;}
    if(direction.action==="show"||direction.action==="pin"||direction.action==="language"||direction.action==="role"){onMiss();return;}
    if(direction.action==="finish")onSpokenBow();
    return cueRef.current(direction);
  }
  function grade(next:Explanation){
    if(!teach||teach.result)return;
    window.dispatchEvent(new Event("mithu-pause-voice"));
    const result=combineExplanation(teach.previous,next);
    if(result.label!=="couldn't judge"||!estimates.current.has(teach.idea))
      estimates.current.set(teach.idea,{idea:teach.idea,label:result.label,misconception:result.misconception});
    if(!teach.previous&&result.label==="not yet"){
      say("p5-follow-"+teach.idea);setTeach({...teach,previous:result});
    }else{
      say("p5-thanks-"+(result.label==="said"?"clear":"thinking"));setTeach({...teach,result});
    }
  }
  function offerAfterBlock(idea:string){
    blocked.current={idea,count:blocked.current.idea===idea?blocked.current.count+1:1};
    if(blocked.current.count>=2)setHelp(current=>current??"offer");
  }
  function beginHelp(){
    resetStory();setSecond(null);setTeach(null);manualMode("direct");setAssisted(true);setTake(false);setHelp("show");
    blocked.current={idea:"",count:0};
    if(isShop){
      let example=defaultShop(pack,"small",role);
      for(const action of pack.help.moves)example=shopRecipe.apply(example,recipeSchemas.shop.action.parse(action)).state;
      setShop(example);record(["move-coin","exact-change"],"watched");
    }else{
      const example=defaultExperiment(pack);
      setExperiment(placeForShow(placeForShow(example,"warm"),"cold"));
      record(["change-temperature","notice-droplets","fair-comparison"],"watched");
    }
    say("p5-help-"+scene+"-show");
  }
  function advanceHelp(){
    if(help==="offer"){beginHelp();return;}
    if(help!=="show")return;
    if(isShop)setShop(defaultShop(pack,"small",role));
    else setExperiment(placeForShow(defaultExperiment(pack),"warm"));
    setHelp("together");say("p5-help-"+scene+"-together");
  }
  useEffect(()=>{if(!sheet)return;const esc=(e:KeyboardEvent)=>{if(e.key==="Escape")setSheet(false);};window.addEventListener("keydown",esc);return()=>window.removeEventListener("keydown",esc);},[sheet]);
  const entryId=entry.id;
  const cap=useMemo(()=>watching?caption(entryId,language):manual,[watching,entryId,manual,language]);
  const talking=watching?player.frame.speaking&&player.playing:voiceOn;
  const speaker=(talking?cap.who:null) as Speaker;
  // The child's question waits ~450 ms of quiet so it never flashes between two queued lines.
  const [quiet,setQuiet]=useState(false);
  useEffect(()=>{const t=window.setTimeout(()=>setQuiet(!talking),talking?0:450);return ()=>window.clearTimeout(t);},[talking]);
  const scriptedAudio = watching ? entry.id : undefined;
  const readMouth = useEffectEvent(() => {
    const source = scriptedAudio
      ? player.audioFor(lineAudio(scriptedAudio,language) ?? "")
      : sound.current;
    if (!source || source.paused || source.ended || source.readyState < 3) return "0";
    const clip = source.currentSrc.split("/").at(-1) ?? "";
    return envelopes[clip]?.[Math.floor(source.currentTime * 1000 / mouthCues.frameMs)] ?? "0";
  });
  useEffect(() => {
    const puppetStage = stageArt.current;
    if (!puppetStage || (speaker !== "mithu" && speaker !== "chikki")) return;
    let frame = 0;
    function sync() {
      const mouth = readMouth();
      if (puppetStage!.dataset.mouth !== mouth) puppetStage!.dataset.mouth = mouth;
      frame = requestAnimationFrame(sync);
    }
    sync();
    return () => {
      cancelAnimationFrame(frame);
      puppetStage.removeAttribute("data-mouth");
    };
  }, [speaker]);
  const current=modes.find(m=>m.id===mode)!;
  // In the story arc Teach Mithu starts by itself, so the button only appears when explanations are graded.
  const canTeach=!storyOn&&!watching&&!second&&touched&&(isShop?balanced(shop):experimentRecipe.goal(experiment));
  const teachIdea=isLegacyIdeaId(adaptation?.idea)?adaptation.idea:focusIdea[scene];
  function beginTeaching(){
    const idea=teachIdea;
    window.dispatchEvent(new Event("mithu-pause-voice"));say("p5-question-"+idea);setTeach({idea});
  }
  function startSecondTry(){
    if(!canTeach)return;
    window.dispatchEvent(new Event("mithu-pause-voice"));
    manualMode("direct");setTeach(null);setHelp(null);setAssisted(false);setActOut(false);
    setTake(false);setTouched(false);setRepair(null);setMisses(0);
    loop.current.reset();blocked.current={idea:"",count:0};
    if(pack.recipe.id==="shop"){
      setShop(nextCustomer(pack.recipe.config,shop));setSecond({kind:"shop",done:false});
      secondLine("second-shop-ask");
    }else{
      setSecond({kind:"cups"});setStamp(false);setCause(null);
      secondLine("second-water-ask");
    }
    ring();
  }
  function revealCups(prediction:Setup):TurnOutcome|undefined{
    if(second?.kind!=="cups"||second.result)return;
    const {state,wet,correct}=compareCups(experiment,prediction);
    setExperiment(state);setSecond({kind:"cups",result:{wet,correct}});
    record(["notice-droplets"],correct?actionMode:"watched");
    receipt.current={kind:"cups",prediction,wet};
    if(storyOn){
      // A right guess is celebrated; a wrong one is a gentle “Let's look!” and the same reveal.
      setStory({round:2,phase:"celebrate"});notice(wet);ring();
      setMoods(correct?{chikki:"happy",mithu:"happy"}:{mithu:"surprised"});
      setBanner({title:`Drops on the ${wet} cup!`,sub:correct?"You were right!":"Let’s look!"});
      sayThen(correct?["second-water-win"]:["flow-lets-look","second-water-observe"],()=>{setBanner(null);startCupSlip();},1500);
      return {change:`Predicted ${prediction}. Drops on the ${wet} cup.`};
    }
    secondLine(correct?"second-water-win":"second-water-observe");
    notice(wet);ring();
    return {change:`Predicted ${prediction}. Drops on the ${wet} cup.`};
  }
  // ---- The story arc. Each beat sets its phase first, then speaks; its continuation runs only if nothing moved on.
  function celebrate(banner:Banner,line:string,then:()=>void){
    setStory({...storyNow.current,phase:"celebrate"});
    setMoods({chikki:"happy",mithu:"happy"});setBanner(banner);ring();
    sayThen([line],()=>{setBanner(null);then();},1400);
  }
  function shopSuccess(next:Stall){
    const round=storyNow.current.round;
    sales.current=[...sales.current,next];
    celebrate({title:`₹${next.paid} − ₹${next.price} = ₹${changeOwed(next)}`,sub:round===1?"Exactly right!":round===2?"You taught me that!":"Thank you, teacher!"},
      round===1?"flow-right":round===2?"flow-taught":"flow-oops",
      round===1?()=>beginStoryTeach(next):round===2?startSlip:storyFinale);
    if(round===3)setMoods({chikki:"happy",mithu:"surprised"});
  }
  function spoonSuccess(){
    celebrate({title:"Drops only on the cold spoon!",sub:"The warm spoon stayed dry."},"flow-spoon-result",()=>beginStoryTeach());
  }
  const teachSale=useRef<Stall|undefined>(undefined);
  function beginStoryTeach(sale?:Stall){
    teachTries.current=0;teachSale.current=sale;explained.current=undefined;
    setStory({...storyNow.current,phase:"teach"});
    setMoods({mithu:"surprised",mithuPose:"lean"});
    // A mic that is already on starts listening now, so an early answer is not lost.
    if(micState.status==="on")setHearKey(k=>k||1);
    sayThen([teachLine(isShop?"stall":"water",sale)],listenForExplanation,300);
  }
  function listenForExplanation(){
    setStory({...storyNow.current,phase:"listen"});
    setMoods({mithu:"neutral",mithuPose:"lean"});
    setHearKey(k=>k||1);
  }
  function heardExplanation(h:Heard){
    const phase=storyNow.current.phase;
    if(phase!=="listen"&&phase!=="teach")return;
    const sale=teachSale.current;
    const reply=isShop?(sale?shopReply(h.mentions,sale):undefined):waterReply(h.mentions);
    const previous=explained.current;
    explained.current={heard:Boolean(previous?.heard||h.heard),mentions:[...new Set([...(previous?.mentions??[]),...h.mentions])]};
    const canHear=micState.status==="on"&&micState.directions;
    if(!reply&&teachTries.current===0&&canHear){
      teachTries.current=1;
      setStory({...storyNow.current,phase:"teach"});setMoods({mithu:"confused",mithuPose:"lean"});
      sayThen(["flow-again"],listenForExplanation,300);return;
    }
    setHearKey(0);
    setStory({...storyNow.current,phase:"reply"});
    setMoods({mithu:reply?"happy":"neutral"});
    sayThen([reply??"flow-carry-on"],()=>{setMoods(undefined);storySecondTry();},900);
  }
  const heardRef=useRef(heardExplanation);useLayoutEffect(()=>{heardRef.current=heardExplanation;});
  const onHeard=useCallback((h:Heard)=>heardRef.current(h),[]);
  const quietExplanation=useEffectEvent(()=>heardExplanation({heard:false,mentions:[]}));
  useEffect(()=>{
    if(arc.phase!=="listen"||thinking)return;
    const canHear=micState.status==="opening"||micState.status==="on"&&micState.directions;
    return stage.later(quietExplanation,canHear?9000:6000);
  },[arc.phase,micState.status,micState.directions,thinking]);
  function storySecondTry(){
    mistake.current=false;shortSeen.current="";
    setTouched(false);setTake(false);setRepair(null);setMisses(0);setActOut(false);
    loop.current.reset();blocked.current={idea:"",count:0};
    setStory({round:2,phase:"play"});
    if(pack.recipe.id==="shop"){
      setShop(nextCustomer(pack.recipe.config,sales.current[0]??shop));setSecond({kind:"shop",done:false});
      secondLine("second-shop-ask");
    }else{
      setSecond({kind:"cups"});setStamp(false);setCause(null);
      secondLine("second-water-ask");
    }
    ring();
  }
  function startSlip(){
    if(pack.recipe.id!=="shop")return;
    mistake.current=false;shortSeen.current="";setTouched(false);setTake(false);
    const third=thirdCustomer(pack.recipe.config,sales.current);
    setStory({round:3,phase:"slip"});
    setShop(third);setSecond({kind:"shop",done:false});setMoods({mithu:"proud"});ring();
    sayThen(["flow-slip"],()=>{
      // Mithu hands over the coins himself, one by one. Not the child's move, so no evidence.
      let state=third;
      const states=(slipMoves(third)??[]).map(move=>{state=shopRecipe.apply(state,move).state;return {state,move};});
      states.forEach(({state,move},i)=>stage.later(()=>{
        if(storyNow.current.round!==3||storyNow.current.phase!=="slip")return;
        setShop(state);if("amount" in move)tinku(move.amount);poke("tilt");
      },300*i));
      stage.later(()=>{
        if(storyNow.current.round!==3||storyNow.current.phase!=="slip")return;
        setStory({round:3,phase:"play"});setMoods({chikki:"upset",mithu:"proud"});
        speak(["flow-slip-ask"],true);
      },300*states.length+400);
    },200);
  }
  function startCupSlip(){
    setStory({round:3,phase:"slip"});
    setSecond({kind:"cups"});setMoods({mithu:"proud",mithuPose:"point"});
    sayThen(["flow-slip-cups"],()=>{
      setStory({round:3,phase:"play"});setMoods({mithu:"proud",mithuPose:"point",chikki:"upset"});
      speak(["flow-slip-ask"],true);
    },200);
  }
  /** Round 3 checks Mithu's claim. It records no new evidence: the prediction already happened in round 2. */
  function slipCups(prediction:Setup):TurnOutcome{
    const {wet}=compareCups(experiment,prediction),right=wet===prediction;
    setSecond({kind:"cups",result:{wet,correct:right}});
    setStory({round:3,phase:"celebrate"});notice(wet);ring();
    setMoods(right?{mithu:"surprised",chikki:"happy"}:{mithu:"surprised"});
    setBanner({title:`Drops on the ${wet} cup!`,sub:right?"Thank you, teacher!":"Let’s look!"});
    sayThen(right?["flow-oops"]:["flow-lets-look","flow-oops-cold"],()=>{setBanner(null);storyFinale();},1500);
    return {change:`Checked Mithu’s guess: drops on the ${wet} cup.`};
  }
  function storyFinale(){
    setStory({...storyNow.current,phase:"finale"});
    setMoods({mithu:"happy",chikki:"happy",mithuPose:"bow"});poke("bow");ring();
    setBanner({title:isShop?"You helped Mithu with 3 customers!":"You found where the water came from!",sub:"Take a bow!",finale:true});
    sayThen([isShop?"flow-bow-shop":"flow-bow-spoon"],()=>close("bow"),2500);
  }
  // Too little change: once the child pauses, Chikki is upset and Mithu asks for a fix. Never a countdown.
  const shortKey=isShop?shop.purse.join(",")+"/"+shop.price:"";
  const remindShort=useEffectEvent(()=>{
    if(!storyOn||mode==="watch"||help||storyNow.current.phase!=="play")return;
    if(shopReaction(amountGiven(shop),changeOwed(shop))!=="short"||shortSeen.current===shortKey)return;
    shortSeen.current=shortKey;mistake.current=true;
    setMoods({chikki:"upset"});poke("thunder");
    speak([shortLine(shop),"flow-fix"],true);
  });
  useEffect(()=>{if(!isShop||!quiet||thinking||repair)return;return stage.later(remindShort,2600);},[isShop,quiet,thinking,shortKey,repair]);
  const secondDone=second?.kind==="shop"?second.done:!!second?.result;
  const childMove=!watching&&quiet&&!talking&&!teach&&(!storyOn||arc.phase==="play"&&arc.round!==3);
  const prompt=!childMove?undefined
    :second?.kind==="shop"?(second.done||touched?undefined:prompts.shopSecond)
    :second?.kind==="cups"?(second.result?undefined:prompts.cups)
    :mode!=="direct"?undefined
    :isShop?(role==="Mithu"&&!touched?prompts.shopFirst:undefined)
    :!experiment.setups.warm&&!experiment.setups.cold?prompts.spoonFirst
    :!experiment.setups.warm!==!experiment.setups.cold&&!canTeach?prompts.spoonOther:undefined;
  const turn=watching||secondDone||canTeach?undefined:turnCue({
    mic:{...micState,thinking},speaking:talking&&cap.who!=="child"&&cap.who!=="director"?speakers[cap.who]??null:null,
    prop:isShop?"coin":second?.kind==="cups"?"cup":"spoon",
    example:isShop?(storyOn&&arc.round===3?"Take back …":"Give …"):second?.kind==="cups"?"Warm cup” or “Cold cup":"Warm spoon” or “Cold spoon",
  });
  const turnView=turn&&second?.kind==="shop"&&turn.kind==="child"&&!touched?{...turn,text:"YOUR TURN —",detail:"Tell Mithu how much to give back. "+(turn.detail??"")}:turn;
  // Story beats: while Mithu or Chikki has the floor the cue names the speaker; Teach shows the real mic state.
  const listenTurn:TurnCueView=thinking?{kind:"thinking",text:"Mithu is thinking…"}
    :micState.status==="on"&&micState.directions?{kind:"child",text:"Speak now!",detail:"Teach Mithu how you knew"}
    :micState.status==="opening"?{kind:"wait",text:"Wait for the mic…"}:{kind:"talk",text:"Mic off",detail:"Tell someone beside you"};
  const slipTurn=turn&&turn.kind==="child"?{...turn,text:"Your turn!",detail:"Is Mithu right? Fix it! "+(turn.detail??"")}:turn;
  const shownTurn=!storyOn?turnView:arc.phase==="listen"?listenTurn:arc.phase!=="play"?(turn?.kind==="actor"?turn:undefined)
    :arc.round===3&&isShop?slipTurn:turnView;
  return <section className="show-sheet flagship-show" data-second-try={second?.kind} onClickCapture={event=>{
    moveIds.invalidate();
    if(!(event.target instanceof Element&&event.target.closest("[data-voice-repair-choice]")))setRepair(null);
  }} aria-label={showCards[scene].title}>
    {adaptation&&<section className="notebook-picker" aria-label="Next visit"><h2>{adaptation.reason==="review"?"An idea to revisit":"A new try"}</h2>
      <p>{rubricFor(scene,adaptation.idea)?.statement}</p>
      {actOut&&story&&<><p><strong>Mithu tries an idea:</strong> {story} Can you show me what happens?</p><button type="button" className="link-button" onClick={()=>setActOut(false)}>Let’s test it</button></>}
    </section>}
    <div className="scene-frame" ref={stageArt}><h1 className="marquee-title">{storyOn&&arc.round===3?"Mithu tries alone":second?"Mithu’s second try":showCards[scene].title}</h1>
    {isShop
      ?<ShopSet shop={animatedShop&&!watching?animatedShop:shownShop} logicalShop={shownShop} secondTry={second?.kind==="shop"} note={watching?(entry.beat==="note"?"offering":script.slice(0,index).some(s=>s.beat==="note")?"kept":"held"):touched?"kept":"offering"} leave={watching?script.slice(0,index+1).some(s=>s.beat==="leave"):!animatedShop&&balanced(shop)} speaker={speaker} talking={talking} thinking={thinking||!!cap.id&&pack.presentation.thinking?.includes(cap.id)===true} blockedCoin={blockedCoin} coinFocus={seenCause?.kind==="palm"?seenCause.n:0} tinku={seenBeat} take={take} play={mode==="play"} small={shop.deal==="small"} watching={watching} act={act} ring={ring} setTake={setTake} moods={storyOn?moods:undefined}/>
      :<SpoonSet cups={second?.kind==="cups"?{revealed:!!second.result,wet:second.result?.wet}:undefined} revealDelayMs={Math.max(0,shownExperiment.config.observeMs-600)} warm={shownWet.warm} cold={shownWet.cold} labels={shownLabels} speaker={speaker} talking={talking} thinking={thinking||!!cap.id&&pack.presentation.thinking?.includes(cap.id)===true} focus={seenCause&&seenCause.kind!=="palm"?seenCause.kind:null} leak={actOut&&adaptation?.misconception==="leaky-spoon"||!!cap.id&&cap.id===pack.presentation.theoryLine} stamp={stamp} tinku={seenBeat} play={mode==="play"} act={act} ring={ring} moods={storyOn?moods:undefined}/>}
      {storyOn&&banner&&<div className={"story-banner"+(banner.finale?" finale":"")} role="status">
        <strong>{banner.title}</strong>{banner.sub&&<span>{banner.sub}</span>}
        {banner.finale&&<button type="button" className="action-ticket" onClick={()=>close("bow")}>Bow Time <span aria-hidden="true">→</span></button>}
      </div>}</div>
    <div className="flagship-dialogue">
    {teach?<TeachPrompt idea={teach.idea} checking={thinking} language={language} grading={grading} previous={teach.previous} result={teach.result} onHear={()=>{if(!teach.result)say((teach.previous?"p5-follow-":"p5-question-")+teach.idea);}} onClose={()=>{silence();setTeach(null);}} onSkip={()=>{
      window.dispatchEvent(new Event("mithu-pause-voice"));silence();setTeach(null);
    }} onTry={startSecondTry}/>:showsRepairPanel({misses,repair})?<VoiceRepair repair={misses<2?repair:null} attempts={misses} onChoice={heard} onHelp={()=>heard({action:"help"})} label={second?.kind==="cups"?cue=>cue.action==="cold"?"Cold cup":cue.action==="warm"?"Warm cup":undefined:undefined}/>:help&&!canTeach?<HelpSteps step={help} scene={scene} advance={advanceHelp} dismiss={()=>{setHelp(null);blocked.current={idea:"",count:0};}}/>:<>
      <CaptionChit cap={prompt??cap} speaking={talking} turn={shownTurn}/>
      {canTeach&&<button type="button" className="action-ticket" onClick={beginTeaching}>Teach Mithu <span aria-hidden="true">→</span></button>}
      {second?.kind==="cups"&&!second.result&&<div className="cup-choices">
        <button type="button" aria-label="Predict warm cup" onClick={()=>act({action:"warm"})}>Warm cup</button>
        <button type="button" aria-label="Predict cold cup" onClick={()=>act({action:"cold"})}>Cold cup</button>
      </div>}
      {secondDone&&!storyOn&&<div className="second-result">
        <strong>{isShop?`₹${shop.paid} − ₹${shop.price} = ₹${amountGiven(shop)}`:"A cold surface can collect water from the air."}</strong>
        <button className="action-ticket" type="button" onClick={()=>close("bow")}>Bow Time <span aria-hidden="true">→</span></button>
      </div>}
    </>}
    </div>
    <div className="stage-bar">
      <button className="bar-button modes-button" aria-haspopup="dialog" aria-expanded={sheet} onClick={()=>setSheet(true)}><span aria-hidden="true" className="bar-icon">☰</span><span>{current.label}</span></button>
      <TheatreMic scene={scene} language={language} live={live} autoOpen={autoMic} moveIds={moveIds} journal={journal}
        position={isShop?{given:amountGiven(frameShop),owed:changeOwed(frameShop),paid:frameShop.paid,price:frameShop.price}:shownWet}
        grading={grading} explain={teach&&!teach.result?teach.idea:undefined} onGrade={grade}
        onBeforeOpen={silence} hear={storyOn?hearKey:0} onHeard={onHeard} onStatus={state=>setMicState(m=>({...m,...state}))} onCue={heard} onMiss={onMiss} onThinking={setThinking} onRepair={options=>{setRepair(options);if(watching)manualMode("direct");say("voice-repair");}}/>
      <button className="bar-button stop" onClick={()=>close("stop")}><span aria-hidden="true" className="bar-icon">■</span><span>Stop / Bas</span></button>
    </div>
    {sheet&&<div className="sheet-backdrop" onClick={()=>setSheet(false)}><div className="mode-sheet" role="dialog" aria-modal="true" aria-label="Modes" onClick={e=>e.stopPropagation()}>
      <div className="sheet-head"><h2>How do you want to play?</h2><button autoFocus aria-label="Close" onClick={()=>setSheet(false)}>✕</button></div>
      {modes.map(m=><button key={m.id} aria-pressed={mode===m.id} onClick={()=>{setSheet(false);cue({action:m.id});}}><b>{m.label}</b><small>{m.note}</small></button>)}
      <button className="sheet-finish" onClick={()=>{setSheet(false);close("bow");}}><b>Bow Time ↘</b><small>Finish the show</small></button>
    </div></div>}
  </section>;
}
