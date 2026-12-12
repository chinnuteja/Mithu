import {accepted,blocked,difficulties,select,type Recipe} from "./recipe.ts";
type Scene={id:string;lines:{id:string;speaker:string}[];choices:Record<string,string>};
export type StoryParams={first:string;scenes:Scene[];alternateEntrances?:string[]};
type State={config:StoryParams;scene:Scene;line:number};
type Action={action:"say";line:string;speaker:string}|{action:"choose";choice:string};
function scene(config:StoryParams,id:string){return config.scenes.find(s=>s.id===id);}
export const storyRecipe:Recipe<State,Action,StoryParams>={
  id:"story",difficulties,
  start(config){
    const entry=scene(config,config.first);
    if(!entry||new Set(config.scenes.map(s=>s.id)).size!==config.scenes.length)throw new RangeError("Unknown story entry or duplicate scene");
    const done=new Set<string>(), active=new Set<string>();
    function validate(s:Scene){
      if(active.has(s.id))throw new RangeError("Story has a choice loop");
      if(done.has(s.id))return;
      active.add(s.id);
      for(const id of Object.values(s.choices)){const next=scene(config,id);if(!next)throw new RangeError("Choice has no destination");validate(next);}
      active.delete(s.id);done.add(s.id);
    }
    for(const s of config.scenes)validate(s);
    return {config,scene:entry,line:0};
  },
  goal:s=>s.line===s.scene.lines.length&&!Object.keys(s.scene.choices).length,
  apply(s,a){
    const next=s.scene.lines[s.line];
    if(a.action==="say")return next?.id===a.line&&next.speaker===a.speaker?accepted({...s,line:s.line+1},a.action,"match-speaker",...(s.line>0?["sequence-talk"]:[])):blocked(s,"Wait for the character’s line");
    const destination=a.action==="choose"&&Object.hasOwn(s.scene.choices,a.choice)?scene(s.config,s.scene.choices[a.choice]):undefined;
    return !next&&destination?accepted({...s,scene:destination,line:0},a.action,"choose-consequence"):blocked(s,"Choice is not available");
  },
  variants(p,seed,level){const entries=p.alternateEntrances?.filter(id=>scene(p,id));return level!=="intro"&&entries?.length?{...p,first:select(entries,seed)}:p;},
  solution(s){
    const steps:Action[]=[];let node=s.scene,offset=s.line;
    for(;;){
      steps.push(...node.lines.slice(offset).map(({id,speaker}):Action=>({action:"say",line:id,speaker})));
      const option=Object.entries(node.choices)[0];if(!option)return steps;
      steps.push({action:"choose",choice:option[0]});node=scene(s.config,option[1])!;offset=0;
    }
  },
  invariant:s=>scene(s.config,s.scene.id)===s.scene&&Number.isInteger(s.line)&&s.line>=0&&s.line<=s.scene.lines.length,
};
