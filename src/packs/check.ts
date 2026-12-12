import type {z} from "zod";
import {builderRecipe} from "../engine/builder.ts";
import {clockRecipe} from "../engine/clock.ts";
import {experimentRecipe} from "../engine/experiment.ts";
import {journeyRecipe} from "../engine/journey.ts";
import {judgeRecipe} from "../engine/judge.ts";
import {shopRecipe} from "../engine/shop.ts";
import {sorterRecipe} from "../engine/sorter.ts";
import {storyRecipe} from "../engine/story.ts";
import {select,type Difficulty,type Recipe} from "../engine/recipe.ts";
import {packSchema,recipeSchemas,type ChapterPack} from "./schema.ts";

function driver<S extends object,A,P>(recipe:Recipe<S,A,P>,config:z.ZodType<P>,action:z.ZodType<A>){
  return (raw:unknown,variant?:{seed:number;level:Difficulty})=>{
    const params=config.parse(raw);
    const settings=variant?recipe.variants(params,variant.seed,variant.level):params;
    let state=recipe.start(settings);
    return {
      settings,
      state:()=>state,
      apply(input:unknown){
        const parsed=action.safeParse(input);
        if(!parsed.success)return {ok:false as const,reason:"Invalid action shape"};
        const result=recipe.apply(state,parsed.data);
        state=result.state;
        return result;
      },
      valid:()=>recipe.invariant(state),
      goal:()=>recipe.goal(state),
      solution:():readonly unknown[]=>recipe.solution(state),
      key:()=>JSON.stringify(state,(key,value)=>key==="history"?undefined:value),
    };
  };
}
const drivers={
  shop:driver(shopRecipe,recipeSchemas.shop.config,recipeSchemas.shop.action),
  experiment:driver(experimentRecipe,recipeSchemas.experiment.config,recipeSchemas.experiment.action),
  builder:driver(builderRecipe,recipeSchemas.builder.config,recipeSchemas.builder.action),
  sorter:driver(sorterRecipe,recipeSchemas.sorter.config,recipeSchemas.sorter.action),
  clock:driver(clockRecipe,recipeSchemas.clock.config,recipeSchemas.clock.action),
  journey:driver(journeyRecipe,recipeSchemas.journey.config,recipeSchemas.journey.action),
  story:driver(storyRecipe,recipeSchemas.story.config,recipeSchemas.story.action),
  judge:driver(judgeRecipe,recipeSchemas.judge.config,recipeSchemas.judge.action),
};
type Player=ReturnType<typeof drivers[keyof typeof drivers]>;
export const openPack=(p:ChapterPack,variant?:{seed:number;level:Difficulty},config:unknown=p.recipe.config)=>
  drivers[p.recipe.id](config,variant);
const players=["correct","careless","confused","random"] as const;

export function validatePack(input:unknown,exists:(path:string)=>boolean){
  const p=packSchema.parse(input);
  const issues:string[]=[];
  const missingTranslations:string[]=[];
  for(const [id,line] of Object.entries(p.lines)){
    if(line.missing.length)missingTranslations.push(id+": "+line.missing.join(", "));
    for(const tr of Object.values(line.translations)){
      if(tr?.audio&&!exists("public"+tr.audio))issues.push("Missing audio "+tr.audio);
    }
  }
  for(const name of p.art.assets){
    if(!exists(name.startsWith("/")?"public"+name:name))issues.push("Missing art "+name);
  }
  for(const idea of p.ideas){
    const run=openPack(p);
    let found=false;
    for(const a of idea.proof){
      const result=run.apply(a);
      if(!result.ok){issues.push(idea.id+" proof blocked: "+result.reason);break;}
      if(!run.valid()){issues.push(idea.id+" proof broke a rule");break;}
      found ||= result.evidence.some(e=>e.ideaId===idea.id&&idea.evidenceActions.includes(e.action));
    }
    if(!found)issues.push("Unreachable idea "+idea.id);
  }
  for(const m of p.misconceptions){
    const run=openPack(p);
    if(m.setup.some(a=>!run.apply(a).ok)||((run.apply(m.action).ok?"accepted":"blocked")!==m.expected)||!run.valid())
      issues.push("Invalid misconception: "+m.description);
  }
  for(const [label,moves,config] of [
    ["Watch",p.watch.steps.flatMap(s=>s.moves),p.recipe.config],
    ["Help",p.help.moves,p.help.config??p.recipe.config],
  ] as const){
    const run=openPack(p,undefined,config);
    for(const move of moves)if(!run.apply(move).ok||!run.valid())issues.push(label+" contains a blocked move or broken rule");
    if(moves.length&&!run.goal())issues.push(label+" does not reach its goal");
  }
  return {pack:p,issues,missingTranslations};
}

function complete(run:Player,report:Simulation){
  for(const move of run.solution()){
    if(!run.apply(move).ok){report.deadEnds++;return;}
    if(!run.valid()){report.violations++;return;}
  }
  if(run.goal())report.goals++;
  else{report.unreachableGoals++;report.deadEnds++;}
}
type Simulation = {runs:number;goals:number;deadEnds:number;unreachableGoals:number;violations:number;loops:number;blockedMoves:number;distinctVariants:number};
export function simulatePack(p:ChapterPack,seeds=200):Simulation{
  const report={runs:0,goals:0,deadEnds:0,unreachableGoals:0,violations:0,loops:0,blockedMoves:0,distinctVariants:0};
  const variants=new Set<string>();
  const candidate=[...p.misconceptions.map(m=>m.action),...p.ideas.flatMap(i=>i.proof),{action:"unknown"}];
  for(let seed=0;seed<seeds;seed++){
    const level=p.difficulty[seed%p.difficulty.length];
    for(const persona of players){
      report.runs++;
      let run:Player;
      try{run=openPack(p,{seed,level});}catch{report.violations++;continue;}
      variants.add(JSON.stringify(run.settings));
      if(!run.valid()){report.violations++;continue;}
      const seen=new Map<string,number>([[run.key(),1]]);
      const detours=persona==="correct"?0:persona==="confused"?3:persona==="careless"?2:8;
      for(let i=0;i<detours;i++){
        const move=persona==="confused"?p.misconceptions[0].action:
          persona==="careless"?p.misconceptions[i%p.misconceptions.length].action:select(candidate,seed*13+i*29);
        if(!run.apply(move).ok)report.blockedMoves++;
        if(!run.valid()){report.violations++;break;}
        const key=run.key(),hits=(seen.get(key)??0)+1;
        seen.set(key,hits);
        if(hits>=3){report.loops++;break;}
      }
      if(run.valid())complete(run,report);
    }
  }
  report.distinctVariants=variants.size;
  return report;
}
