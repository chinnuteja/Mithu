import { memo } from "react";

const INKS = ["#F2B705", "#F6C879", "#E4572E", "#F9E9C8", "#67C5BD", "#AA99D0"];
const SPOKES = Array.from({ length: 16 }, (_, i) => i * 22.5);
const DOTS = Array.from({ length: 48 }, (_, i) => i * 7.5);

export const Rangoli = memo(function Rangoli({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <g transform="translate(120 120)">
        <circle r="112" fill="none" stroke="#F9E9C8" strokeWidth="1.2" strokeDasharray="1 4" />
        <circle r="57" fill="none" stroke="#F9E9C8" strokeWidth="1.3" strokeDasharray="1 5" />
        {SPOKES.map((angle, i) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path d="M0-95Q16-81 0-62Q-16-81 0-95Z" fill="none" stroke={INKS[i % INKS.length]} strokeWidth="1.2" />
            <path d="M0-88v19" stroke={INKS[(i + 2) % INKS.length]} strokeWidth="2.5" strokeLinecap="round" strokeDasharray=".1 4.6" />
            <circle cy="-101" r="2.5" fill={INKS[i % INKS.length]} />
          </g>
        ))}
        {DOTS.map((angle, i) => <circle key={angle} cy="-50" r={i % 3 === 0 ? 2.2 : 1.2} transform={`rotate(${angle})`} fill={INKS[i % INKS.length]} />)}
      </g>
    </svg>
  );
});
