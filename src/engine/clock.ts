import {accepted,blocked,difficulties,select,type Recipe} from "./recipe.ts";
export type ClockParams={start:number;target:number;task:"set"|"read"|"duration";examples?:number[]};
type State={config:ClockParams;minute:number;done:boolean};
type Action={action:"set"|"read"|"duration";minutes:number};
const valid=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<1440;
const elapsed=(p:ClockParams)=>(p.target-p.start+1440)%1440;
export const clockRecipe:Recipe<State,Action,ClockParams>={
  id:"clock",difficulties,
  start(config){if(!valid(config.start)||!valid(config.target))throw new RangeError("Clock uses minutes since midnight");return {config,minute:config.task==="read"?config.target:config.start,done:false};},
  goal:s=>s.done,
  apply(s,a){
    if(!valid(a.minutes))return blocked(s,"Minutes must fall within a day");
    if(a.action==="set"&&s.config.task==="set")return accepted({...s,minute:a.minutes,done:a.minutes===s.config.target},a.action,"set-time");
    if(a.action!==s.config.task||a.action==="set")return blocked(s,"That action does not match this clock task");
    const done=a.minutes===(a.action==="read"?s.minute:elapsed(s.config));
    return done?accepted({...s,done},a.action,a.action==="read"?"read-time":"elapsed-time"):blocked(s,"Check the time again");
  },
  variants(p,seed,level){const times=p.examples?.filter(n=>valid(n)&&(level!=="intro"||n%5===0));return times?.length?{...p,target:select(times,seed)}:p;},
  solution:s=>s.done?[]:[{action:s.config.task,minutes:s.config.task==="duration"?elapsed(s.config):s.config.target}],
  invariant:s=>valid(s.minute),
};
