"use client";
import {useEffect,useRef,useState} from "react";
import {simulatePack} from "@/packs/check";
import {allPacks} from "@/packs/library";

const SEEDS=25, PLAYERS=4;
type Result=ReturnType<typeof simulatePack>;

/** Runs the pack simulator in this browser on Guava Shop: the same pure rules engine the show uses. */
export function InsideSimulation(){
  const [seeds,setSeeds]=useState(0);
  const [result,setResult]=useState<Result|null>(null);
  const timer=useRef<number|undefined>(undefined);
  useEffect(()=>()=>window.clearTimeout(timer.current),[]);
  function run(){
    window.clearTimeout(timer.current);
    setResult(null);setSeeds(0);
    const step=(n:number)=>{
      // Each step re-runs seeds 0..n-1; the simulator is deterministic, so earlier runs repeat exactly.
      setResult(simulatePack(allPacks.stall,n));setSeeds(n);
      if(n<SEEDS)timer.current=window.setTimeout(()=>step(n+1),45);
    };
    step(1);
  }
  const running=seeds>0&&seeds<SEEDS;
  return <section className="inside-sim" aria-labelledby="inside-sim-title">
    <h2 id="inside-sim-title">Run a simulation</h2>
    <p>Plays Guava Shop {SEEDS*PLAYERS} times in this browser with the show’s own rules engine. Four kinds of player try each deal: correct, confused, careless and random. Nothing is sent anywhere.</p>
    <button type="button" className="inside-run" onClick={run} disabled={running}>{running?"Running…":result?"Run again":`Run ${SEEDS*PLAYERS} playthroughs`}</button>
    <div className="inside-meter" aria-hidden="true"><span style={{transform:`scaleX(${seeds/SEEDS})`}}/></div>
    <dl className="inside-results" aria-live="polite">
      <div><dt>Playthroughs</dt><dd>{result?.runs??0}</dd></div>
      <div><dt>Goal reached</dt><dd>{result?.goals??0}</dd></div>
      <div className={result?.deadEnds?"bad":undefined}><dt>Dead ends</dt><dd>{result?.deadEnds??0}</dd></div>
      <div className={result?.violations?"bad":undefined}><dt>Rule violations</dt><dd>{result?.violations??0}</dd></div>
      <div><dt>Illegal moves refused</dt><dd>{result?.blockedMoves??0}</dd></div>
      <div><dt>Different deals</dt><dd>{result?.distinctVariants??0}</dd></div>
    </dl>
    {result&&!running&&<p className="inside-small">{result.deadEnds||result.violations?"The simulator found a problem.":"Every simulated player could still reach the right change, and the engine never entered an impossible state."} This checks the rules, not whether children learn.</p>}
  </section>;
}
