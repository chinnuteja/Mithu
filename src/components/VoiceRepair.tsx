import {cueLabel,type Repair,type TurnCue} from "@/lib/voice/router";

export function VoiceRepair({repair,attempts,onChoice,onHelp,label}:{repair:Repair|null;attempts:number;onChoice:(c:TurnCue)=>void;onHelp?:()=>void;label?:(cue:TurnCue)=>string|undefined}){
  if(!repair&&attempts<2)return null;
  return <div className="voice-repair" role="group" aria-label={repair?"This one, or this one?":"Tap choices"}>
    <strong>{repair?"This one, or this one?":"Tap a choice to carry on."}</strong>
    {repair?.choices.map((c,i)=><button key={i} type="button" data-voice-repair-choice onClick={()=>onChoice(c)}>
      <span aria-hidden="true">{c.action==="cold"?"❄":c.action==="warm"?"☀":c.action==="give"||c.action==="take"?"🪙":"◇"}</span>
      {label?.(c)??cueLabel(c)}
    </button>)}
    {!repair&&onHelp&&<button type="button" onClick={onHelp}>Help me</button>}
  </div>;
}
