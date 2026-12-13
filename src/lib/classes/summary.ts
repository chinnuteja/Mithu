import {ideaIds,ideaOwners,misconceptions,type Misconception} from "../explainRubric.ts";
import type {ShowId as Scene} from "../../packs/ids.ts";
import type {ClassRoster} from "./contract.ts";
import {notebookName} from "../profiles.ts";

export const performanceColumns=["alone","with help","watched","no action evidence"] as const;
export const explanationColumns=["explained","not yet","couldn't judge","not checked"] as const;
export const columns=[...performanceColumns,...explanationColumns,"no visit"] as const;
export type Column=typeof columns[number];

export function chapterSummary(roster:ClassRoster,scene:Scene){
  const rows=ideaIds.filter(id=>ideaOwners[id]===scene).map(idea=>({
    idea, students:Object.fromEntries(columns.map(label=>[label,[]])) as unknown as Record<Column,{id:string;name:string}[]>,
  }));
  const detected=new Map<Misconception,Set<string>>();
  let participated=0;
  for(const {notebook,visits} of roster){
    const matching=visits.filter(visit=>visit.scene===scene).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
    const current=matching.flatMap(visit=>visit.rows);
    const hadVisit=matching.length>0;
    if(hadVisit)participated++;
    const child={id:notebook.id,name:notebookName(notebook)};
    for(const row of rows){
      if(!hadVisit){row.students["no visit"].push(child);continue;}
      const history=current.filter(result=>result.idea===row.idea);
      const action=history.findLast(result=>result.action)?.action;
      const explanation=history.findLast(result=>result.explanation);
      row.students[action??"no action evidence"].push(child);
      const check=explanation?.explanation;
      row.students[check==="said"?"explained":check??"not checked"].push(child);
      if(explanation?.misconception){
        const pupils=detected.get(explanation.misconception)??new Set();
        pupils.add(child.id);detected.set(explanation.misconception,pupils);
      }
    }
  }
  const mostCommon=[...detected].map(([mistake,pupils])=>[mistake,pupils.size] as const).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
  const idea=mostCommon?rows.find(row=>Object.hasOwn(misconceptions[row.idea],mostCommon[0]))?.idea:undefined;
  return {rows,mostCommon,idea,participated,enrolled:roster.length};
}

const miniLesson:Partial<Record<Misconception,string>>={
  "return-whole-note":"Hand a pupil ₹20 for a ₹13 item. Ask them to put the price in a till before returning anything to the customer.",
  "add-price":"Use a ₹15 item and a ₹20 note. Put ₹15 aside, count what is left, then add the two parts to check the note.",
  "keep-too-much":"Put ₹9 down for a customer due ₹7. Ask which coin to take back and have the class check the final amount.",
  "leaky-spoon":"Compare two empty cups in the same room. Chill one, leave the other warm, and ask pupils to predict where the outside gets wet.",
  "heat-makes-drops":"Put a warm and chilled spoon side by side for the same time. Ask for a prediction before showing the result.",
  "different-conditions":"Let pupils change the spoon temperature and keep the room and waiting time the same. Ask why those conditions matter.",
};
export function nextClassActivity(summary:ReturnType<typeof chapterSummary>,scene:Scene,chapterTip:string){
  if(!summary.participated)return {
    reason:"No visits have been shared for this chapter yet.",
    action:"Invite the class to try the show. Use this starter activity while you wait for their first results.",
    starter:chapterTip,
  };
  const activity=summary.mostCommon&&miniLesson[summary.mostCommon[0]];
  if(activity)return {action:activity,reason:undefined,starter:undefined};
  const focus=summary.rows.find(row=>row.idea===(scene==="stall"?"exact-change":scene==="water"?"notice-droplets":undefined))??summary.rows[0];
  const hasCheck=focus&&explanationColumns.slice(0,3).some(column=>focus.students[column].length);
  if(!hasCheck)return {action:chapterTip,reason:"No spoken explanations were assessed for this idea. Ask one pupil to explain their reasoning aloud.",starter:undefined};
  if(focus.students["couldn't judge"].length&&!focus.students["not yet"].length)
    return {action:chapterTip,reason:"Some explanations could not be assessed. Listen to a fresh explanation in class.",starter:undefined};
  if(focus.students["with help"].length||focus.students["not yet"].length)
    return {action:chapterTip,reason:"Some work was supported or needs a further explanation. Try a fresh example together.",starter:undefined};
  return {action:chapterTip,reason:"Use a different example to check whether the idea carries over.",starter:undefined};
}
