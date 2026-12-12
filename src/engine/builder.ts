import {accepted,blocked,difficulties,select,type Recipe} from "./recipe.ts";
export type Part={id:string;units:number;shape:string};
export type BuilderParams={parts:Part[];target:number;shape?:string;examples?:number[]};
type State={config:BuilderParams;used:string[]};
type Action={action:"add"|"remove";part:string};
const total=(s:State)=>s.config.parts.filter(p=>s.used.includes(p.id)).reduce((n,p)=>n+p.units,0);
function solve(config:BuilderParams, target:number, excluded:string[]=[]){
  const sums=new Map<number,string[]>([[0,[]]]);
  for(const p of config.parts){
    if(excluded.includes(p.id)||config.shape&&p.shape!==config.shape)continue;
    for(const [n,ids] of [...sums]) if(n+p.units<=target&&!sums.has(n+p.units))sums.set(n+p.units,[...ids,p.id]);
  }
  return sums.get(target);
}
export const builderRecipe:Recipe<State,Action,BuilderParams>={
  id:"builder",difficulties,
  start(config){
    if(!Number.isSafeInteger(config.target)||config.target<1||new Set(config.parts.map(p=>p.id)).size!==config.parts.length||
      config.parts.some(p=>!Number.isSafeInteger(p.units)||p.units<1)||!solve(config,config.target))throw new RangeError("Invalid builder layout");
    return {config,used:[]};
  },
  goal:s=>total(s)===s.config.target,
  apply(s,a){
    const p=s.config.parts.find(p=>p.id===a.part);
    if(!p)return blocked(s,"Unknown part");
    if(a.action==="remove")return s.used.includes(p.id)?accepted({...s,used:s.used.filter(id=>id!==p.id)},a.action):blocked(s,"Part is not in the build");
    if(a.action!=="add"||s.used.includes(p.id)||s.config.shape&&p.shape!==s.config.shape||total(s)+p.units>s.config.target)
      return blocked(s,"Part cannot fit");
    const next={...s,used:[...s.used,p.id]};
    return accepted(next,a.action,"join-parts",...(this.goal(next)?["make-whole"]:[]));
  },
  solution(s){
    const keep=solve(s.config,s.config.target-total(s),s.used);
    return keep?keep.map(part=>({action:"add",part})):
      [...s.used.map((part):Action=>({action:"remove",part})),...solve(s.config,s.config.target)!.map((part):Action=>({action:"add",part}))];
  },
  variants(p,seed,level){
    const targets=p.examples?.filter(n=>Number.isSafeInteger(n)&&n>0&&solve(p,n)&&(level!=="intro"||n<=p.target));
    return targets?.length?{...p,target:select(targets,seed)}:p;
  },
  invariant:s=>new Set(s.used).size===s.used.length && s.used.every(id=>s.config.parts.some(p=>p.id===id&&(!s.config.shape||s.config.shape===p.shape)))&&total(s)<=s.config.target,
};
