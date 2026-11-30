"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { checkIns, ideaCounts, registerFor, REGISTER_IDEAS, teachingTip, type IdeaMark, type Student } from "@/lib/journey";
import { markJourneySeen, useCallResult } from "@/lib/journeyStore";
import { DoodleDefs, Tape } from "./Doodles";
import { JourneyChits } from "./Pitch";
import { LogoSticker } from "./Stickers";

const MARKS: Record<IdeaMark, { glyph: string; title: string }> = {
  own: { glyph: "✓", title: "Explained in own words" },
  later: { glyph: "◌", title: "Not yet explained" },
  hear: { glyph: "?", title: "Couldn't hear" },
};

function RegisterRows({ rows, label }: { rows: readonly Student[]; label: string }) {
  return (
    <table className="register-table" aria-label={label}>
      <thead><tr><th scope="col">Roll</th><th scope="col">Name</th><th scope="col">Done</th>
        {REGISTER_IDEAS.map(({ id, en }) => <th key={id} scope="col">{en}</th>)}
      </tr></thead>
      <tbody>
        {rows.map((student) => (
          <tr key={student.roll} className={student.name === "Meena" || student.name === "You (live)" ? "meena-row" : undefined}>
            <td>{String(student.roll).padStart(2, "0")}</td>
            <th scope="row">{student.name}</th>
            <td><span aria-label={student.ideas ? "Participated" : "No call"}>{student.ideas ? "✓" : "—"}</span></td>
            {REGISTER_IDEAS.map(({ id }, index) => {
              const status = student.ideas?.[index];
              const mark = status ? MARKS[status] : null;
              return <td key={id}><span data-mark={status} aria-label={mark?.title ?? "No call"}>{mark?.glyph ?? "—"}</span></td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function StaffroomObjects() {
  return (
    <svg className="staffroom-objects" viewBox="0 0 390 192" aria-hidden="true">
      <g transform="rotate(-21 145 80)">
        <path d="M53 86l26-7h134l19 7-18 10H79z" fill="#b6323f" stroke="#6e2b29" strokeWidth="2.2" />
        <path d="M76 85h134m-4-5 2 15" stroke="#efa6a5" strokeWidth="2.2" />
        <path d="M53 86l16-3v8z" fill="#28364f" />
      </g>
      <g transform="translate(282 102) rotate(15)">
        <path d="M-20 9c-31-12-27-51-2-69 24-18 61-6 70 22 14 43-28 67-68 47Z" fill="#7f4d2f" opacity=".28" transform="translate(3 5)" />
        <path d="M-23 4c-27-13-23-49 1-65 24-16 58-6 68 22 13 38-31 60-69 43Z" fill="#f0dda9" stroke="#6a5849" strokeWidth="2" />
        <path d="M21-32c28-23 41 11 5 17" fill="none" stroke="#516485" strokeWidth="8" />
        <circle r="29" cy="-27" fill="#7891aa" stroke="#1b3fa0" strokeWidth="2" />
        <circle r="23" cy="-27" fill="#ab6536" stroke="#e9be91" strokeWidth="2" />
        <path d="M-16-33q15-13 31-5M-8-52c5-10-6-13 0-23m12 17c8-8-5-13 2-21" fill="none" stroke="#fff1ca" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g transform="translate(218 99) rotate(12)">
        <path d="M0 0 62 3l4 12-61 2L0 8Z" fill="#fff5d9" stroke="#75644d" strokeWidth="1.4" />
        <path d="M8 6l46 2" stroke="#b6ad9a" strokeWidth="1.1" />
      </g>
    </svg>
  );
}

export function TeacherDesk() {
  const result = useCallResult();
  const [english, setEnglish] = useState(false);
  const register = useMemo(() => registerFor(result), [result]);
  const counts = useMemo(() => ideaCounts(register), [register]);
  const checks = useMemo(() => checkIns(register), [register]);
  const tip = teachingTip(counts);
  const done = register.filter(({ ideas }) => ideas).length;

  useEffect(() => {
    markJourneySeen(1);
    markJourneySeen(4);
  }, []);

  return (
    <main className="follow-desk teacher-desk">
      <DoodleDefs boil={false} />
      <header className="follow-header">
        <Link href="/" aria-label="Mithu home"><LogoSticker /></Link>
        <JourneyChits current={4} compact />
      </header>
      <article className="register-book nb-shadow">
        <div className="register-heading">
          <div>
            <p className="ui font-bold uppercase tracking-[.17em] text-[#695044]">Class 4-B · Attendance register</p>
            <h1 className="hand text-[clamp(1.75rem,3.4vw,2.85rem)] font-bold leading-[1.04] text-ink">Water Cycle · Thursday</h1>
            <p className="hand text-xl font-bold text-ink">{done}/{register.length} did Mithu homework</p>
          </div>
          <div className="register-chapter" id="chapter">
            <p className="hand text-lg font-bold">This week&apos;s chapter: Water Cycle</p>
            <p className="ui">Set once on Monday · 2 min</p>
            <button type="button" className="translation-tab mt-2" aria-pressed={english} onClick={() => setEnglish(!english)}>English translation</button>
          </div>
        </div>

        <div className="register-spread">
          <section className="register-page">
            <div className="register-overview">
              <h2 className="hand text-2xl font-bold text-ink">What the class explained</h2>
              <div className="register-legend" aria-label="Chart key">
                <span><i data-mark="own" /> Own words ✓</span><span><i data-mark="later" /> Not yet</span><span><i data-mark="hear" /> Couldn&apos;t hear</span>
              </div>
              <ol className="register-bars">
                {counts.map((idea) => (
                  <li key={idea.id}>
                    <span className="hand font-bold text-ink">{idea.en}</span>
                    <div className="register-bar" role="img" aria-label={`${idea.en}: ${idea.own} own words, ${idea.later} not yet, ${idea.hear} couldn't hear`}>
                      {(["own", "later", "hear"] as const).map((mark) => idea[mark] > 0 && <span key={mark} data-mark={mark} style={{ flexGrow: idea[mark] }}>{idea[mark]}</span>)}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <RegisterRows rows={register.slice(0, 15)} label="Class 4-B, roll numbers 1 to 15" />
          </section>

          <section className="register-page">
            <div className="register-overview register-actions">
              <div className="register-checkins">
                <h2 className="hand text-xl font-bold">{english ? "Check in with" : "Inhe dekh lijiye"}</h2>
                <ul>{checks.map((check) => <li key={check.name}><strong>{check.name}</strong> · <span lang={english ? "en" : "hi"}>{english ? check.en : check.hi}</span></li>)}</ul>
              </div>
              <div className="register-tip sticky-note">
                <Tape style={{ top: -8, left: "32%", width: 55, height: 15, transform: "rotate(6deg)" }} />
                <h2 className="hand text-xl font-bold text-ink">{english ? "Today's teaching tip" : "Aaj ka teaching tip"}</h2>
                <p className="ui text-[15px] leading-snug" lang={english ? "en" : "hi"}>{english ? tip.en : tip.hi}</p>
              </div>
            </div>
            <RegisterRows rows={register.slice(15)} label={`Class 4-B, roll numbers 16 to ${register.length}`} />
          </section>
        </div>

        <footer className="register-footer">
          <p className="hand text-lg font-bold text-redpen">Reads in 1 minute. No notebooks to check.</p>
          <nav aria-label="Replay or return home">
            <Link href="/#answer" className="follow-chit hand">Replay the call</Link>
            <Link href="/" className="follow-chit hand">Back to start</Link>
          </nav>
        </footer>
      </article>
      <StaffroomObjects />
    </main>
  );
}
