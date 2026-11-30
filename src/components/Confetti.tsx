"use client";

import { motion, useReducedMotion } from "framer-motion";

// Small seeded PRNG so the confetti layout is pure and identical every render.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COLORS = ["#FFA41B", "#14B8A6", "#A855F7", "#3B82F6", "#2E9E5B", "#E5484D", "#FFC83D"];
const rand = mulberry32(42);
const PIECES = Array.from({ length: 64 }, (_, i) => ({
  left: rand() * 100,
  delay: rand() * 0.7,
  duration: 2.2 + rand() * 1.6,
  drift: (rand() - 0.5) * 60,
  spin: (rand() - 0.5) * 900,
  size: 5 + rand() * 6,
  round: i % 3 === 0,
  color: COLORS[i % COLORS.length],
}));

export function Confetti() {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden>
      {PIECES.map((p, i) => (
        <motion.span
          key={i}
          className="absolute top-0 block"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 1.6,
            borderRadius: p.round ? "999px" : "2px",
            background: p.color,
          }}
          initial={{ y: "-5cqh", x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: "105cqh", x: p.drift, rotate: p.spin, opacity: [1, 1, 0.9, 0] }}
          transition={{ duration: p.duration, delay: p.delay, ease: [0.25, 0.6, 0.5, 1] }}
        />
      ))}
    </div>
  );
}
