"use client";

import {useEffect,useEffectEvent,useRef,useState} from "react";
import {chapterPacks} from "@/packs/library";
import {openPack} from "@/packs/check";
import {controlsFor,moveLabel,type ChapterMove} from "@/packs/chapterMoves";
import type {ChapterId} from "@/packs/ids";
import type {Adaptation,IdeaEvidence,ActionEvidence} from "@/lib/evidence";
import {isIdeaId,combineExplanation,couldNotJudge,type Explanation} from "@/lib/explainRubric";
import type {SpokenLanguage} from "@/lib/voice/languages";
import type {VoiceJournal,TurnOutcome} from "@/lib/voice/journal";
import type {Repair,TurnCue} from "@/lib/voice/router";
import {createMoveIds} from "@/lib/voice/turns";
import {stage,type StageEndReason} from "@/lib/stageSession";
import type {Visit} from "@/lib/propBox";
import {tinku} from "@/lib/sounds";
import mouthCues from "@/data/theatreMouthCues.json";
const mouthEnvelopes:Record<string,string>=mouthCues.clips;
import {ChapterSet} from "./theatre/ChapterProps";
import {Face} from "./theatre/Screens";
import {TheatreMic} from "./TheatreMic";
import {VoiceRepair} from "./VoiceRepair";
import "./chapterShow.css";

type Help="offer"|"show"|"together"|"alone";
export function ChapterShow({scene,language,live,grading,autoMic,journal,moveIds,limit,adaptation,onClose,onBack,onBow}:{
  scene:ChapterId;language:SpokenLanguage;live:boolean;grading:boolean;autoMic:boolean;journal:VoiceJournal;moveIds:ReturnType<typeof createMoveIds>;
  limit:number;adaptation?:Adaptation;onClose:(visit:Visit,reason:StageEndReason,rows:IdeaEvidence[])=>void;onBack:()=>void;onBow:()=>void;
}){
  const pack=chapterPacks[scene], authored=pack.interactive!;
  const [prepared]=useState(()=>openPack(pack,adaptation?{seed:adaptation.seed,level:adaptation.reason==="review"?"practice":"intro"}:undefined));
  const run=useRef(prepared);
  const [view,setView]=useState(()=>prepared.state());
  const [done,setDone]=useState(()=>prepared.goal());
  const [modelStep,setModelStep]=useState<ChapterMove>();
  const [caption,setCaption]=useState(pack.presentation.intro[0]);
  const [speaker,setSpeaker]=useState<"mithu"|"chikki">();
  const [message,setMessage]=useState("");
  const [selected,setSelected]=useState("");
  const [steps,setSteps]=useState(1);
  const [help,setHelp]=useState<Help>();
  const [assisted,setAssisted]=useState(false);
  const [watching,setWatching]=useState(false);
  const [modeMenu,setModeMenu]=useState(false);
  const [showWhy,setShowWhy]=useState(false);
  const [acting,setActing]=useState(Boolean(adaptation?.misconception));
  const [teaching,setTeaching]=useState(false);
  const [previous,setPrevious]=useState<Explanation>();
  const [result,setResult]=useState<Explanation>();
  const [repair,setRepair]=useState<Repair|null>(null);
  const [checking,setChecking]=useState(false);
  const rows=useRef(new Map<string,IdeaEvidence>());
  const blocked=useRef({key:"",count:0});
  const ended=useRef(false);
  const audio=useRef<HTMLAudioElement|undefined>(undefined);
  const art=useRef<HTMLDivElement>(null);
  const serial=useRef(0);

  function silence(){
    serial.current++;
    audio.current?.pause();
    audio.current=undefined;
    setSpeaker(undefined);
  }
  function say(...keys:string[]){
    silence();
    const current=serial.current;
    function next(index:number){
      const key=keys[index],entry=pack.lines[key];
      if(!entry||current!==serial.current||ended.current)return;
      setCaption(key);
      const src=entry.translations[language]?.audio??entry.translations.en?.audio;
      if(!src){next(index+1);return;}
      const clip=stage.clip(new Audio(src));audio.current=clip;
      clip.onplay=()=>setSpeaker(entry.speaker==="mithu"?"mithu":"chikki");
      clip.onended=()=>{setSpeaker(undefined);next(index+1);};
      void clip.play().catch(()=>next(index+1));
    }
    next(0);
  }
  function record(ids:string[],method:ActionEvidence){
    const order=["watched","with help","alone"];
    for(const idea of ids){
      if(!isIdeaId(idea)||!pack.ideas.some(row=>row.id===idea))continue;
      const existing=rows.current.get(idea);
      if(order.indexOf(existing?.action??"")<order.indexOf(method))rows.current.set(idea,{...existing,idea,action:method});
    }
  }
  const finish=useEffectEvent((reason:StageEndReason)=>{
    if(ended.current)return;
    ended.current=true;silence();
    const values=[...rows.current.values()];
    const mode=values.some(r=>r.action==="alone")?"independent":values.some(r=>r.action==="with help")?"together":
      values.some(r=>r.action==="watched")?"watched":"unclear";
    onClose({scene,mode,coins:false,change:false,comparison:false},reason,values);
  });
  function tryMistake(){
    const trial=openPack(pack);
    const mistake=pack.misconceptions[0];
    for(const move of mistake.setup)trial.apply(move);
    trial.apply(mistake.action);
    setActing(true);setMessage(mistake.description);
    if(pack.presentation.theoryLine)say(pack.presentation.theoryLine);
  }
  const mount=useEffectEvent(()=>{
    if(adaptation?.misconception&&pack.presentation.theoryLine){
      tryMistake();
    }else say(...pack.presentation.intro);
  });
  useEffect(()=>{
    ended.current=false;
    let active=false;
    queueMicrotask(()=>{active=true;});
    const off=stage.onEnd(finish);
    const cancel=stage.later(()=>stage.endStage("timer"),limit);
    const hide=()=>{if(document.hidden)stage.endStage("hidden");};
    const leave=()=>stage.endStage("navigate");
    document.addEventListener("visibilitychange",hide);window.addEventListener("pagehide",leave);
    const cancelIntro=stage.later(()=>mount(),0);
    return ()=>{cancelIntro();if(active&&!ended.current)stage.endStage("unmount");off();cancel();document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",leave);};
  },[limit]);

  useEffect(()=>{
    const element=art.current;
    if(!element||!speaker)return;
    let frame=0;
    function draw(){
      const clip=audio.current;
      const filename=clip?.currentSrc.split("/").at(-1)??"";
      element!.dataset.mouth=clip&&!clip.paused?mouthEnvelopes[filename]?.[Math.floor(clip.currentTime*1000/mouthCues.frameMs)]??"0":"0";
      frame=requestAnimationFrame(draw);
    }
    draw();
    return()=>{cancelAnimationFrame(frame);element.removeAttribute("data-mouth");};
  },[speaker]);

  function explainWhy(){setAssisted(true);setShowWhy(true);say(pack.why.line);}

  function refresh(next:ReturnType<typeof openPack>){
    setView(next.state());setDone(next.goal());
    setModelStep(next.solution()[0] as ChapterMove|undefined);
  }
  function replace(next:ReturnType<typeof openPack>){
    run.current=next;refresh(next);setSelected("");setMessage("");
  }
  function propose(move:ChapterMove):TurnOutcome{
    setActing(false);setWatching(false);setShowWhy(false);
    const outcome=run.current.apply(move);
    if(!outcome.ok){
      const key=run.current.key();
      blocked.current={key,count:blocked.current.key===key?blocked.current.count+1:1};
      if(blocked.current.count>=2)setHelp(current=>current??"offer");
      setMessage(outcome.reason+". Try another move.");
      return {layer:"rule-blocked",change:outcome.reason};
    }
    const method:ActionEvidence=help==="alone"?"alone":help==="together"||assisted?"with help":"alone";
    record(outcome.evidence.map(item=>item.ideaId),method);
    blocked.current={key:"",count:0};
    refresh(run.current);setSelected("");setMessage(moveLabel(pack,move));
    if(scene==="decision-of-the-panchayat"&&move.action==="hear")say(pack.watch.steps[1].line,pack.watch.steps[2].line);
    if(scene==="talking-toys"&&move.action==="say"){
      const announced=move.line==="greeting"?pack.watch.steps[1].line:move.line==="reply"?pack.watch.steps[2].line:pack.watch.steps.at(-1)!.line;
      say(announced);
    }
    if(help==="together"){
      replace(openPack(pack,{seed:(adaptation?.seed??0)+1,level:"practice"},pack.help.config??pack.recipe.config));
      setHelp("alone");
    }else if(run.current.goal()){
      setMessage("The scene is ready for its bow.");tinku("bell");
    }
    return {change:moveLabel(pack,move)};
  }
  function watch(){
    setHelp(undefined);setAssisted(true);setWatching(true);
    const replay=openPack(pack);replace(replay);
    const lease=moveIds.next();
    pack.watch.steps.forEach((step,index)=>stage.later(()=>{
      if(!lease.valid()||ended.current)return;
      for(const move of step.moves){
        const applied=replay.apply(move);
        if(applied.ok)record(applied.evidence.map(item=>item.ideaId),"watched");
      }
      refresh(replay);say(step.line);
    },index*4400));
  }
  function startHelp(){
    setWatching(false);setHelp("show");
    const model=openPack(pack,undefined,pack.help.config??pack.recipe.config);
    replace(model);
    const move=(pack.help.moves[0]??model.solution()[0]);
    if(move){
      const applied=model.apply(move);if(applied.ok)record(applied.evidence.map(item=>item.ideaId),"watched");
    }
    refresh(model);say(...pack.help.fromZero);
  }
  function together(){
    replace(openPack(pack,undefined,pack.help.config??pack.recipe.config));
    setHelp("together");
  }

  const idea=authored.teach.idea;
  const grade=(next:Explanation)=>{
    if(!teaching||result||!isIdeaId(idea))return;
    window.dispatchEvent(new Event("mithu-pause-voice"));
    const outcome=combineExplanation(previous,next);
    rows.current.set(idea,{...rows.current.get(idea),idea,explanation:outcome.label,misconception:outcome.misconception??undefined});
    if(!previous&&outcome.label==="not yet"){setPrevious(outcome);say(authored.teach.followUp);}
    else setResult(outcome);
  };
  function teach(){
    if(!isIdeaId(idea))return;
    if(!rows.current.get(idea)?.explanation)rows.current.set(idea,{...rows.current.get(idea),idea,explanation:couldNotJudge.label});
    window.dispatchEvent(new Event("mithu-pause-voice"));setPrevious(undefined);setResult(undefined);setTeaching(true);say(authored.teach.question);
  }
  function closeTeach(){
    window.dispatchEvent(new Event("mithu-pause-voice"));silence();setTeaching(false);
  }
  function command(cue:TurnCue):TurnOutcome|void {
    if(cue.action==="choose-repair"){
      const chosen=repair?.choices[cue.index];
      if(chosen)return command(chosen);
      return;
    }
    setRepair(null);
    if(cue.action==="recipe")return propose(cue.move);
    if(cue.action==="stop")stage.endStage("spoken-stop");
    else if(cue.action==="finish"){onBow();stage.endStage("bow");}
    else if(cue.action==="back")onBack();
    else if(cue.action==="help")startHelp();
    else if(cue.action==="watch")watch();
    else if(cue.action==="again"){replace(openPack(pack));setHelp(undefined);setAssisted(false);setWatching(false);}
    else if(cue.action==="direct"||cue.action==="play"){setWatching(false);setAssisted(cue.action==="play");}
    else if(cue.action==="ask"||cue.action==="why")explainWhy();
    else if(cue.action==="teach"&&run.current.goal())teach();
    else if(cue.action==="chat"||cue.action==="redirect")setMessage("I’m here to help with this show. Let’s try a prop.");
  }
  const line=pack.lines[caption];
  const spoken=line?.translations[language]?.text??line?.translations.en?.text;
  const controls=controlsFor(pack,view);
  return <section aria-label={pack.title} className="show-sheet chapter-show" onClickCapture={event=>{
    if(!(event.target instanceof Element&&event.target.closest("[data-voice-repair-choice]")))setRepair(null);
  }}>
    <h1 className="show-title">{pack.title}</h1>
    {adaptation&&<div className="notebook-picker"><strong>{adaptation.reason==="review"?"An idea to revisit":"A new try"}</strong><span>{pack.ideas.find(i=>i.id===adaptation.idea)?.statement}</span></div>}
    <div className="scene-frame" ref={art}><ChapterSet pack={pack} state={view} acting={acting} speaker={speaker}/></div>
    <div className="caption-chit"><span className="chit-pin" aria-hidden="true"/><Face who={line?.speaker??"chikki"}/><div><b>{line?.speaker==="mithu"?"Mithu":"Chikki"}</b><p>{spoken}</p>{language!=="en"&&line?.translations.en?.text!==spoken&&<small>{line?.translations.en?.text}</small>}</div></div>
    <div className="chapter-actions" aria-label="Stage controls">
      {"placed" in view&&"groups" in view.config?<><div aria-label="Items">{view.config.items.filter(i=>!Object.hasOwn(view.placed,i.id)).map(item=>
        <button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}>{authored.labels[item.id]??item.id}</button>)}</div>
        {selected&&<div aria-label="Groups">{view.config.groups.map(group=><button key={group} type="button" onClick={()=>propose({action:"place",item:selected,group})}>{authored.labels[group]??group}</button>)}</div>}</>:
        <>{controls.map(control=><button type="button" key={control.id} disabled={done} onClick={()=>propose(control.move.action==="walk"?{...control.move,steps}:control.move)}>{control.label}</button>)}
        {"point" in view&&<label>Steps <select aria-label="Steps" value={steps} onChange={event=>setSteps(Number(event.target.value))}>{[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>}</>}
    </div>
    {showWhy&&<details className="notebook-picker"><summary>A little more</summary><p>{pack.why.deeper}</p></details>}
    {message&&<p className="voice-stage-tag" role="status">{message}</p>}
    {help&&<section className="notebook-picker" aria-label="Help me steps">
      <h2>{{offer:"Try with Chikki",show:"I show",together:"We do",alone:"You do"}[help]}</h2>
      {help==="offer"&&<button type="button" onClick={startHelp}>Try a smaller scene</button>}
      {help==="show"&&<button type="button" onClick={together}>Let’s do one together</button>}
      {help==="together"&&modelStep&&<p>Try this step together. {moveLabel(pack,modelStep)}.</p>}
      {help==="alone"&&<p>Try the new scene by yourself.</p>}
      <button type="button" className="link-button" onClick={()=>setHelp(undefined)}>Close help</button>
    </section>}
    {teaching?<section className="notebook-picker" aria-label="Teach Mithu">
      <h2>{previous&&!result?"Mithu has one more question":"Teach Mithu"}</h2>
      <p>{result?(result.label==="said"?"Now I can explain it. Thank you!":"Thanks for helping me think. We can come back to this."):
        pack.lines[previous?authored.teach.followUp:authored.teach.question]?.translations[language]?.text??authored.teach.question}</p>
      {!grading&&!result&&<small>Tell someone how you checked. Mithu can’t check your answer right now.</small>}
      {checking&&<small role="status">Mithu is checking. You can keep playing.</small>}
      <button className="bar-button" type="button" onClick={closeTeach}>{result?"Back to the stage":"Keep playing"}</button>
    </section>:done&&<button className="bar-button" type="button" onClick={teach}>Teach Mithu</button>}
    <div className="stage-bar">
      <button className="bar-button" type="button" onClick={()=>setModeMenu(!modeMenu)} aria-expanded={modeMenu}>{watching?"Just watch":"I’ll do it"}</button>
      <TheatreMic scene={scene} language={language} live={live} autoOpen={autoMic} journal={journal} moveIds={moveIds}
        grading={grading} explain={teaching&&!result&&isIdeaId(idea)?idea:undefined} onGrade={grade} onThinking={setChecking} onBeforeOpen={silence}
        onCue={command} onRepair={setRepair} onMiss={()=>{setRepair(null);setMessage("Try again, or tap a prop.");}}/>
      <button className="bar-button stop" type="button" onClick={()=>stage.endStage("stop")}>Stop / Bas</button>
    </div>
    <VoiceRepair repair={repair} attempts={0} onChoice={command}/>
    {modeMenu&&<div className="chapter-modes">
      <button type="button" onClick={()=>{setModeMenu(false);watch();}}>Just watch</button>
      <button type="button" onClick={()=>{setModeMenu(false);setWatching(false);setHelp(undefined);}}>I’ll do it</button>
      <button type="button" onClick={()=>{setModeMenu(false);startHelp();}}>Help me</button>
      <button type="button" onClick={()=>{setModeMenu(false);explainWhy();}}>Why?</button>
      <button type="button" onClick={()=>{replace(openPack(pack));setModeMenu(false);setHelp(undefined);setAssisted(false);}}>Again</button>
      <button type="button" onClick={()=>{setModeMenu(false);tryMistake();}}>See Mithu’s try</button>
      <button type="button" onClick={()=>stage.endStage("bow")}>Bow Time</button>
    </div>}
  </section>;
}
