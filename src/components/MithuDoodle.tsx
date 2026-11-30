"use client";

import { memo, type ReactNode } from "react";
import type { MithuMood } from "@/lib/timeline";

export type DoodleMood = MithuMood | "ears" | "thinking";

const INK = "#1B3FA0";

interface Part {
  d: string;
  fill: string;
}

const PARTS = {
  tail: [
    { d: "M124 206 C 112 236, 100 262, 80 294 C 86 298, 92 297, 96 292 C 110 264, 122 240, 133 210 Z", fill: "#3BA55C" },
    { d: "M133 208 C 127 240, 119 266, 106 297 C 112 299, 117 297, 120 292 C 129 266, 137 240, 142 210 Z", fill: "#13A89E" },
  ],
  body: [{ d: "M150 102 C 182 110, 196 150, 182 192 C 174 212, 152 222, 130 216 C 108 206, 104 168, 114 136 C 120 118, 133 104, 150 102 Z", fill: "#3BA55C" }],
  wing: [{ d: "M152 122 C 178 130, 186 172, 170 208 C 160 220, 142 210, 140 190 C 139 165, 142 138, 152 122 Z", fill: "#2E8B4B" }],
  head: [{ d: "M126 84 C 124 56, 148 42, 170 46 C 194 50, 204 72, 198 92 C 192 110, 170 116, 150 112 C 136 108, 127 98, 126 84 Z", fill: "#62C46F" }],
  upperBeak: [{ d: "M190 74 C 206 68, 220 80, 216 98 C 214 106, 207 108, 205 101 C 204 93, 199 89, 190 91 C 186 86, 186 78, 190 74 Z", fill: "#E0362B" }],
  lowerBeak: [{ d: "M191 92 C 199 93, 205 98, 203 105 C 197 107, 191 103, 188 98 Z", fill: "#B8231B" }],
  earWing: [{ d: "M130 56 C 112 66, 110 98, 130 112 C 148 118, 158 98, 152 78 C 148 64, 140 54, 130 56 Z", fill: "#2E8B4B" }],
} satisfies Record<string, Part[]>;

const EYE_WHITE = "M164 76 C 164 66, 172 62, 179 65 C 186 68, 186 80, 180 85 C 173 89, 164 85, 164 76 Z";
const PUPIL_LOOK: Partial<Record<DoodleMood, [number, number]>> = { listening: [-2, 2], confused: [1, -3] };

function PartPaths({ parts, outline = true }: { parts: Part[]; outline?: boolean }) {
  return (
    <>
      <g filter="url(#crayon)" transform="translate(1.5 -1)">
        {parts.map((p) => (
          <path key={p.d} className="m-fill" d={p.d} fill={p.fill} />
        ))}
      </g>
      {outline &&
        parts.map((p) => (
          <path
            key={`o${p.d}`}
            className="m-outline"
            pathLength={1}
            d={p.d}
            fill="none"
            stroke={INK}
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
        ))}
    </>
  );
}

function Eye({ mood }: { mood: DoodleMood }) {
  if (mood === "happy") {
    return <path className="m-outline" pathLength={1} d="M165 79 Q 174 66 184 79" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />;
  }
  if (mood === "ears") {
    return <path className="m-outline" pathLength={1} d="M166 71 L 180 77 L 166 83" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />;
  }
  const outline = <path className="m-outline" pathLength={1} d={EYE_WHITE} fill="#fff" stroke={INK} strokeWidth={2.2} />;
  if (mood === "mimic") {
    return (
      <g>
        {outline}
        <path
          className="m-spiral"
          d="M174 76 m0 -1.5 a1.5 1.5 0 1 1 -1.5 1.5 a3.5 3.5 0 1 1 3.5 3.5 a6 6 0 1 1 -6 -6 a8 8 0 1 1 8 8"
          fill="none"
          stroke="#1a1a2e"
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      </g>
    );
  }
  const [dx, dy] = PUPIL_LOOK[mood] ?? [0, 0];
  return (
    <g className="m-eye">
      {outline}
      <circle cx={176 + dx} cy={75 + dy} r={5.6} fill="#1a1a2e" />
      <circle cx={178 + dx} cy={72 + dy} r={1.9} fill="#fff" />
    </g>
  );
}

function Overlay({ mood }: { mood: DoodleMood }): ReactNode {
  const pencil = { fill: "none", stroke: "#5a5a5a", strokeWidth: 2.4, strokeLinecap: "round" as const };
  switch (mood) {
    case "thinking":
      return (
        <g className="m-pop" transform="rotate(-32 137 81)" aria-hidden>
          <path d="M132 26h8v73l-4 13-4-13Z" fill="#f4c430" stroke="#1B3FA0" strokeWidth="2" />
          <path d="M136 34v58m-19-21-8-5m9 14-10 1" fill="none" stroke="#1B3FA0" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "listening":
      return (
        <g>
          <path className="m-flicker" d="M224 58 q 8 7 0 15" {...pencil} />
          <path className="m-flicker-2" d="M233 51 q 13 14 0 29" {...pencil} />
          <path className="m-flicker" d="M242 45 q 18 20 0 41" {...pencil} />
        </g>
      );
    case "confused":
      return (
        <g fill="none" stroke={INK} strokeWidth={3.2} strokeLinecap="round">
          <path className="m-pop" d="M214 34 C 213 20, 234 18, 234 31 C 234 40, 223 40, 223 49 M223 57 l 0.5 1" />
          <path className="m-pop" style={{ animationDelay: "0.25s" }} d="M240 62 C 240 54, 252 53, 252 61 C 252 66, 246 66, 246 72 M246 78 l 0.3 1" strokeWidth={2.6} />
        </g>
      );
    case "happy":
      return (
        <g>
          {[
            [44, 70, "#E8506A"],
            [236, 44, "#E8506A"],
            [242, 150, "#E8506A"],
          ].map(([x, y, c]) => (
            <path
              key={`h${x}`}
              className="m-pop"
              transform={`translate(${x} ${y})`}
              d="M0 4 C -6 -4, -13 4, 0 13 C 13 4, 6 -4, 0 4 Z"
              fill={c as string}
              stroke={INK}
              strokeWidth={1.6}
            />
          ))}
          {[
            [30, 140],
            [222, 104],
          ].map(([x, y], i) => (
            <path
              key={`s${x}`}
              className="m-pop"
              style={{ animationDelay: `${0.17 * (i + 1)}s` }}
              transform={`translate(${x} ${y})`}
              d="M0 -9 L2.4 -2.6 L9 -2.6 L3.6 1.6 L5.6 8.6 L0 4.4 L-5.6 8.6 L-3.6 1.6 L-9 -2.6 L-2.4 -2.6 Z"
              fill="#F4C430"
              stroke={INK}
              strokeWidth={1.4}
            />
          ))}
        </g>
      );
    case "mimic":
      // A wind-up key in his back: he is reciting, not thinking.
      return (
        <g className="m-spiral" style={{ transformOrigin: "100px 152px" }} fill="none" stroke="#5a5a5a" strokeWidth={2.4} strokeLinecap="round">
          <path d="M112 152 L 100 152" />
          <path d="M100 152 C 92 140, 82 146, 90 152 C 82 158, 92 164, 100 152" />
        </g>
      );
    default:
      return null;
  }
}

interface MithuDoodleProps {
  mood: DoodleMood;
  talking?: boolean;
  /** Draw himself onto the page (outline, then crayon). */
  drawing?: boolean;
  /** Show the branch he sits on. */
  perch?: boolean;
  showQuestionMarks?: boolean;
  className?: string;
}

function MithuDoodleImpl({ mood, talking = false, drawing = false, perch = true, showQuestionMarks = true, className }: MithuDoodleProps) {
  return (
    <svg
      viewBox="0 0 260 300"
      className={`mithu ${drawing ? "mithu-drawing" : ""} ${className ?? ""}`}
      data-mood={mood}
      data-talking={talking}
      role="img"
      aria-label={`Mithu the parrot doodle (${mood === "ears" ? "covering his ears" : mood})`}
      style={{ overflow: "visible" }}
    >
      <g filter="url(#boil)">
        {perch && (
          <g>
            <path className="m-outline" pathLength={1} d="M10 226 C 60 220, 110 225, 160 219 C 196 215, 226 217, 254 208" fill="none" stroke="#8A5A2B" strokeWidth={6} strokeLinecap="round" filter="url(#crayon)" />
            <path className="m-outline" pathLength={1} d="M10 226 C 60 220, 110 225, 160 219 C 196 215, 226 217, 254 208" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
            <PartPaths
              parts={[
                { d: "M42 224 C 30 208, 42 194, 60 200 C 58 214, 52 222, 42 224 Z", fill: "#3BA55C" },
                { d: "M232 212 C 236 196, 252 192, 258 200 C 254 210, 244 214, 232 212 Z", fill: "#3BA55C" },
              ]}
            />
          </g>
        )}
        <g className="m-root">
          <PartPaths parts={PARTS.tail} />
          <PartPaths parts={PARTS.body} />
          <path d="M122 150 c 6 4, 12 4, 18 0 M118 168 c 6 4, 12 4, 18 0 M122 186 c 6 4, 12 4, 18 0" fill="none" stroke="#B7E6A9" strokeWidth={2} strokeLinecap="round" className="m-fill" />
          {perch && <path className="m-outline" pathLength={1} d="M138 214 Q132 216 134 221 Q137 224 140 221 M144 215 Q139 217 141 221 Q143 223 146 221 M154 212 Q149 215 151 219 Q153 222 157 219 M160 211 Q156 215 158 219 Q160 221 163 218" fill="none" stroke="#935d68" strokeWidth={2.6} strokeLinecap="round" />}
          {mood !== "ears" && (
            <g className="m-wing">
              <PartPaths parts={PARTS.wing} />
              <path d="M150 154 c 8 6, 14 6, 20 2 M150 170 c 8 6, 16 6, 22 2 M148 186 c 8 6, 16 6, 20 2" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} className="m-fill" />
            </g>
          )}
          <g className="m-tilt">
            <g className="m-bob">
              <PartPaths parts={PARTS.head} />
              <path d="M134 100 C 150 116, 172 118, 192 102" fill="none" stroke="#E86A92" strokeWidth={4.4} strokeLinecap="round" className="m-fill" />
              <path className="m-outline" pathLength={1} d="M132 106 C 150 123, 173 124, 193 108" fill="none" stroke="#1d1d2b" strokeWidth={3.4} strokeLinecap="round" />
              <g className="m-lowerbeak">
                <PartPaths parts={PARTS.lowerBeak} />
              </g>
              <PartPaths parts={PARTS.upperBeak} />
              <Eye mood={mood} />
              {mood === "ears" && (
                <g>
                  <PartPaths parts={PARTS.earWing} />
                  <path d="M128 76 c 8 4, 14 4, 20 0 M126 90 c 8 4, 14 4, 20 0" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
                </g>
              )}
            </g>
          </g>
        </g>
        {(mood !== "confused" || showQuestionMarks) && <Overlay mood={mood} />}
      </g>
    </svg>
  );
}

export const MithuDoodle = memo(MithuDoodleImpl);

/** Just Mithu's head, for the phone screen, the caption tag and stickers. */
export function MithuFace({ className, mood = "idle" }: { className?: string; mood?: DoodleMood }) {
  return (
    <svg viewBox="114 36 114 92" className={`mithu ${className ?? ""}`} data-mood={mood} data-talking={false} aria-hidden>
      <PartPaths parts={PARTS.head} />
      <path d="M134 100 C 150 116, 172 118, 192 102" fill="none" stroke="#E86A92" strokeWidth={4.4} strokeLinecap="round" />
      <path d="M132 106 C 150 123, 173 124, 193 108" fill="none" stroke="#1d1d2b" strokeWidth={3.4} strokeLinecap="round" />
      <PartPaths parts={PARTS.lowerBeak} />
      <PartPaths parts={PARTS.upperBeak} />
      <Eye mood={mood} />
    </svg>
  );
}
