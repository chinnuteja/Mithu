import {accepted,blocked,difficulties,select,type Recipe} from "./recipe.ts";

export type Setup = "warm" | "cold";
export type LabelIdea = "vapour" | "cooling" | "droplets";
export type ExperimentParams = { air: string; observeMs: number; wetSetup: Setup; examples?: {air:string;observeMs:number}[] };
type SetupState = {air:string; elapsed:number};
type Sample = Record<Setup,SetupState|null>;
export type ExperimentState = {
  config:ExperimentParams; setups:Sample; history:Sample[]; labels:Partial<Record<LabelIdea,string>>;
};
export type ExperimentAction =
  | {action:"place"; setup:Setup; air?:string}
  | {action:"wait"; ms:number; setup?:Setup}
  | {action:"observe" | "undo"}
  | {action:"label"; idea:LabelIdea; words:string};
const setups = ["warm","cold"] as const;
export function observation(s:ExperimentState,setup:Setup) {
  const sample=s.setups[setup];
  return !sample || sample.elapsed<s.config.observeMs ? "pending" : setup===s.config.wetSetup ? "drops" : "dry";
}
export function fairTest(s:ExperimentState) {
  const {warm,cold}=s.setups;
  return !!(warm && cold && warm.air===cold.air && warm.elapsed===cold.elapsed && warm.elapsed>=s.config.observeMs);
}
export const experimentRecipe:Recipe<ExperimentState,ExperimentAction,ExperimentParams> = {
  id:"experiment",difficulties,
  start(config){
    if(!config.air||!setups.includes(config.wetSetup)||!Number.isSafeInteger(config.observeMs)||config.observeMs<1)
      throw new RangeError("Invalid experiment configuration");
    return {config,setups:{warm:null,cold:null},history:[],labels:{}};
  },
  apply(s,a){
    if(a.action==="place"){
      if(!setups.includes(a.setup)||!(a.air??s.config.air).trim())return blocked(s,"Unknown setup or air");
      return accepted({...s,setups:{...s.setups,[a.setup]:{air:a.air??s.config.air,elapsed:0}},history:[...s.history,s.setups]},a.action,"change-temperature");
    }
    if(a.action==="wait"){
      if(!Number.isSafeInteger(a.ms)||a.ms<1||a.ms>60_000||a.setup&&!setups.includes(a.setup)||!(a.setup?s.setups[a.setup]:s.setups.warm||s.setups.cold))
        return blocked(s,"No valid observation interval");
      const next={...s.setups};
      for(const k of setups){const sample=next[k];if(sample&&(!a.setup||a.setup===k))next[k]={...sample,elapsed:sample.elapsed+a.ms};}
      const state={...s,setups:next};
      return accepted(state,a.action,...(setups.some(k=>observation(s,k)==="pending"&&observation(state,k)!=="pending")?["notice-droplets"]:[]));
    }
    if(a.action==="observe")return fairTest(s)?accepted(s,a.action,"fair-comparison"):blocked(s,"Use the same air and waiting time");
    if(a.action==="undo"){
      const prev=s.history.at(-1);
      return prev?accepted({...s,setups:prev,history:s.history.slice(0,-1)},a.action):blocked(s,"Nothing to undo");
    }
    if(a.action==="label" && ["vapour","cooling","droplets"].includes(a.idea) && a.words.trim())
      return accepted({...s,labels:{...s.labels,[a.idea]:a.words}},a.action);
    return blocked(s,"Unknown experiment action");
  },
  goal:fairTest,
  variants(params,seed,level){
    const pool=params.examples?.filter(x=>level!=="intro"||x.observeMs<=params.observeMs);
    return pool?.length?{...params,...select(pool,seed)}:params;
  },
  solution(s){
    return fairTest(s)?[]:[
      {action:"place",setup:"warm"},{action:"place",setup:"cold"},
      ...Array.from({length:Math.ceil(s.config.observeMs/60_000)},(_,i):ExperimentAction=>
        ({action:"wait",ms:Math.min(60_000,s.config.observeMs-i*60_000)})),{action:"observe"},
    ];
  },
  invariant(s){return setups.every(k=>!s.setups[k]||!!s.setups[k]?.air && Number.isSafeInteger(s.setups[k]?.elapsed) && s.setups[k]!.elapsed>=0);},
};
