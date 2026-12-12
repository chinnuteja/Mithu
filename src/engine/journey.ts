import {accepted,blocked,difficulties,select,type Recipe} from "./recipe.ts";
type Point=[number,number];
export type JourneyParams={width:number;height:number;start:Point;target:Point;walls:Point[];examples?:Point[]};
const directions={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]} as const;
type State={config:JourneyParams;point:Point;distance:number};
type Action={action:"walk";direction:keyof typeof directions;steps:number};
const key=([x,y]:Point)=>x+","+y;
const inside=(p:JourneyParams,at:Point)=>at.every(Number.isInteger)&&at[0]>=0&&at[1]>=0&&at[0]<p.width&&at[1]<p.height&&!p.walls.some(w=>key(w)===key(at));
function path(p:JourneyParams,from:Point){
  const queue:{at:Point;steps:Action[]}[]=[{at:from,steps:[]}], visited=new Set([key(from)]);
  for(const node of queue){
    if(key(node.at)===key(p.target))return node.steps;
    for(const direction of Object.keys(directions) as Action["direction"][]){
      const [x,y]=directions[direction], at:Point=[node.at[0]+x,node.at[1]+y];
      if(!inside(p,at)||visited.has(key(at)))continue;
      visited.add(key(at));queue.push({at,steps:[...node.steps,{action:"walk",direction,steps:1}]});
    }
  }
}
export const journeyRecipe:Recipe<State,Action,JourneyParams>={
  id:"journey",difficulties,
  start(config){if(![config.width,config.height].every(n=>Number.isInteger(n)&&n>=1&&n<=30)||!inside(config,config.start)||!inside(config,config.target)||!path(config,config.start))throw new RangeError("Unreachable journey");return {config,point:config.start,distance:0};},
  goal:s=>key(s.point)===key(s.config.target),
  apply(s,a){
    if(a.action!=="walk"||!Object.hasOwn(directions,a.direction)||!Number.isSafeInteger(a.steps)||a.steps<1||a.steps>Math.max(s.config.width,s.config.height))return blocked(s,"Choose a direction and step count");
    const [x,y]=directions[a.direction];let point=s.point;
    for(let i=0;i<a.steps;i++){point=[point[0]+x,point[1]+y];if(!inside(s.config,point))return blocked(s,"Path is blocked");}
    return accepted({...s,point,distance:s.distance+a.steps},a.action,"direct-route",...(a.steps>=2?["count-distance"]:[]),...(key(point)===key(s.config.target)?["reach-place"]:[]));
  },
  variants(p,seed,level){const targets=p.examples?.filter(target=>path({...p,target},p.start));return level!=="intro"&&targets?.length?{...p,target:select(targets,seed)}:p;},
  solution:s=>path(s.config,s.point)??[],
  invariant:s=>inside(s.config,s.point)&&Number.isSafeInteger(s.distance)&&s.distance>=0,
};
