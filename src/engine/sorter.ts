import {accepted,blocked,difficulties,select,type Recipe} from "./recipe.ts";
type Item={id:string;attributes:Record<string,string>};
export type SorterParams={items:Item[];groups:string[];rule:string;alternateRules?:string[]};
type State={config:SorterParams;placed:Record<string,string>};
type Action={action:"place";item:string;group:string}|{action:"remove";item:string};
const valid=(p:SorterParams,rule:string)=>p.items.every(item=>p.groups.includes(item.attributes[rule]));
export const sorterRecipe:Recipe<State,Action,SorterParams>={
  id:"sorter",difficulties,
  start(config){if(!config.items.length||new Set(config.items.map(i=>i.id)).size!==config.items.length||!valid(config,config.rule))throw new RangeError("Invalid sorting rule");return {config,placed:{}};},
  goal:s=>s.config.items.every(i=>Object.hasOwn(s.placed,i.id)),
  apply(s,a){
    const item=s.config.items.find(i=>i.id===a.item);
    if(!item)return blocked(s,"Unknown item");
    if(a.action==="remove"){
      if(!Object.hasOwn(s.placed,a.item))return blocked(s,"Item is not placed");
      const placed={...s.placed};delete placed[a.item];return accepted({...s,placed},a.action);
    }
    if(a.action!=="place"||!s.config.groups.includes(a.group)||item.attributes[s.config.rule]!==a.group)
      return blocked(s,"Group does not match the rule");
    if(Object.hasOwn(s.placed,a.item))return blocked(s,"Item is already placed");
    const placed={...s.placed,[a.item]:a.group};
    return accepted({...s,placed},a.action,"apply-rule",
      ...(new Set(Object.values(placed)).size>1?["separate-at-source"]:[]),
      ...(a.group==="reuse"?["reduce-reuse"]:[]));
  },
  variants(p,seed,level){const rules=p.alternateRules?.filter(r=>valid(p,r));return level!=="intro"&&rules?.length?{...p,rule:select(rules,seed)}:p;},
  solution:s=>s.config.items.filter(i=>!Object.hasOwn(s.placed,i.id)).map(i=>({action:"place",item:i.id,group:i.attributes[s.config.rule]})),
  invariant:s=>Object.entries(s.placed).every(([id,g])=>s.config.items.some(i=>i.id===id&&i.attributes[s.config.rule]===g)),
};
