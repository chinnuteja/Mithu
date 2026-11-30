import { memo, useId } from "react";
import type { IdeaId } from "@/lib/types";
import { FolkIcon, FolkMark, IDEA_INK } from "./FolkArt";

const VANE = "M0 0C-20 15-24 64-13 105c4 14 9 26 13 34 6-9 12-25 16-42C25 57 17 12 0 0Z";
const INK_ROWS = [21, 32, 43, 54, 65, 76, 87, 98];
const BURST = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];

export const Feather = memo(function Feather({ idea, filled }: { idea: IdeaId; filled: boolean }) {
  const clip = useId();
  const ink = IDEA_INK[idea];

  return (
    <g className="tail-feather" data-feather={idea} data-earned={filled} aria-hidden="true">
      <defs><clipPath id={clip}><path d={VANE} /></clipPath></defs>
      <path d={VANE} transform="translate(2 3)" fill="#1F2A5A" opacity=".33" />
      <path d={VANE} fill="#F1DEB7" stroke="#503C55" strokeWidth="1.4" />
      <g clipPath={`url(#${clip})`}>
        <g className="feather-reveal">
          <rect x="-29" y="0" width="58" height="140" fill={ink} />
          <path d="M0 0C-20 15-24 64-13 105L0 139Z" fill="#241F4C" opacity=".18" />
          {INK_ROWS.map((y, i) => (
            <g key={y} transform={`translate(0 ${y})`} fill="none" stroke="#FFF1CB" strokeLinecap="round">
              <path d="M-20 0Q-9 0 0 8Q9 0 20 0" strokeWidth={i % 2 === 0 ? "1.9" : ".9"} strokeDasharray={i % 2 === 0 ? ".1 3.8" : "2.3 2.1"} opacity=".9" />
              <path d="M-18-3Q-7-3 0 4Q7-3 18-3" strokeWidth=".7" opacity=".62" />
            </g>
          ))}
        </g>
      </g>
      <path d="M0 2Q-3 58 0 131" fill="none" stroke={filled ? "#FAE9C1" : "#A98F77"} strokeWidth="1.1" />
      <circle cy="102" r="12.8" fill="#F9E8C2" stroke={filled ? ink : "#AA8D79"} strokeWidth="1.3" />
      <g transform="translate(-11 91) scale(.6875)" color={filled ? "#26315E" : "#685B6C"} fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
        <FolkMark kind={idea} />
      </g>
      {filled && (
        <g transform="translate(0 103)">
          <g className="feather-burst">
            {BURST.map((angle, i) => (
              <g key={angle} transform={`rotate(${angle})`}>
                <circle cy="-30" r={i % 2 === 0 ? 3 : 1.8} fill={i % 2 === 0 ? ink : "#F9E8C2"} />
                <circle cy="-23" r="1.65" fill="#F9E8C2" />
              </g>
            ))}
          </g>
        </g>
      )}
    </g>
  );
});

export function IdeaMedallion({ idea }: { idea: IdeaId }) {
  const ink = IDEA_INK[idea];
  return (
    <span className="idea-medallion" style={{ borderColor: ink, backgroundColor: `${ink}30` }} aria-hidden="true">
      <FolkIcon kind={idea} className="size-full" />
    </span>
  );
}
