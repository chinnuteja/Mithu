"use client";

import { memo, useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Idea } from "@/lib/types";

const VANE = "M30 4 C 50 22, 56 62, 47 98 C 43 114, 37 124, 30 130 C 23 124, 17 114, 13 98 C 4 62, 10 22, 30 4 Z";
const BARBS = "M30 34 L 45 24 M30 54 L 49 42 M30 74 L 49 62 M30 94 L 45 84 M30 34 L 15 24 M30 54 L 11 42 M30 74 L 11 62 M30 94 L 15 84";
const GREY = "#CBD3CD";

interface FeatherProps {
  idea: Idea;
  filled: boolean;
  /** Degrees; feathers lean outward around Mithu. */
  tilt?: number;
  /** Width of the feather drawing; the label below may be wider. */
  vaneClassName?: string;
  className?: string;
}

const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2;
  return { x: Math.cos(a), y: Math.sin(a), big: i % 2 === 0 };
});

function FeatherImpl({ idea, filled, tilt = 0, vaneClassName = "w-full", className }: FeatherProps) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const clip = `vane-${uid}`;
  const grad = `fill-${uid}`;

  // Count fill events to retrigger the sparkle burst (React's "adjust state on prop change" pattern).
  const [prevFilled, setPrevFilled] = useState(filled);
  const [burst, setBurst] = useState(0);
  if (filled !== prevFilled) {
    setPrevFilled(filled);
    if (filled) setBurst((b) => b + 1);
  }

  return (
    <div className={`relative flex flex-col items-center ${className ?? ""}`}>
      <motion.div
        className={`relative ${vaneClassName}`}
        style={{ rotate: tilt }}
        animate={filled && !reduce ? { scale: [1, 1.18, 1] } : { scale: 1 }}
        transition={{ duration: 0.6, delay: 0.5 }}
      >
        <svg
          viewBox="0 0 60 140"
          className="block w-full overflow-visible transition-[filter] duration-700"
          style={{ filter: filled ? `drop-shadow(0 4px 8px ${idea.color}66)` : "drop-shadow(0 2px 3px rgb(0 0 0 / 0.08))" }}
          aria-hidden
        >
          <defs>
            <clipPath id={clip}>
              <path d={VANE} />
            </clipPath>
            <linearGradient id={grad} x1="0" y1="1" x2="0.4" y2="0">
              <stop offset="0%" stopColor={idea.color} />
              <stop offset="100%" stopColor={idea.color} stopOpacity={0.65} />
            </linearGradient>
          </defs>
          <g clipPath={`url(#${clip})`}>
            <rect width="60" height="140" fill={GREY} />
            <motion.rect
              width="60"
              height="140"
              fill={`url(#${grad})`}
              initial={false}
              animate={{ y: filled ? 0 : 140 }}
              transition={{ duration: reduce ? 0 : 1, ease: [0.3, 0.7, 0.2, 1] }}
            />
            {filled && !reduce && (
              <motion.rect
                key={`shine-${burst}`}
                width="18"
                height="200"
                fill="white"
                opacity={0.45}
                initial={{ x: -40, y: -30, rotate: 25 }}
                animate={{ x: 90 }}
                transition={{ duration: 0.7, delay: 0.9, ease: "easeInOut" }}
              />
            )}
          </g>
          <path d={BARBS} stroke="white" strokeOpacity={0.55} strokeWidth={1.6} strokeLinecap="round" />
          <path
            d="M30 12 L30 138"
            stroke={filled ? idea.color : "#AAB5AE"}
            strokeWidth={2.6}
            strokeLinecap="round"
            style={{ filter: filled ? "brightness(0.75)" : undefined, transition: "stroke 0.8s" }}
          />
        </svg>

        {burst > 0 && !reduce && (
          <div key={burst} className="pointer-events-none absolute inset-0" aria-hidden>
            {SPARKS.map((s, i) => (
              <motion.span
                key={i}
                className="absolute left-1/2 top-1/2 block rounded-full"
                style={{
                  width: s.big ? 9 : 6,
                  height: s.big ? 9 : 6,
                  marginLeft: s.big ? -4.5 : -3,
                  marginTop: s.big ? -4.5 : -3,
                  background: s.big ? idea.color : "#FFC83D",
                  boxShadow: `0 0 8px ${idea.color}`,
                }}
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                animate={{ x: s.x * 52, y: s.y * 64, opacity: [0, 1, 0], scale: [0.4, 1.2, 0.6] }}
                transition={{ duration: 0.9, delay: 0.55, ease: "easeOut" }}
              />
            ))}
          </div>
        )}
      </motion.div>

      <div
        className={`-mt-[3.5cqw] flex size-[8.5cqw] items-center justify-center rounded-full border-2 bg-white text-[4.6cqw] leading-none shadow-sm transition-all duration-700 ${
          filled ? "" : "grayscale opacity-70"
        }`}
        style={{ borderColor: filled ? idea.color : "#E3E8E4" }}
      >
        {idea.icon}
      </div>
      <span
        className={`mt-[0.8cqw] whitespace-nowrap text-[3.9cqw] font-extrabold leading-tight transition-colors duration-700 ${
          filled ? "text-ink" : "text-ink/45"
        }`}
      >
        {idea.label.en}
      </span>
    </div>
  );
}

export const Feather = memo(FeatherImpl);
