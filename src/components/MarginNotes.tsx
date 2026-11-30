"use client";

import type { NoteAnchor } from "@/lib/types";
import type { JudgeNoteEntry } from "@/lib/timeline";

/** Teacher's red pen: where each note sits in the margin, and what its arrow points at (page coordinates). */
const SPOTS: Record<NoteAnchor | "opening", { page: "left" | "right"; top: number; arrow?: string; head?: string; circle?: string }> = {
  opening: { page: "left", top: 66 },
  "left-strip": { page: "left", top: 190, arrow: "M64 206 C 76 204, 84 206, 94 210", head: "M86 203 L 95 210 L 85 215" },
  "left-stamp": {
    page: "left",
    top: 258,
    arrow: "M62 266 C 120 262, 180 252, 236 236",
    head: "M226 232 L 238 235 L 230 244",
  },
  "left-noise": { page: "left", top: 372, arrow: "M64 384 C 120 382, 200 330, 266 296", head: "M254 294 L 267 295 L 262 307" },
  "right-whatif": { page: "right", top: 106, arrow: "M64 120 C 80 124, 96 132, 108 140", head: "M98 138 L 109 141 L 103 131" },
  "right-ideas": { page: "right", top: 196, arrow: "M62 214 C 72 220, 80 226, 88 230", head: "M78 230 L 89 231 L 86 220" },
  "right-chai": { page: "right", top: 392, arrow: "M62 400 C 160 372, 310 384, 392 428", head: "M381 427 L 393 429 L 389 417" },
};

const WRITE_MS = 900;

function Note({ text, top, age, arrow, head, circle, faded = false }: { text: string; top: number; age: number; arrow?: string; head?: string; circle?: string; faded?: boolean }) {
  const p = Math.min(1, Math.max(0, age / WRITE_MS));
  const shown = Math.round(p * text.length);
  const arrowP = Math.min(1, Math.max(0, (age - WRITE_MS) / 400));
  return (
    <>
      <p
        className="hand left-[5px] w-[70px] text-[14.5px] font-bold leading-[1.08] text-redpen"
        style={{ top, transform: "rotate(-3deg)", transformOrigin: "left top", opacity: faded ? 0.4 : 1, transition: "opacity 250ms" }}
        aria-label={text}
      >
        <span aria-hidden>{text.slice(0, shown)}</span>
        <span aria-hidden className="opacity-0">
          {text.slice(shown)}
        </span>
      </p>
      {arrow && (
        <svg viewBox="0 0 470 520" className="pointer-events-none inset-0 h-full w-full" style={{ overflow: "visible", opacity: faded ? 0.4 : 1, transition: "opacity 250ms" }} aria-hidden>
          <g fill="none" stroke="#D7263D" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <path d={arrow} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - arrowP} />
            {head && arrowP >= 1 && <path d={head} />}
            {circle && <path d={circle} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - arrowP} opacity={0.8} />}
          </g>
        </svg>
      )}
    </>
  );
}

export function MarginNotes({ page, notes, now, opening, stripGone = false }: { page: "left" | "right"; notes: readonly JudgeNoteEntry[]; now: number; opening?: string; stripGone?: boolean }) {
  return (
    <>
      {opening && page === "left" && <Note text={opening} top={SPOTS.opening.top} age={now + WRITE_MS} />}
      {notes.map((n) => {
        const spot = n.anchor ? SPOTS[n.anchor] : undefined;
        if (!spot || spot.page !== page) return null;
        return <Note key={n.turnId} text={n.text} top={spot.top} age={now - n.at} arrow={spot.arrow} head={spot.head} circle={spot.circle} faded={stripGone && (n.anchor === "left-strip" || n.anchor === "left-stamp")} />;
      })}
    </>
  );
}
