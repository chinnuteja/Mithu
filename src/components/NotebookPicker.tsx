"use client";

import {useState} from "react";
import {marks,notebookName,type Mark,type Notebook,type NotebookIndex} from "@/lib/profiles";

export function NotebookPicker({index,choose,create}:{index:NotebookIndex;choose:(id:string)=>void;create:(notebook:Notebook)=>void}) {
  const [adding,setAdding]=useState(false);
  const [nickname,setNickname]=useState("");
  const first=index.notebooks.length===0;
  return <section className="notebook-picker" aria-label="Notebooks">
    <h2>{first?"Pick your notebook mark":"Your notebooks"}</h2>
    {!first&&<div className="notebook-marks">{index.notebooks.map(notebook=>
      <button key={notebook.id} type="button" aria-pressed={index.active===notebook.id} onClick={()=>choose(notebook.id)}>
        <span aria-hidden="true">{marks[notebook.mark]}</span>{notebookName(notebook)}
      </button>
    )}</div>}
    {first||adding?<form onSubmit={event=>event.preventDefault()}>
      <label>Nickname (optional)<input aria-label="Nickname (optional)" value={nickname} maxLength={20} autoComplete="off" onChange={event=>setNickname(event.target.value)}/></label>
      <div className="notebook-marks">{(Object.entries(marks) as [Mark,string][]).map(([mark,symbol])=>
        <button type="button" key={mark} aria-label={"Pick "+mark} onClick={()=>{
          create({id:crypto.randomUUID(),mark,nickname:nickname.trim()});setNickname("");setAdding(false);
        }}><span aria-hidden="true">{symbol}</span>{mark}</button>
      )}</div>
      {!first&&<button type="button" className="link-button" onClick={()=>setAdding(false)}>Cancel</button>}
    </form>:<button type="button" className="link-button" onClick={()=>setAdding(true)}>Add a notebook</button>}
  </section>;
}
