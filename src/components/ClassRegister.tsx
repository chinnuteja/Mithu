"use client";

import Link from "next/link";
import {useEffect,useState} from "react";
import {classPost,readTeacher,saveTeacher} from "@/lib/classes/client";
import {classRosterSchema,teacherAccessSchema,type ClassRoster,type TeacherAccess} from "@/lib/classes/contract";
import {chapterSummary,explanationColumns,nextClassActivity,performanceColumns,type Column} from "@/lib/classes/summary";
import {misconceptions,type IdeaId} from "@/lib/explainRubric";
import {topicCopy} from "@/lib/parentEvidence";
import {allShowCards as showCards} from "@/lib/theatre";
import {allPacks as packs} from "@/packs/library";
import {isShowId,type ShowId as Scene} from "@/packs/ids";
import "./theatre.css";
import "./notebooks.css";
import "./adultReports.css";

export function ClassRegister(){
  const [classes,setClasses]=useState<TeacherAccess[]>([]);
  const [access,setAccess]=useState<TeacherAccess>();
  const [roster,setRoster]=useState<ClassRoster>();
  const [scene,setScene]=useState<Scene>("stall");
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  const [selection,setSelection]=useState<{idea:IdeaId;column:Column}>();
  async function refresh(next:TeacherAccess){
    const response=await classPost({action:"read",access:next});
    setRoster(classRosterSchema.parse((response as {roster:unknown}).roster));
  }
  useEffect(()=>{
    const restore=()=>{
      const known=readTeacher(),initial=known.at(-1);setClasses(known);setAccess(initial);
      if(initial)void refresh(initial).catch(()=>setStatus("The register is temporarily unavailable."));
    };
    restore();
  },[]);
  async function create(){
    if(busy)return;
    setBusy(true);setStatus("");
    try{
      const response=await classPost({action:"create"});
      const next=teacherAccessSchema.parse((response as {access:unknown}).access);
      saveTeacher(next);setClasses(readTeacher());setAccess(next);setSelection(undefined);setRoster([]);
    }catch(error){setStatus(error instanceof Error?error.message:"The register is unavailable.");}
    finally{setBusy(false);}
  }
  const summary=chapterSummary(roster??[],scene);
  const selected=selection?summary.rows.find(row=>row.idea===selection.idea)?.students[selection.column]:undefined;
  const mistake=summary.mostCommon&&summary.idea?misconceptions[summary.idea][summary.mostCommon[0]]:undefined;
  const next=nextClassActivity(summary,scene,packs[scene].teacher.tip);
  return <main className="theatre-report"><article className="report-paper evidence-page adult-report teacher-report">
    <Link className="report-back" href="/">← Mithu’s Paper Theatre</Link><h1>Teacher register</h1>
    {access?<><div className="register-head teacher-filter">
      <label>Class <select value={access.code} onChange={event=>{
        const choice=classes.find(item=>item.code===event.target.value);
        if(choice){setAccess(choice);setRoster(undefined);setSelection(undefined);void refresh(choice).catch(()=>setStatus("The register is temporarily unavailable."));}
      }}>{classes.map(item=><option key={item.code}>{item.code}</option>)}</select></label>
      <button className="link-button" type="button" onClick={create} disabled={busy}>Create another class</button>
      <button className="link-button" type="button" onClick={()=>{setStatus("");void refresh(access).catch(()=>setStatus("The register is temporarily unavailable."));}}>Refresh results</button>
      <label>Chapter <select value={scene} onChange={event=>{setSelection(undefined);if(isShowId(event.target.value))setScene(event.target.value);}}>
        {(Object.keys(showCards) as Scene[]).map(key=><option key={key} value={key}>{showCards[key].title}</option>)}
      </select></label>
    </div>
      {roster===undefined?<p>Loading class…</p>:<>
        <section className="tomorrow" aria-label="What to revisit tomorrow">
          <p className="tomorrow-kicker">Next lesson</p><h2>What to revisit tomorrow</h2>
          <p className="tomorrow-action">{next.action}</p>
          {mistake&&summary.mostCommon?<p className="tomorrow-observation"><strong>Spoken misconception</strong> {mistake} <span>({summary.mostCommon[1]} {summary.mostCommon[1]===1?"notebook":"notebooks"})</span></p>:<p className="tomorrow-observation">{next.reason}</p>}
          {next.starter&&<p className="tomorrow-observation">{next.starter}</p>}
        </section>
        <div className="participation"><strong>{summary.participated} / {summary.enrolled}</strong><span>notebooks have visited this chapter</span>
          <small>{summary.enrolled-summary.participated} with no visit</small></div>
        <p className="teacher-count-note">{roster.length} joined {roster.length===1?"notebook":"notebooks"}</p>
        <p className="teacher-count-note">Counts use each notebook’s latest recorded result for each idea. A notebook can appear in both columns.</p>
        {summary.rows.map(row=><section className="teacher-idea" key={row.idea}>
          <h2>{topicCopy[row.idea].en}</h2>
          <div className="teacher-dimensions">
            {([["Action evidence",performanceColumns],["Spoken explanation",explanationColumns]] as const).map(([label,list])=><div key={label}>
              <h3>{label}</h3>
              <div className="teacher-counts">{list.map(column=><button type="button" key={column}
                aria-pressed={selection?.idea===row.idea&&selection.column===column}
                onClick={()=>setSelection({idea:row.idea,column})}><strong>{row.students[column].length}</strong> {column}</button>)}</div>
            </div>)}
          </div>
        </section>)}
      </>}
      {selection&&<section className="notebook-picker" aria-label="Children in this count">
        <h2>{topicCopy[selection.idea].en} · {selection.column}</h2>
        {selected?.length?<ul>{selected.map(child=><li key={child.id}>{child.name}</li>)}</ul>:<p>No children in this count.</p>}
      </section>}
    </>:<><p>Create a class, then share the short code with families. This browser keeps access to the register.</p>
      <button type="button" className="bar-button" disabled={busy} onClick={create}>Create a class</button></>}
    <p role="status">{status}</p><Link href="/teacher?sample=1">View Sample class</Link>
  </article></main>;
}
