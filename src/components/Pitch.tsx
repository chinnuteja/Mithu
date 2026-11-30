import { DoodleIcon, Tape, type DoodleIconKind } from "./Doodles";

const STEPS: { icon: DoodleIconKind; text: string; tilt: number }[] = [
  { icon: "book", text: "Teacher picks the chapter once", tilt: -3 },
  { icon: "call", text: "Child teaches Mithu on a call", tilt: 2 },
  { icon: "voice", text: "Parent gets a voice note in their language", tilt: -1.5 },
  { icon: "teacher", text: "Teacher sees who really understood", tilt: 2.5 },
];

/** The pitch, handwritten on a sticky note taped to the desk. */
export function PitchNote({ compact = false }: { compact?: boolean }) {
  return (
    <div className="drop relative">
      <div className={`sticky-note relative ${compact ? "px-4 pb-4 pt-5" : "w-[520px] px-9 pb-9 pt-10"}`} style={{ transform: "rotate(-1.8deg)" }}>
        <p className="ui text-[12px] font-semibold uppercase tracking-[0.2em] text-[#7a6420]">India Runs on Voice · Education</p>
        <h1 className={`hand mt-2 font-bold leading-[1.02] text-ink ${compact ? "text-[30px]" : "text-[56px]"}`}>
          Your child teaches.
          <br />
          <span className="text-redpen">Mithu learns.</span>
        </h1>
        <p className={`hand leading-snug text-[#2a3a78] ${compact ? "mt-2 text-[15.5px]" : "mt-4 text-[22px]"}`}>
          A 5-minute voice homework call. Mithu memorised the textbook but understands nothing, so your child has to explain it in their own words.
        </p>
      </div>
      <Tape style={{ left: "42%", top: -10, transform: "rotate(-4deg)" }} />
    </div>
  );
}

/** The 4-step journey as paper chits; step 2 (what this demo shows) is circled in crayon. */
export function JourneyChits() {
  return (
    <ol className="flex items-start gap-3" aria-label="How Mithu works">
      {STEPS.map((s, i) => (
        <li key={s.icon} className="drop relative" style={{ transform: `rotate(${s.tilt}deg)` }} aria-current={i === 1 ? "step" : undefined}>
          <div className="chit flex h-[124px] w-[128px] flex-col gap-1 px-3 pb-3 pt-3">
            <div className="flex items-center justify-between">
              <DoodleIcon kind={s.icon} className="h-9 w-9" />
              <span className="hand text-[18px] font-bold text-[#9aa3bd]">{i + 1}</span>
            </div>
            <p className="hand text-[15.5px] leading-[1.15] text-ink">{s.text}</p>
          </div>
          {i === 1 && (
            <>
              <svg viewBox="0 0 150 146" className="pointer-events-none absolute -left-[11px] -top-[12px] h-[146px] w-[150px]" aria-hidden>
                <path
                  d="M76 6 C 120 4, 146 30, 144 70 C 142 116, 110 140, 70 140 C 26 138, 4 110, 6 70 C 8 32, 34 8, 84 10 C 100 12, 112 16, 120 22"
                  fill="none"
                  stroke="#D7263D"
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  filter="url(#crayon)"
                />
              </svg>
              <span className="hand absolute -top-[30px] left-[30px] -rotate-6 text-[22px] font-bold text-redpen">DEMO</span>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}

/** "Pick up! (90 sec)" with a scribbled arrow towards the phone. */
export function PickUpArrow() {
  return (
    <div className="pointer-events-none relative h-[170px] w-[470px]" aria-hidden>
      <p className="hand absolute left-0 top-[86px] -rotate-3 text-[34px] font-bold text-redpen">
        Pick up! <span className="text-[24px]">(90 sec)</span>
      </p>
      <svg viewBox="0 0 470 170" className="absolute inset-0 h-full w-full" style={{ overflow: "visible" }}>
        <g fill="none" stroke="#D7263D" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M236 112 C 300 130, 380 126, 430 70 C 438 60, 444 48, 448 36" />
          <path d="M430 46 L 449 33 L 456 56" />
          <path d="M240 122 C 300 140, 376 136, 424 92" opacity=".5" strokeWidth={2} />
        </g>
      </svg>
    </div>
  );
}
