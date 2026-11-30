import { memo } from "react";

const SKETCH = { fill: "none", stroke: "#4a4a4a", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** Steel geometry box, seen from above. */
export const CompassBox = memo(function CompassBox() {
  return (
    <svg viewBox="0 0 240 140" className="drop h-[140px] w-[240px]" aria-label="Steel geometry box" role="img">
      <defs>
        <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e7eaee" />
          <stop offset="0.45" stopColor="#b9bfc8" />
          <stop offset="0.55" stopColor="#d5d9df" />
          <stop offset="1" stopColor="#99a0aa" />
        </linearGradient>
      </defs>
      <path d="M12 8 C 80 5, 160 6, 228 9 C 232 50, 231 92, 228 132 C 160 135, 80 134, 12 131 C 8 92, 9 50, 12 8 Z" fill="url(#steel)" />
      <path d="M22 18 C 90 16, 150 16, 218 19 C 220 52, 220 88, 218 121 C 150 124, 90 123, 22 121 C 20 88, 20 52, 22 18 Z" {...SKETCH} stroke="#7d848e" />
      <path d="M12 8 C 80 5, 160 6, 228 9 C 232 50, 231 92, 228 132 C 160 135, 80 134, 12 131 C 8 92, 9 50, 12 8 Z" {...SKETCH} />
      <path d="M40 30 L 190 26" stroke="#fff" strokeWidth={5} opacity={0.55} strokeLinecap="round" />
      <text x="120" y="78" textAnchor="middle" fontSize="15" letterSpacing="3" fill="#6b727c" className="ui" fontWeight={700}>
        GEOMETRY BOX
      </text>
      {/* A child's scratched doodle on the lid */}
      <path d="M160 100 l 8 -8 l 8 8 l -8 8 Z M186 96 q 6 -8 12 0" {...SKETCH} stroke="#8a9099" />
    </svg>
  );
});

/** A half-used yellow pencil with a pile of shavings. */
export const PencilShavings = memo(function PencilShavings() {
  return (
    <svg viewBox="0 0 250 150" className="drop h-[150px] w-[250px]" aria-label="Pencil and shavings" role="img">
      <g transform="rotate(-24 120 60)">
        <path d="M20 50 L 160 50 L 160 70 L 20 70 Z" fill="#f4c430" />
        <path d="M20 57 L 160 57 M20 63 L 160 63" stroke="#d9a516" strokeWidth={1.2} />
        <path d="M6 50 L 20 50 L 20 70 L 6 70 C 2 64, 2 56, 6 50 Z" fill="#ef8a9a" />
        <path d="M18 50 L 26 50 L 26 70 L 18 70 Z" fill="#c9c9c9" />
        <path d="M160 50 L 186 60 L 160 70 Z" fill="#f2d3a2" />
        <path d="M178 57 L 186 60 L 178 63 Z" fill="#333" />
        <path d="M6 50 L 160 50 L 186 60 L 160 70 L 6 70 C 2 64, 2 56, 6 50 Z" {...SKETCH} />
      </g>
      {/* Shavings: wavy wood curls with a yellow painted edge */}
      {[
        [170, 112, 0],
        [200, 124, 40],
        [150, 132, -30],
      ].map(([x, y, r]) => (
        <g key={`${x}`} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M-18 0 C -14 -12, 14 -12, 18 0 C 10 -4, 6 6, 0 2 C -6 6, -10 -4, -18 0 Z" fill="#e9c89b" />
          <path d="M-18 0 C -14 -12, 14 -12, 18 0" fill="none" stroke="#f4c430" strokeWidth={3} />
          <path d="M-18 0 C -14 -12, 14 -12, 18 0 C 10 -4, 6 6, 0 2 C -6 6, -10 -4, -18 0 Z" {...SKETCH} strokeWidth={1} />
        </g>
      ))}
      <path d="M182 134 l 3 1 M214 108 l 2 2 M136 120 l 3 -1" stroke="#555" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
});

export const Eraser = memo(function Eraser() {
  return (
    <svg viewBox="0 0 90 50" className="drop h-[50px] w-[90px]" aria-label="Eraser" role="img">
      <path d="M8 8 L 82 6 L 84 42 L 6 44 Z" fill="#fbfbf7" />
      <path d="M8 8 L 40 7 L 41 43 L 6 44 Z" fill="#5b8de0" />
      <path d="M8 8 L 82 6 L 84 42 L 6 44 Z" {...SKETCH} />
      <path d="M60 20 c 6 2, 10 6, 12 12" stroke="#c9c9c9" strokeWidth={3} strokeLinecap="round" fill="none" />
    </svg>
  );
});

/** A round steel tiffin, seen from above. */
export const Tiffin = memo(function Tiffin() {
  return (
    <svg viewBox="0 0 190 190" className="drop h-[190px] w-[190px]" aria-label="Steel tiffin box" role="img">
      <defs>
        <radialGradient id="tiffin" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#f2f4f6" />
          <stop offset="0.6" stopColor="#bfc5cc" />
          <stop offset="1" stopColor="#8d949d" />
        </radialGradient>
      </defs>
      <circle cx="95" cy="95" r="86" fill="url(#tiffin)" />
      <circle cx="95" cy="95" r="86" {...SKETCH} />
      <circle cx="95" cy="95" r="70" {...SKETCH} stroke="#8d949d" />
      <circle cx="95" cy="95" r="44" {...SKETCH} stroke="#a3a9b1" />
      <path d="M60 60 C 70 52, 84 48, 98 48" stroke="#fff" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.7} />
      {/* The clip handle across the lid */}
      <path d="M22 88 L 168 88 L 168 102 L 22 102 Z" fill="#a9b0b8" />
      <path d="M22 88 L 168 88 L 168 102 L 22 102 Z" {...SKETCH} />
      <circle cx="95" cy="95" r="10" fill="#c7ccd2" stroke="#4a4a4a" strokeWidth={1.4} />
    </svg>
  );
});
