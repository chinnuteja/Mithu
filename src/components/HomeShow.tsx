"use client";

import {useState} from "react";
import {balanced,shopRecipe,type Coin,type Role} from "@/engine/shop";
import {packs,showCards,defaultShop,defaultExperiment,placeForShow} from "@/lib/theatre";
import type {Scene} from "@/lib/propBox";
import type {Cue} from "@/lib/theatreIntent";
import {tinku} from "@/lib/sounds";
import {ShopSet,SpoonSet,type Beat} from "./theatre/Sets";
import "./homeShow.css";

export function HomeShow({scene,keptNote,role,onExit}:{scene:Scene;keptNote:boolean;role:Role;onExit:()=>void}){
  const pack=packs[scene],deal=keptNote?"fifty":"ordinary";
  const [shop,setShop]=useState(()=>defaultShop(pack,deal,role));
  const [experiment,setExperiment]=useState(()=>defaultExperiment(pack));
  const [part,setPart]=useState<"customer"|"shopkeeper">("customer");
  const [prompt,setPrompt]=useState("");
  const [beat,setBeat]=useState<Beat>({kind:"none",n:0});
  function ring(){tinku("bell");setBeat(prev=>({kind:"bell",n:prev.n+1}));}
  function give(amount:Coin){
    setShop(current=>shopRecipe.apply(current,{action:"give",amount}).state);
    tinku(amount);setBeat(prev=>({kind:"tilt",n:prev.n+1}));
  }
  function act(cue:Cue){
    if(cue.action==="warm"||cue.action==="cold")setExperiment(current=>placeForShow(current,cue.action==="warm"?"warm":"cold"));
    if(cue.action==="give"&&"amount" in cue)give(cue.amount);
  }
  function reset(){
    setShop(defaultShop(pack,deal,role));setExperiment(defaultExperiment(pack));setPrompt("");
  }

  return <main className="home-show">
    <header><button type="button" onClick={onExit}>← Back</button><h1>Home Show</h1><strong className="home-mic">■ Mic off</strong></header>
    <div className="home-layout">
      <div className="home-set" inert aria-hidden="true">
        {scene==="stall"?<ShopSet shop={shop} note={shop.purse.length?"kept":"offering"} leave={balanced(shop)}
          speaker={null} talking={false} thinking={false} blockedCoin={null} coinFocus={0} tinku={beat} take={false}
          play={false} small={false} watching act={act} ring={ring} setTake={()=>{}}/>:
          <SpoonSet revealDelayMs={0} warm={!!experiment.setups.warm} cold={!!experiment.setups.cold} labels={{}}
            speaker={null} talking={false} thinking={false} focus={null} leak={false} stamp={false} tinku={beat}
            play={false} act={act} ring={ring}/>}
      </div>
      <section className="home-cues" aria-label="Cue paddles">
        <h2>{showCards[scene].title}</h2>
        {scene==="stall"?<>
          <div className="home-roles" aria-label="Pick a family role">
            <button type="button" aria-pressed={part==="customer"} onClick={()=>{setPart("customer");setPrompt("");}}>Customer</button>
            <button type="button" aria-pressed={part==="shopkeeper"} onClick={()=>{setPart("shopkeeper");setPrompt("");}}>Shopkeeper</button>
          </div>
          <button type="button" onClick={()=>setPrompt(part==="customer"?`One guava, please. Here’s ₹${shop.paid}.`:`The guava costs ₹${shop.price}. I’ll give you your change.`)}>Your line</button>
          <div className="home-roles">{([1,2,5] as const).map(amount=><button type="button" key={amount} onClick={()=>give(amount)}>Give ₹{amount}</button>)}</div>
        </>:<div className="home-roles">
          <button type="button" onClick={()=>act({action:"warm"})}>Warm spoon</button>
          <button type="button" onClick={()=>act({action:"cold"})}>Cold spoon</button>
        </div>}
        <p className="home-line" aria-live="polite">{prompt||(scene==="stall"?"Choose a role. Say your line to the family.":"Show your family what changes when you try each spoon.")}</p>
        <div className="home-roles"><button type="button" onClick={ring}>Ring for the bow</button><button type="button" onClick={reset}>Start again</button></div>
      </section>
    </div>
  </main>;
}
