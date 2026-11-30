"use client";

import type { CSSProperties } from "react";
import type { IdeaId } from "@/lib/types";
import { DRAW_MS, ERASE_MS, fired, progress, sunCover, type SceneState } from "@/lib/scene";
import type { JudgeNoteEntry } from "@/lib/timeline";
import { GoldStar, Stamp } from "./Doodles";
import { MarginNotes } from "./MarginNotes";

const INK = "#1B3FA0";
const PENCIL = "#6a6a6a";

/** A zig-zag scribble across a box, used as the crayon "colouring-in" reveal mask. */
function zig(x0: number, y0: number, x1: number, y1: number, rows: number): string {
  const h = (y1 - y0) / rows;
  let d = `M${x0} ${y0}`;
  for (let i = 0; i <= rows; i++) d += ` L${i % 2 ? x0 : x1} ${y0 + h * i + h / 2}`;
  return d;
}

interface IdeaArt {
  /** Outline drawn in ballpoint over the dotted pencil guide. */
  outline: string;
  /** Area coloured in with crayon. */
  fill?: string;
  /** Or a thick crayon stroke along a path (for arrows and lines). */
  crayonStroke?: string;
  color: string;
  box: [number, number, number, number];
  /** The child's words: up to two lines, and where they are written. */
  label: { x: number; y: number; size: number };
  /** Where the result mark goes after the call. */
  mark: { x: number; y: number };
}

const SUN_RAYS = "M150 110 L150 96 M180 122 L189 113 M192 152 L206 152 M180 182 L189 191 M150 194 L150 205 M120 182 L111 191 M108 152 L94 152 M120 122 L111 113";
const WAVES = "M86 446 C 106 432, 126 460, 146 446 C 166 432, 186 460, 206 446 C 226 432, 246 460, 266 446 C 286 432, 306 460, 326 446 C 346 432, 366 460, 386 446";
const WAVES2 = "M86 470 C 106 456, 126 484, 146 470 C 166 456, 186 484, 206 470 C 226 456, 246 484, 266 470 C 286 456, 306 484, 326 470 C 346 456, 366 484, 386 470";
const arrow = (x: number) =>
  `M${x} 420 C ${x - 14} 392, ${x + 14} 368, ${x} 340 C ${x - 14} 312, ${x + 14} 288, ${x} 262 M${x - 10} 276 L${x} 258 L${x + 10} 276`;
const arrowBody = (x: number) => `M${x} 420 C ${x - 14} 392, ${x + 14} 368, ${x} 340 C ${x - 14} 312, ${x + 14} 288, ${x} 262`;
const DROPS: [number, number][] = [
  [360, 202],
  [390, 196],
  [418, 206],
  [372, 238],
  [402, 234],
  [364, 272],
  [394, 270],
  [422, 262],
];
const drop = ([x, y]: [number, number]) => `M${x} ${y} c -4 7, -7 11, -4 15 c 3 4, 10 3, 10 -3 c 0 -4, -3 -8, -6 -12 Z`;
const streak = ([x, y]: [number, number]) => `M${x + 3} ${y - 16} l -2 9`;

const ART: Record<IdeaId, IdeaArt> = {
  sun: {
    outline: `M150 120 C 168 119, 183 134, 182 152 C 182 170, 167 184, 149 184 C 131 183, 118 169, 118 151 C 119 134, 132 120, 150 120 Z ${SUN_RAYS} ${WAVES} ${WAVES2}`,
    // The sun idea is "the sun heats the water": the sun disc and the sea get coloured together.
    fill: "sun+sea",
    color: "#F4C430",
    box: [86, 92, 390, 510],
    label: { x: 92, y: 238, size: 19 },
    mark: { x: 200, y: 168 },
  },
  vapour: {
    outline: `${arrow(190)} ${arrow(240)} ${arrow(290)}`,
    crayonStroke: `${arrowBody(190)} ${arrowBody(240)} ${arrowBody(290)}`,
    color: "#13A89E",
    box: [170, 250, 310, 425],
    label: { x: 90, y: 300, size: 18 },
    mark: { x: 90, y: 362 },
  },
  clouds: {
    outline:
      "M318 160 C 304 160, 302 138, 320 136 C 318 118, 342 110, 352 122 C 360 104, 392 106, 396 124 C 414 118, 430 136, 418 150 C 430 162, 414 174, 402 168 C 392 178, 366 178, 358 168 C 346 176, 322 174, 318 160 Z",
    fill: "M318 160 C 304 160, 302 138, 320 136 C 318 118, 342 110, 352 122 C 360 104, 392 106, 396 124 C 414 118, 430 136, 418 150 C 430 162, 414 174, 402 168 C 392 178, 366 178, 358 168 C 346 176, 322 174, 318 160 Z",
    color: "#8E8CB8",
    box: [300, 104, 432, 180],
    label: { x: 236, y: 186, size: 18 },
    mark: { x: 352, y: 104 },
  },
  rain: {
    outline: `${DROPS.map(drop).join(" ")} ${DROPS.map(streak).join(" ")}`,
    fill: DROPS.map(drop).join(" "),
    color: "#3A86FF",
    box: [350, 178, 436, 292],
    label: { x: 330, y: 318, size: 18 },
    mark: { x: 330, y: 370 },
  },
};

const SEA_FILL = `${WAVES} L386 508 L86 508 Z`;
const SUN_DISC = "M150 120 C 168 119, 183 134, 182 152 C 182 170, 167 184, 149 184 C 131 183, 118 169, 118 151 C 119 134, 132 120, 150 120 Z";
const CHAI_GLASS = "M398 426 L 446 426 L 440 498 L 404 498 Z M402 440 L 442 440 M404 470 L 440 470";
const CHAI_TEA = "M401 446 L 443 446 L 440 498 L 404 498 Z";
const STEAM = "M420 418 C 410 402, 430 392, 418 380 C 406 368, 366 394, 334 386 C 318 382, 306 372, 298 362";
const SCRIBBLE = "M110 118 L 192 126 L 108 138 L 194 148 L 106 160 L 192 170 L 110 182 L 190 190 L 118 196";

/** Split a label into at most two lines at the word boundary nearest the middle. */
function twoLines(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) return [text];
  const words = text.split(" ");
  let best = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const diff = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

interface Props {
  scene: SceneState;
  labels: Record<IdeaId, string>;
  /** After the self-rating: which ideas were explained. */
  results: readonly IdeaId[] | null;
  notes: readonly JudgeNoteEntry[];
  now: number;
  shake?: boolean;
  style?: CSSProperties;
  className?: string;
}

export function DiagramPage({ scene, labels, results, notes, now, shake, style, className }: Props) {
  const cover = sunCover(scene);
  const scribbleP = progress(scene.since.sunScribble, 600);
  const eraseP = progress(scene.since.sunErase, ERASE_MS);
  const chaiP = progress(scene.since.chaiGlass, 800);
  const steamP = progress(scene.since.chaiSteam, 1100);
  const shabashP = progress(scene.since.shabash, 220);
  const starP = progress(scene.since.goldStarSun, 260);
  const otherQuestion = scene.whatIf?.idea === "clouds" || scene.whatIf?.idea === "rain" || scene.whatIf?.idea === "vapour" ? scene.whatIf : null;
  const otherErase = otherQuestion?.erasingSince;
  const otherOpacity = !otherQuestion ? 0 : otherErase == null ? 1 : Math.max(0, 1 - otherErase / ERASE_MS);

  return (
    <div className={`nb-page ${shake ? "page-shake" : ""} ${className ?? ""}`} style={style} aria-label="Notebook page: water cycle diagram">
      <div className="nb-header" aria-hidden>
        <span>Date</span>
        <span>Page No.</span>
      </div>
      <svg viewBox="0 0 470 520" className="inset-0 h-full w-full" aria-hidden>
        <defs>
          {(Object.keys(ART) as IdeaId[]).map((id) => {
            const [x0, y0, x1, y1] = ART[id].box;
            const fillP = progress(scene.drawnSince[id], DRAW_MS.fill, DRAW_MS.outline);
            return (
              <mask id={`reveal-${id}`} key={id} maskUnits="userSpaceOnUse" x="0" y="0" width="470" height="520">
                <path
                  d={zig(x0 - 10, y0 - 10, x1 + 10, y1 + 10, Math.max(4, Math.round((y1 - y0) / 22)))}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={Math.max(30, ((y1 - y0) / Math.max(4, Math.round((y1 - y0) / 22))) * 1.9)}
                  strokeLinejoin="round"
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - fillP}
                />
              </mask>
            );
          })}
        </defs>

        {/* Pencil heading, written before the call */}
        <text x="214" y="86" fontSize="27" fill="#5d5d5d" className="hand" filter="url(#graphite)">
          Water Cycle
        </text>
        <path d="M210 93 C 250 90, 300 94, 344 91" stroke="#7a7a7a" strokeWidth="1.6" fill="none" filter="url(#graphite)" />

        {/* Dotted tracing-book guide: dotted = not explained yet */}
        <g fill="none" stroke={PENCIL} strokeWidth={2.4} strokeLinecap="round" strokeDasharray="0.1 7" opacity={0.75}>
          {(Object.keys(ART) as IdeaId[]).map((id) => (
            <path key={id} d={ART[id].outline} />
          ))}
        </g>

        {/* What gets drawn, idea by idea */}
        <g filter="url(#boil)">
          {(Object.keys(ART) as IdeaId[]).map((id) => {
            const since = scene.drawnSince[id];
            if (since === null) return null;
            const art = ART[id];
            const outlineP = progress(since, DRAW_MS.outline);
            // During the what-if, the vapour fades back to dotted: no sun, no vapour.
            const dim = id === "vapour" && cover !== "none" ? 0.1 + 0.9 * (cover === "erasing" ? eraseP : 0) : 1;
            return (
              <g key={id} opacity={dim} style={{ transition: "opacity .5s" }}>
                <g mask={`url(#reveal-${id})`} filter="url(#crayon)">
                  {id === "sun" ? (
                    <>
                      <path d={SUN_DISC} fill={art.color} />
                      <path d={SEA_FILL} fill="#8DBDF5" />
                    </>
                  ) : (
                    art.fill && <path d={art.fill} fill={art.color} />
                  )}
                  {art.crayonStroke && <path d={art.crayonStroke} fill="none" stroke={art.color} strokeWidth={10} strokeLinecap="round" />}
                </g>
                <path
                  d={art.outline}
                  fill="none"
                  stroke={INK}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - outlineP}
                />
                {id === "sun" && outlineP >= 1 && (
                  <path d="M140 146 l 0 2 M160 146 l 0 2 M138 160 C 144 168, 156 168, 162 160" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
                )}
              </g>
            );
          })}

          {/* Cutting chai, and its steam joining the vapour */}
          {fired(scene.since.chaiGlass) && (
            <g>
              <path d={CHAI_TEA} fill="#B5651D" filter="url(#crayon)" opacity={progress(scene.since.chaiGlass, 400, 700)} />
              <path d={CHAI_GLASS} fill="none" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - chaiP} />
            </g>
          )}
          {fired(scene.since.chaiSteam) && (
            <path d={STEAM} fill="none" stroke="#13A89E" strokeWidth={3} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - steamP} />
          )}
        </g>

        {/* The what-if: a grey pencil scribble over the sun, then rubbed out */}
        {cover !== "none" && (
          <g opacity={cover === "erasing" ? 1 - eraseP : 1}>
            <path
              d={SCRIBBLE}
              fill="none"
              stroke="#6b6b6b"
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#graphite)"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - scribbleP}
            />
          </g>
        )}
        {cover === "erasing" && <Eraser p={eraseP} />}
        {otherQuestion && otherOpacity > 0 && (
          <g opacity={otherOpacity} filter="url(#graphite)" data-what-if={otherQuestion.idea}>
            {otherQuestion.idea === "clouds" && (
              <path d="M244 121h38l-5 48h-28z M249 151q12-7 28 0 M237 138q-7 8 0 13q7-5 0-13Z M285 153q-8 7 0 13q7-5 0-13Z" fill="none" stroke="#555" strokeWidth="2.8" />
            )}
            {otherQuestion.idea === "rain" && (
              <path d="M349 188q47-10 86 0l-6 105q-48 10-84 0z M353 204l66 69m4-74-64 71" fill="none" stroke="#555" strokeWidth="3" strokeLinecap="round" strokeDasharray="3 4" />
            )}
            {otherQuestion.idea === "vapour" && otherErase != null && <path d={CHAI_GLASS + " " + STEAM} fill="none" stroke="#555" strokeWidth="2.8" />}
          </g>
        )}
        {otherQuestion && otherErase != null && otherOpacity > 0 && (
          <g transform={otherQuestion.idea === "vapour" ? "translate(270 245)" : otherQuestion.idea === "rain" ? "translate(230 50)" : "translate(130 -37)"}>
            <Eraser p={1 - otherOpacity} />
          </g>
        )}

        {/* The child's own words, written letter by letter */}
        {(Object.keys(ART) as IdeaId[]).map((id) => {
          const since = scene.drawnSince[id];
          if (since === null) return null;
          const { x, y, size } = ART[id].label;
          const lines = twoLines(labels[id], id === "sun" ? 30 : 12);
          const total = lines.join("").length;
          let shown = Math.round(progress(since, DRAW_MS.label, DRAW_MS.outline + DRAW_MS.fill) * total);
          return (
            <text key={id} x={x} y={y} fontSize={size} fill={INK} className="hand" filter="url(#boil)">
              {lines.map((line, i) => {
                const part = line.slice(0, Math.max(0, shown));
                shown -= line.length;
                return (
                  <tspan key={i} x={x} dy={i === 0 ? 0 : size * 1.15}>
                    {part}
                  </tspan>
                );
              })}
            </text>
          );
        })}

        {/* After the self-rating: a tick or "Abhi nahi" for each idea */}
        {results &&
          (Object.keys(ART) as IdeaId[]).map((id) => {
            const { x, y } = ART[id].mark;
            const done = results.includes(id);
            return (
              <text key={id} x={x} y={y} fontSize={16} className="hand" fill={done ? "#D7263D" : "#6a6a6a"} fontWeight={done ? 700 : 400}>
                {done ? "Samjha diya ✓" : "Abhi nahi"}
              </text>
            );
          })}
      </svg>

      {/* Gold star for bringing the sun back */}
      {fired(scene.since.goldStarSun) && (
        <GoldStar size={40} style={{ position: "absolute", left: 188, top: 96, transform: `rotate(12deg) scale(${0.4 + 0.6 * starP})`, opacity: starP }} />
      )}

      {/* "Shabash!" teacher stamp at the end */}
      {fired(scene.since.shabash) && (
        <div style={{ position: "absolute", left: 104, top: 428, transform: `scale(${1.8 - 0.8 * shabashP})`, opacity: shabashP, transformOrigin: "center" }}>
          <Stamp rotate={-9} size={30}>
            शाबाश! Shabash!
          </Stamp>
        </div>
      )}
      {fired(scene.since.shabash) && (
        <GoldStar size={46} style={{ position: "absolute", left: 320, top: 446, transform: `rotate(-10deg) scale(${progress(scene.since.shabash, 260, 500)})` }} />
      )}

      <MarginNotes page="right" notes={notes} now={now} />
      <div className="nb-spine-shadow-right" aria-hidden />
    </div>
  );
}

/** A pink eraser rubbing back and forth over the scribble, dropping crumbs. */
function Eraser({ p }: { p: number }) {
  const x = 120 + Math.sin(p * Math.PI * 7) * 34;
  const y = 140 + p * 30;
  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={`M${118 + i * 16} ${196 + ((p * 60 + i * 13) % 40)} l 4 2 l -2 3 Z`}
          fill="#d98c9a"
          opacity={p > i * 0.12 ? 0.85 : 0}
        />
      ))}
      <g transform={`translate(${x} ${y}) rotate(-24)`}>
        <rect x="0" y="0" width="62" height="28" rx="4" fill="#f2a5b4" stroke={INK} strokeWidth={2} />
        <rect x="0" y="0" width="22" height="28" rx="4" fill="#7fb2f0" stroke={INK} strokeWidth={2} />
      </g>
    </g>
  );
}
