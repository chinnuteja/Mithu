import {useSyncExternalStore} from "react";
import type {VoiceJournal,VoiceTrace} from "@/lib/voice/journal";

const empty:readonly VoiceTrace[]=[];
export function VoiceJournalView({journal}:{journal:VoiceJournal}){
  const rows=useSyncExternalStore(journal.subscribe,journal.get,()=>empty);
  return <details className="voice-journal">
    <summary>How Mithu heard you</summary>
    <p>Up to 10 recent turns. Only recognised command words are shown. Closing this panel clears them.</p>
    {rows.length===0?<p>No voice turns yet.</p>:<ol>{[...rows].reverse().map((turn,i)=><li key={i}>
      <b>{turn.transcript}</b>
      <small>{turn.layer} · {turn.intent} · {turn.action}</small>
      <span>{turn.change}</span>
      <small>End → request {turn.timing.speechEndToRequestMs} ms · STT {turn.timing.sttMs} ms · Understanding {turn.timing.understandingMs} ms · Stage {turn.timing.stageMs} ms · Total {turn.timing.totalMs} ms</small>
    </li>)}</ol>}
  </details>;
}
