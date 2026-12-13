import Link from "next/link";
import type {Metadata} from "next";
import {InsideSimulation} from "@/components/InsideSimulation";
import {insideFacts} from "@/lib/insideFacts";
import "@/components/theatre.css";
import "@/components/adultReports.css";

export const metadata:Metadata={title:"Inside Mithu"};
export const dynamic="force-static";

const n=(value:number)=>value.toLocaleString("en-IN");

export default function InsidePage(){
  const {voice,simulation,review,explanationFixtures}=insideFacts();
  const pipeline=[
    ["Speech","The child taps the mic. Sarvam turns the words into text, or the child just taps the props."],
    ["Interpretation","Local rules read the direction. “Bas” stops first. Negations, corrections and odd numbers are held or offered as two choices. No AI model is used."],
    ["Rules engine","A pure state machine decides if the move is legal. Watch, play and simulation all use the same engine."],
    ["Evidence","Each idea is recorded as done alone, with help or watched. An explanation counts only if it was actually checked."],
    ["Parent and teacher","A receipt stays on the family’s device. A teacher sees dated results only if the family joins a class."],
  ];
  const measured:[string,string,string][]=[
    [`${voice.passed}/${voice.total}`,`Spoken directions in ${voice.languages} language styles (English, Hindi, Roman Hindi, Hinglish, Kannada) routed to the expected action or a two-choice question.`,"Authored test fixtures · scored for this build"],
    ["23/23","Off-script probes that must not move anything: “don’t give five”, “give five, no, two”, “give 2.5”, “paanch mat do”.","Authored test fixtures · release check"],
    ["29/30","Synthetic voice clips through Sarvam speech-to-text, then the router.","Synthetic speech clips · earlier run, before this week’s voice-safety changes"],
    [n(simulation.runs),`Simulated playthroughs of all ${simulation.packs} shows: ${n(simulation.goals)} reached the goal, ${simulation.deadEnds} dead ends, ${simulation.violations} rule violations.`,"Simulations · run for this build"],
    ["177 + 7","Automated tests, plus 7 phone-sized browser checks of the demo path, off-script speech and voice failures.","Automated tests · release check"],
    [`151/${explanationFixtures}`,"Explanation checks agreed with the label a person gave. This feature is off in this build.","Authored test fixtures · one model run"],
  ];
  return <main className="theatre-report"><article className="report-paper adult-report inside-page">
    <Link className="report-back" href="/">← Mithu’s Paper Theatre</Link>
    <h1>Inside Mithu</h1>
    <p className="kicker">For mentors</p>
    <p className="inside-lede">A child directs this week’s lesson as a paper play, by voice or touch, and teaches Mithu, a confidently wrong parrot. Grown-ups see what the child actually did, idea by idea.</p>

    <h2 className="inside-h">How a turn travels</h2>
    <ol className="inside-pipeline">{pipeline.map(([title,text])=><li key={title}><strong>{title}</strong><span>{text}</span></li>)}</ol>

    <h2 className="inside-h">What we measured</h2>
    <ul className="inside-numbers">{measured.map(([value,what,kind])=><li key={kind+value}><b>{value}</b><span>{what}</span><small>{kind}</small></li>)}</ul>

    <section className="inside-unproven" aria-labelledby="inside-unproven-title">
      <h2 id="inside-unproven-title">Not proven yet</h2>
      <ul>
        <li><b>No children have tested Mithu yet.</b> Every number above comes from adults, scripts or simulations.</li>
        <li>{n(review.lines)} Hindi and Kannada lines in the shows need review by fluent speakers.</li>
        <li>{review.drafts.length} of {review.shows} shows are drafts awaiting teacher review: {review.drafts.join(", ")}.</li>
        <li>Recognition of real children’s speech in noisy rooms has not been measured.</li>
      </ul>
    </section>

    <section className="inside-inspect" aria-labelledby="inside-inspect-title">
      <h2 id="inside-inspect-title">Inspect a real turn</h2>
      <p>Play a show with the mic on, then open <b>Grown-ups → How Mithu heard you</b>. Each turn shows the recognition path, the action, what the rules engine did and the timings. Your words are not stored.</p>
      <Link className="inside-link" href="/?mode=live">Open the theatre →</Link>
    </section>

    <InsideSimulation/>

    <p className="inside-small">See <code>docs/ARCHITECTURE.md</code> and <code>docs/RISKS-AND-EVALUATION.md</code> in the repository for detail.</p>
  </article></main>;
}
