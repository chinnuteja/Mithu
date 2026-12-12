import {accepted,blocked,difficulties,select,type Recipe} from "./recipe.ts";
type Case={id:string;options:string[];correct:string;reasons:string[]};
export type JudgeParams={cases:Case[];first?:string};
type State={config:JudgeParams;index:number;heard:boolean;verdict:string|null};
type Action={action:"hear"}|{action:"decide";option:string}|{action:"reason";reason:string};
export const judgeRecipe:Recipe<State,Action,JudgeParams>={
  id:"judge",difficulties,
  start(config){if(!config.cases.length||config.cases.some(c=>!c.options.includes(c.correct)||!c.reasons.length)||config.first&&!config.cases.some(c=>c.id===config.first))throw new RangeError("Invalid cases");return {config,index:config.first?config.cases.findIndex(c=>c.id===config.first):0,heard:false,verdict:null};},
  goal:s=>s.index===s.config.cases.length,
  apply(s,a){
    const c=s.config.cases[s.index];if(!c)return blocked(s,"All cases are complete");
    if(a.action==="hear")return s.heard?blocked(s,"Case already heard"):accepted({...s,heard:true},a.action,"hear-case");
    if(!s.heard)return blocked(s,"Hear the case first");
    if(a.action==="decide")return c.options.includes(a.option)?accepted({...s,verdict:a.option},a.action,...(a.option===c.correct?["choose-fairly"]:[])):blocked(s,"Unknown verdict");
    if(a.action==="reason"&&s.verdict===c.correct&&c.reasons.includes(a.reason))return accepted({...s,index:s.index+1,heard:false,verdict:null},a.action,"support-verdict");
    return blocked(s,"Choose a verdict and a reason that supports it");
  },
  variants(p,seed,level){return level!=="intro"?{...p,first:select(p.cases,seed).id}:p;},
  solution(s){return s.config.cases.slice(s.index).flatMap((c,i):Action[]=>[
    ...(i!==0||!s.heard?[{action:"hear"} as const]:[]),
    {action:"decide",option:c.correct},{action:"reason",reason:c.reasons[0]},
  ]);},
  invariant:s=>Number.isSafeInteger(s.index)&&s.index>=0&&s.index<=s.config.cases.length&&(!s.verdict||s.heard&&s.config.cases[s.index]?.options.includes(s.verdict)),
};
