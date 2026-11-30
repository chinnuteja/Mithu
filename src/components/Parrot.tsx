import { memo } from "react";
import type { MithuMood } from "@/lib/timeline";
import type { IdeaId } from "@/lib/types";
import { Feather } from "./Feather";

type Pose = MithuMood | "ringing";
const TAILS = [
  { id: "sun", x: 123, y: 193, tilt: 35 },
  { id: "vapour", x: 138, y: 196, tilt: 13 },
  { id: "clouds", x: 154, y: 196, tilt: -12 },
  { id: "rain", x: 169, y: 193, tilt: -36 },
] as const satisfies readonly { id: IdeaId; x: number; y: number; tilt: number }[];

function Head({ mood }: { mood: Pose }) {
  return (
    <>
      <path d="M128 126c3-12 7-23 9-37 2-17 14-31 32-34 17-3 32 5 38 18 4 10 2 20-4 26-5 6-10 7-17 13l-14 23Z" fill="#263454" opacity=".35" transform="translate(1 3)" />
      <path d="M128 126c3-12 7-23 9-37 2-17 14-31 32-34 17-3 32 5 38 18 4 10 2 20-4 26-5 6-10 7-17 13l-14 23Z" fill="#66BB60" stroke="#263454" strokeWidth="1.9" />
      <path d="M140 87c6-29 36-33 51-24 6 3 10 9 11 16-11-13-37-10-54 10Z" fill="#A8CF72" />
      <path d="M145 90c6 9 20 17 36 15l-9 25-38-8Z" fill="#3BA55C" />
      <path d="M138 104c7 9 23 17 39 17l-4 8c-18-2-32-10-39-17Z" fill="#E9868C" />
      <path d="M135 110c10 10 22 16 39 18l-3 6c-17-3-31-10-38-18Z" fill="#23243F" />
      <path d="M150 74q10-10 22-10M148 80q10-8 18-8" fill="none" stroke="#F1E496" strokeWidth="1.7" strokeLinecap="round" strokeDasharray=".1 3.7" />
      <g className="puppet-eye">
        {mood === "mimic" ? (
          <><circle cx="185" cy="80" r="13" fill="#FFF0CC" stroke="#283453" strokeWidth="1.7" /><path d="M190 80c0-6-9-7-11-1-2 6 5 10 11 6 7-5 2-14-5-14" fill="none" stroke="#283453" strokeWidth="1.9" strokeLinecap="round" /></>
        ) : mood === "happy" ? (
          <path d="M171 82q11-14 24-5-9 0-15 8Z" fill="#FFE5A6" stroke="#263454" strokeWidth="1.65" strokeLinejoin="round" />
        ) : (
          <>
            <path d="M166 80q16-14 31-2c-5 12-19 16-31 2Z" fill="#FCEDC8" stroke="#263454" strokeWidth="1.7" strokeLinejoin="round" />
            <g className="puppet-pupil">
              <ellipse cx={mood === "confused" ? 181 : 184} cy="79.5" rx="6.2" ry="7.1" fill="#273253" />
              <circle cx={mood === "confused" ? 183 : 186} cy="77.2" r="2.1" fill="#FFF8ED" />
            </g>
          </>
        )}
      </g>
      <path className="puppet-brow" d={mood === "confused" ? "M168 70q9-10 19-7" : "M171 70q10-6 20-2"} fill="none" stroke="#294052" strokeWidth="1.8" strokeLinecap="round" />
      <g className="lower-beak">
        <path d="M199 88q12-2 22 5c-3 11-14 15-26 7Z" fill="#AC403E" stroke="#2D2D47" strokeWidth="1.5" />
        <path d="M201 96q8 4 14 1" fill="none" stroke="#FFBC83" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <g className="upper-beak">
        <path d="M197 81c5-8 18-8 28-2 9 5 10 14 5 24-1 2-3 3-5 4 2-9-2-13-8-13-11 2-17 0-22-5Z" fill="#E4572E" stroke="#2D2D47" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M203 81q13-5 21 3" fill="none" stroke="#FEA66A" strokeWidth="2" strokeLinecap="round" />
        <circle cx="203" cy="85.5" r="1.45" fill="#682F41" />
      </g>
    </>
  );
}

export function ParrotPortrait({ mood = "idle", className }: { mood?: MithuMood; className?: string }) {
  return (
    <svg viewBox="117 48 123 95" className={className} aria-hidden="true">
      <g data-pose={mood}><g className="puppet-head"><Head mood={mood} /></g></g>
    </svg>
  );
}

const LEAVES = [
  { x: 19, y: 19, angle: -25, ink: "#498D60" },
  { x: 46, y: 27, angle: 30, ink: "#72AA65" },
  { x: 78, y: 32, angle: 51, ink: "#3BA55C" },
  { x: 238, y: 34, angle: -41, ink: "#64AC65" },
  { x: 268, y: 33, angle: 17, ink: "#3BA55C" },
  { x: 292, y: 15, angle: -48, ink: "#6EAD66" },
];

const MangoBranch = (
  <g>
    <path d="M-13 15C65 23 112 18 159 22 230 30 265 23 333 0l-1 15c-46 20-104 27-167 23-55-3-120 2-178-5Z" fill="#623D42" opacity=".35" transform="translate(0 3)" />
    <path d="M-13 15C65 23 112 18 159 22 230 30 265 23 333 0l-1 15c-46 20-104 27-167 23-55-3-120 2-178-5Z" fill="#AA6B52" stroke="#432E47" strokeWidth="1.9" />
    <path d="M2 23c77 9 121 0 178 7 46 5 98-5 133-15M117 29q29-5 52 4M214 31l31-3" fill="none" stroke="#D79A67" strokeWidth="1.2" strokeLinecap="round" />
    {LEAVES.map(({ x, y, angle, ink }) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${angle})`}>
        <path d="M0 0C-12 10-10 25 3 38c10-16 8-29-3-38Z" fill={ink} stroke="#2C4345" strokeWidth="1.1" />
        <path d="M0 4Q1 17 3 33m-2-16 5-6m-5 11-5-5" fill="none" stroke="#C2DA8A" strokeWidth=".9" />
      </g>
    ))}
  </g>
);

export const Parrot = memo(function Parrot({
  mood, talking = false, earned = "", flap = false, className,
}: {
  mood: Pose;
  talking?: boolean;
  earned?: string;
  flap?: boolean;
  className?: string;
}) {
  const portraitMood = mood === "ringing" && flap ? "happy" : mood;
  const filled = earned.split(",");
  return (
    <svg viewBox="0 0 320 347" className={className} role="img" aria-label={`Mithu the rose-ringed parakeet (${mood})`} data-pose={portraitMood} data-talking={talking}>
      <g className="swing-pivot">
        <g fill="none" strokeLinecap="round">
          <path d="M91 28 99 207M229 29l-9 178" stroke="#533949" strokeWidth="6.5" />
          <path d="M91 28 99 207M229 29l-9 178" stroke="#F5CF97" strokeWidth="3.3" />
          <path d="M91 29 99 208M229 30l-9 178" stroke="#9A6752" strokeWidth="1" strokeDasharray="1.8 3.2" />
        </g>
        <g className="puppet-tail">
          {TAILS.map(({ id, x, y, tilt }) => (
            <g key={id} transform={`translate(${x} ${y}) rotate(${tilt})`}><Feather idea={id} filled={filled.includes(id)} /></g>
          ))}
        </g>
        <g className="puppet-body">
          <path d="M107 190c8-19 13-46 27-65 5-8 13-12 23-11 18 2 28 10 28 25 0 20-15 46-40 61-12 8-27 9-43 1Z" fill="#233951" opacity=".42" transform="translate(2 4)" />
          <path d="M107 190c8-19 13-46 27-65 5-8 13-12 23-11 18 2 28 10 28 25 0 20-15 46-40 61-12 8-27 9-43 1Z" fill="#3BA55C" stroke="#263454" strokeWidth="1.9" />
          <path d="M159 123c16 10 9 42-17 62-9 8-23 12-36 12 15 9 28 6 39-1 25-15 36-36 37-54 1-9-8-18-23-19Z" fill="#94C86B" />
          <path d="M173 141c-4 19-20 38-34 48m31-36q-2 12-17 26" fill="none" stroke="#F0E397" strokeWidth="1.9" strokeDasharray=".1 4.5" strokeLinecap="round" />
          <g className="puppet-wing">
            <path d="M151 132c-24-6-40 8-57 37-9 15-13 25-20 34 23 0 53-13 75-40 8-10 11-23 2-31Z" fill="#203B42" opacity=".48" transform="translate(2 3)" />
            <path d="M151 132c-24-6-40 8-57 37-9 15-13 25-20 34 23 0 53-13 75-40 8-10 11-23 2-31Z" fill="#277554" stroke="#25414A" strokeWidth="1.7" />
            <path d="M151 135c-21-6-37 7-50 27 14-3 27-11 37-22q0 11-17 29c15-6 30-16 34-23q2-7-4-11Z" fill="#57AC63" />
            <path d="M96 193c19-7 37-22 47-37m-51 31c15-5 29-16 36-26m-30 18c9-4 18-11 22-16" fill="none" stroke="#D6DB86" strokeWidth="1.25" strokeDasharray="2.8 2.7" strokeLinecap="round" />
            <circle cx="143" cy="142" r="2.3" fill="#E8D489" stroke="#38564F" strokeWidth=".8" />
          </g>
          <g className="puppet-head"><Head mood={mood} /></g>
        </g>
        <g className="swing-seat">
          <path d="m78 204 153 1 10 6-8 10-152-1-7-8Z" fill="#784650" stroke="#3F2D49" strokeWidth="1.6" />
          <path d="m78 204 153 1 10 6-11 3-149-1-7-3Z" fill="#DC9961" stroke="#4E354A" strokeWidth="1.3" />
          <path d="m86 207 49 1m13 0 69 1m-123 8 116 1" fill="none" stroke="#F2BD80" strokeWidth="1" strokeLinecap="round" />
        </g>
        <path d="M144 199q9 1 8 10m-9-5 9 5m11-15q10 2 7 14m-8-5 8 5" stroke="#F4C278" strokeWidth="2.8" fill="none" strokeLinecap="round" />
      </g>
      {MangoBranch}
      {mood === "listening" && (
        <g className="thought-marks" stroke="#F8DC9B" strokeWidth="2.1" strokeLinecap="round" strokeDasharray=".1 4.3" fill="none">
          <path d="M222 60q20 16 15 45m-6-55q28 17 28 49m-19-55q30 13 37 44" />
        </g>
      )}
      {mood === "confused" && (
        <g className="thought-marks" stroke="#FADE9C" strokeWidth="2.6" strokeLinecap="round" fill="none">
          <path d="M234 74c-2-8 11-12 14-6 4 7-8 7-6 14m2 6h.1M256 60c0-4 6-6 8-3 2 4-3 5-3 8m1 4h.1" />
        </g>
      )}
      {mood === "mimic" && (
        <g className="squawk-mark" transform="translate(193 110)">
          <path d="M5 2 110 4l5 31-16 9-50-1-20 14 4-15-29-5Z" fill="#3B2A4A" opacity=".35" transform="translate(3 3)" />
          <path d="M5 2 110 4l5 31-16 9-50-1-20 14 4-15-29-5Z" fill="#FCE7AF" stroke="#54314B" strokeWidth="1.8" />
          <text x="60" y="28" fill="#A63321" textAnchor="middle" fontSize="18" className="font-display">SQUAWK!</text>
        </g>
      )}
    </svg>
  );
});
