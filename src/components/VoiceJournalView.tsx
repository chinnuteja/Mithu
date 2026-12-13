import {useSyncExternalStore} from "react";
import type {VoiceJournal,VoiceTrace} from "@/lib/voice/journal";

const empty:readonly VoiceTrace[]=[];
const sources={sarvam:"Sarvam transcription",device:"On-device recognition",fixture:"Test fixture"};
const layers={local:"Local rules",AI:"Model classification",repair:"Clarification",grading:"Explanation check","rule-blocked":"Blocked by the engine"};
const ms=(n:number|undefined)=>n===undefined?"—":n+" ms";

export function VoiceJournalView({journal}:{journal:VoiceJournal}){
  const rows=useSyncExternalStore(journal.subscribe,journal.get,()=>empty);
  return <details className="voice-journal">
    <summary>How Mithu heard you</summary>
    <p>Up to ten recent turns. The panel shows actions, outcomes and timing. Closing it clears the history.</p>
    {rows.length===0?<p>No voice turns yet.</p>:<ol>{[...rows].reverse().map((turn,i)=><li key={i}>
      <strong>{turn.action}</strong>
      <small>{turn.source?sources[turn.source]:"No recognition result"} · {layers[turn.layer]}{turn.engine?" · "+turn.engine:""}</small>
      <span>{turn.change}</span>
      {turn.shop&&<dl>
        <dt>Customer’s hand</dt><dd>₹{turn.shop.before} → ₹{turn.shop.after}</dd>
        <dt>Change owed</dt><dd>₹{turn.shop.owed}</dd>
        <dt>Planned moves</dt><dd>{turn.shop.plan.join(" · ")||"None available"}</dd>
        <dt>Evidence from this instruction</dt>
        <dd>{turn.shop.evidence.map(item=>item.replaceAll("-"," ")).join(" · ")||"No new action evidence"}</dd>
      </dl>}
      <small>Speech tail {ms(turn.timing.speechEndToRequestMs)} · STT {ms(turn.timing.sttMs)} · Understanding {ms(turn.timing.understandingMs)} · Stage dispatch {ms(turn.timing.stageMs)} · Total {ms(turn.timing.totalMs)}</small>
    </li>)}</ol>}
  </details>;
}
