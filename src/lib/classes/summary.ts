import {ideaIds,ideaOwners,type IdeaId,type Misconception} from "../explainRubric.ts";
import type {Scene} from "../propBox.ts";
import type {ClassRoster} from "./contract.ts";
import {notebookName} from "../profiles.ts";

export const columns=["alone","with help","watched","explained","not yet","couldn't judge","no visit"] as const;
export type Column=typeof columns[number];

export function chapterSummary(roster:ClassRoster,scene:Scene){
  const rows=ideaIds.filter(id=>ideaOwners[id]===scene).map(idea=>({
    idea, students:Object.fromEntries(columns.map(label=>[label,[]])) as unknown as Record<Column,{id:string;name:string}[]>,
  }));
  const detected=new Map<Misconception,number>();
  for(const {notebook,visits} of roster){
    const current=visits.filter(visit=>visit.scene===scene).flatMap(visit=>visit.rows);
    const hadVisit=visits.some(visit=>visit.scene===scene);
    const child={id:notebook.id,name:notebookName(notebook)};
    for(const row of rows){
      if(!hadVisit){row.students["no visit"].push(child);continue;}
      const history=current.filter(result=>result.idea===row.idea);
      const action=history.findLast(result=>result.action)?.action;
      const explanation=history.findLast(result=>result.explanation);
      if(action)row.students[action].push(child);
      if(explanation?.explanation)row.students[explanation.explanation==="said"?"explained":explanation.explanation].push(child);
      if(explanation?.misconception)detected.set(explanation.misconception,(detected.get(explanation.misconception)??0)+1);
    }
  }
  const mostCommon=[...detected].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
  const idea=mostCommon?rows.find(row=>ideaForMistake(row.idea,mostCommon[0]))?.idea:undefined;
  return {rows,mostCommon,idea};
}

const mistakeIdea:Record<Misconception,IdeaId[]>={
  "wrong-direction":["move-coin"],"return-whole-note":["exact-change"],"add-price":["exact-change"],
  "keep-too-much":["notice-excess"],"leaky-spoon":["notice-droplets"],"heat-makes-drops":["notice-droplets"],
  "different-conditions":["change-temperature","fair-comparison"],
};
function ideaForMistake(idea:IdeaId,mistake:Misconception){return mistakeIdea[mistake].includes(idea);}
