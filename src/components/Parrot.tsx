"use client";

import { memo, useId } from "react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import type { MithuMood } from "@/lib/timeline";

const C = {
  green: "#46C172",
  greenLight: "#7EDB9C",
  greenDark: "#2E9E5B",
  greenDeep: "#1F7A43",
  belly: "#CDF3D6",
  beak: "#FFC83D",
  beakDark: "#EE9E16",
  ink: "#1B2430",
  blush: "#FF8F7A",
  feet: "#F5A524",
  greyTail: "#A9BDB0",
  mango: "#E8930C",
  berry: "#E5484D",
};

interface ParrotProps {
  mood: MithuMood;
  /** Beak opens and closes. */
  talking?: boolean;
  /** Gentle bounce, used while the phone rings. */
  bounce?: boolean;
  /** One colour (or null for grey) per tail feather; mirrors the earned big feathers. */
  tailColors?: readonly (string | null)[];
  className?: string;
}

const LEAF = "M0 0 C -9 14, -9 36, 0 52 C 9 36, 9 14, 0 0 Z";
const CREST = "M0 0 C -7 -10, -7 -26, 0 -36 C 7 -26, 7 -10, 0 0 Z";
const stepEase = (p: number) => Math.round(p * 4) / 4;
// Exits need their own finite transition, or looping overlays would never leave.
const EXIT: Transition = { duration: 0.2, repeat: 0, delay: 0 };

function bodyAnimation(mood: MithuMood): { animate: Record<string, number | number[]>; transition: Transition } {
  const spring: Transition = { type: "spring", stiffness: 140, damping: 14 };
  switch (mood) {
    case "talking":
      return {
        animate: { y: [0, -4, 0, -2, 0], rotate: [0, -2, 0, 2, 0], x: 0, scale: 1 },
        transition: { duration: 0.9, repeat: Infinity, ease: "easeInOut" },
      };
    case "listening":
      return {
        animate: { rotate: -9, y: [0, -2, 0], x: 0, scale: 1 },
        transition: { rotate: spring, y: { duration: 2.2, repeat: Infinity, ease: "easeInOut" } },
      };
    case "confused":
      return {
        animate: { rotate: 10, y: [0, -3, 0], x: 0, scale: 1 },
        transition: { rotate: spring, y: { duration: 1.6, repeat: Infinity, ease: "easeInOut" } },
      };
    case "mimic":
      return {
        animate: { x: [0, -5, 5, -5, 5, 0], rotate: [0, -3, 3, -3, 3, 0], y: 0, scale: 1 },
        transition: { duration: 0.5, repeat: Infinity, ease: stepEase },
      };
    case "happy":
      return {
        animate: { y: [0, -18, 0, -6, 0], scale: [1, 1.08, 1, 1.04, 1], rotate: 0, x: 0 },
        transition: { duration: 1.1, repeat: Infinity, repeatDelay: 0.15, ease: "easeOut" },
      };
    default:
      return {
        animate: { y: [0, -3, 0], rotate: 0, x: 0, scale: 1 },
        transition: { y: { duration: 2.6, repeat: Infinity, ease: "easeInOut" }, default: spring },
      };
  }
}

const PUPIL_LOOK: Record<MithuMood, { x: number; y: number }> = {
  idle: { x: 0, y: 0 },
  talking: { x: 0, y: 1 },
  listening: { x: -2, y: 4 },
  confused: { x: 4, y: -5 },
  mimic: { x: 0, y: 0 },
  happy: { x: 0, y: 0 },
};

function Eye({ cx, cy, mood, reduce }: { cx: number; cy: number; mood: MithuMood; reduce: boolean }) {
  if (mood === "happy") {
    return (
      <path
        d={`M${cx - 14} ${cy + 5} Q ${cx} ${cy - 13} ${cx + 14} ${cy + 5}`}
        fill="none"
        stroke={C.ink}
        strokeWidth={6}
        strokeLinecap="round"
      />
    );
  }
  if (mood === "mimic") {
    return (
      <g>
        <ellipse cx={cx} cy={cy} rx={21} ry={23} fill="white" stroke={C.greenDeep} strokeWidth={1.5} />
        <motion.path
          d={`M${cx} ${cy} m0 -2 a2 2 0 1 1 -2 2 a5 5 0 1 1 5 5 a9 9 0 1 1 -9 -9 a13 13 0 1 1 13 13`}
          fill="none"
          stroke={C.ink}
          strokeWidth={2.6}
          strokeLinecap="round"
          style={{ originX: "50%", originY: "50%" }}
          animate={reduce ? { rotate: 0 } : { rotate: 360 }}
          transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
        />
      </g>
    );
  }
  const look = PUPIL_LOOK[mood];
  return (
    <motion.g
      style={{ originX: "50%", originY: "50%" }}
      animate={reduce ? { scaleY: 1 } : { scaleY: [1, 1, 0.08, 1] }}
      transition={{ duration: 4.2, times: [0, 0.93, 0.965, 1], repeat: Infinity }}
    >
      <ellipse cx={cx} cy={cy} rx={21} ry={23} fill="white" stroke={C.greenDeep} strokeWidth={1.5} />
      <motion.g animate={look} transition={{ type: "spring", stiffness: 180, damping: 16 }}>
        <circle cx={cx} cy={cy + 2} r={12} fill={C.ink} />
        <circle cx={cx + 4.5} cy={cy - 3} r={4.2} fill="white" />
        <circle cx={cx - 4} cy={cy + 6} r={1.8} fill="white" opacity={0.8} />
      </motion.g>
    </motion.g>
  );
}

function ParrotImpl({ mood, talking = false, bounce = false, tailColors = [], className }: ParrotProps) {
  const reduce = !!useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const bodyGrad = `body-${uid}`;
  const beakGrad = `beak-${uid}`;
  const body = bodyAnimation(mood);
  const still = { x: 0, y: 0, rotate: mood === "listening" ? -9 : mood === "confused" ? 10 : 0, scale: 1 };
  const flap = mood === "happy" && !reduce;

  return (
    <svg viewBox="0 0 300 300" className={className} role="img" aria-label={`Mithu the parrot (${mood})`}>
      <defs>
        <radialGradient id={bodyGrad} cx="38%" cy="30%" r="75%">
          <stop offset="0%" stopColor={C.greenLight} />
          <stop offset="55%" stopColor={C.green} />
          <stop offset="100%" stopColor={C.greenDark} />
        </radialGradient>
        <linearGradient id={beakGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFDA6B" />
          <stop offset="100%" stopColor={C.beak} />
        </linearGradient>
      </defs>

      <motion.g
        animate={bounce && !reduce ? { y: [0, -12, 0] } : { y: 0 }}
        transition={{ duration: 1.1, repeat: bounce ? Infinity : 0, ease: "easeInOut" }}
      >
        <motion.g
          style={{ originX: "50%", originY: "88%" }}
          animate={reduce ? still : body.animate}
          transition={reduce ? { duration: 0.2 } : body.transition}
        >
          <g transform="translate(30,40)">
            {/* Tail: four feathers that take on the colours the child earns */}
            {[34, 12, -12, -34].map((angle, i) => (
              <motion.path
                key={angle}
                d={LEAF}
                transform={`translate(120,188) rotate(${angle})`}
                initial={false}
                animate={{ fill: tailColors[i] ?? C.greyTail }}
                transition={{ duration: 0.8 }}
                stroke="white"
                strokeOpacity={0.5}
                strokeWidth={1.5}
              />
            ))}

            {/* Crest */}
            <motion.g
              style={{ originX: "50%", originY: "100%" }}
              animate={mood === "happy" && !reduce ? { rotate: [0, -6, 6, 0] } : { rotate: 0 }}
              transition={{ duration: 0.6, repeat: mood === "happy" ? Infinity : 0 }}
            >
              <path d={CREST} transform="translate(110,58) rotate(-26)" fill={C.greenDark} />
              <path d={CREST} transform="translate(120,54) rotate(0)" fill={C.green} />
              <path d={CREST} transform="translate(130,58) rotate(26)" fill={C.greenDark} />
            </motion.g>

            {/* Wings */}
            <motion.path
              d="M60 98 C 26 112, 24 172, 50 196 C 62 180, 72 140, 60 98 Z"
              fill={C.greenDark}
              style={{ originX: "90%", originY: "10%" }}
              animate={flap ? { rotate: [0, 16, 0] } : { rotate: 0 }}
              transition={{ duration: 0.55, repeat: flap ? Infinity : 0 }}
            />
            <motion.path
              d="M180 98 C 214 112, 216 172, 190 196 C 178 180, 168 140, 180 98 Z"
              fill={C.greenDark}
              style={{ originX: "10%", originY: "10%" }}
              animate={flap ? { rotate: [0, -16, 0] } : { rotate: 0 }}
              transition={{ duration: 0.55, repeat: flap ? Infinity : 0 }}
            />

            {/* Body */}
            <circle cx={120} cy={128} r={80} fill={`url(#${bodyGrad})`} />
            <ellipse cx={120} cy={168} rx={52} ry={38} fill={C.belly} />
            <path
              d="M96 160 q 6 6 12 0 M112 160 q 6 6 12 0 M128 160 q 6 6 12 0 M104 176 q 6 6 12 0 M120 176 q 6 6 12 0"
              fill="none"
              stroke={C.green}
              strokeOpacity={0.45}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <ellipse cx={86} cy={74} rx={22} ry={12} fill="white" opacity={0.22} transform="rotate(-28 86 74)" />

            {/* Feet */}
            <g fill={C.feet}>
              <ellipse cx={102} cy={206} rx={11} ry={6} />
              <ellipse cx={138} cy={206} rx={11} ry={6} />
            </g>

            {/* Cheeks */}
            <circle cx={68} cy={130} r={12} fill={C.blush} opacity={0.5} />
            <circle cx={172} cy={130} r={12} fill={C.blush} opacity={0.5} />

            {/* Eyes */}
            <Eye cx={90} cy={104} mood={mood} reduce={reduce} />
            <Eye cx={150} cy={104} mood={mood} reduce={reduce} />

            {/* Confused eyebrow */}
            <AnimatePresence>
              {mood === "confused" && (
                <motion.path
                  key="brow"
                  d="M134 72 Q 150 62 166 72"
                  fill="none"
                  stroke={C.greenDeep}
                  strokeWidth={5}
                  strokeLinecap="round"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: EXIT }}
                />
              )}
            </AnimatePresence>

            {/* Beak: mouth, lower beak (moves when talking), upper hooked beak */}
            <ellipse cx={120} cy={142} rx={11} ry={8} fill="#7A2B2B" />
            <motion.path
              d="M107 136 C 110 152, 130 152, 133 136 C 126 141, 114 141, 107 136 Z"
              fill={C.beakDark}
              animate={talking && !reduce ? { y: [0, 8, 2, 9, 1, 7, 0] } : { y: 0 }}
              transition={talking ? { duration: 0.6, repeat: Infinity, ease: "easeInOut" } : { duration: 0.15 }}
            />
            <path
              d="M100 121 C 105 109, 135 109, 140 121 C 142 133, 133 147, 122 155 C 118 158, 115 154, 116 149 C 108 142, 99 133, 100 121 Z"
              fill={`url(#${beakGrad})`}
              stroke={C.beakDark}
              strokeWidth={1.5}
            />
            <ellipse cx={113} cy={119} rx={6} ry={3} fill="white" opacity={0.55} />
          </g>
        </motion.g>

        {/* --- Mood overlays (outside the body so they don't shake) --- */}
        <AnimatePresence>
          {mood === "listening" && (
            <motion.g key="listen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: EXIT }}>
              {[12, 22, 32].map((r, i) => (
                <motion.path
                  key={r}
                  d={`M${250 + r * 0.2} ${135 - r} A ${r} ${r} 0 0 1 ${250 + r * 0.2} ${135 + r}`}
                  fill="none"
                  stroke={C.greenDark}
                  strokeWidth={5}
                  strokeLinecap="round"
                  animate={reduce ? { opacity: 0.6 } : { opacity: [0.1, 0.9, 0.1] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </motion.g>
          )}

          {mood === "confused" &&
            [
              { x: 236, size: 40, delay: 0 },
              { x: 262, size: 28, delay: 0.5 },
              { x: 210, size: 24, delay: 1 },
            ].map((q) => (
              <motion.text
                key={`q-${q.x}`}
                x={q.x}
                y={78}
                fontSize={q.size}
                fontWeight={900}
                fill={C.mango}
                stroke="white"
                strokeWidth={4}
                paintOrder="stroke"
                textAnchor="middle"
                initial={{ opacity: 0, y: 10 }}
                animate={reduce ? { opacity: 1, y: 0 } : { opacity: [0, 1, 1, 0], y: [12, 0, -14, -30] }}
                exit={{ opacity: 0, transition: EXIT }}
                transition={{ duration: 1.8, repeat: Infinity, delay: q.delay, ease: "easeOut" }}
              >
                ?
              </motion.text>
            ))}

          {mood === "mimic" && (
            <motion.g
              key="squawk"
              style={{ originX: "10%", originY: "100%" }}
              initial={{ scale: 0, rotate: -12, opacity: 0 }}
              animate={{ scale: 1, rotate: reduce ? 0 : [0, -4, 4, 0], opacity: 1 }}
              exit={{ scale: 0, opacity: 0, transition: EXIT }}
              transition={{ scale: { type: "spring", stiffness: 380, damping: 14 }, rotate: { duration: 0.4, repeat: Infinity } }}
            >
              <path d="M196 62 L 186 86 L 214 64 Z" fill="white" stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
              <rect x={170} y={14} width={122} height={50} rx={18} fill="white" stroke={C.ink} strokeWidth={3} />
              <rect x={194} y={60} width={20} height={6} fill="white" />
              <text x={231} y={48} textAnchor="middle" fontSize={23} fontWeight={900} fill={C.berry} letterSpacing={0.5}>
                SQUAWK!
              </text>
            </motion.g>
          )}

          {mood === "happy" &&
            [
              { x: 40, y: 90, s: 1, d: 0 },
              { x: 262, y: 70, s: 1.3, d: 0.35 },
              { x: 268, y: 200, s: 0.8, d: 0.7 },
              { x: 30, y: 210, s: 0.9, d: 0.2 },
            ].map((p) => (
              <motion.path
                key={`spark-${p.x}`}
                d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z"
                fill="#FFC83D"
                initial={{ opacity: 0, scale: 0, x: p.x, y: p.y }}
                animate={reduce ? { opacity: 1, scale: p.s, x: p.x, y: p.y } : { opacity: [0, 1, 0], scale: [0, p.s, 0], x: p.x, y: p.y, rotate: [0, 90] }}
                exit={{ opacity: 0, transition: EXIT }}
                transition={{ duration: 1.2, repeat: Infinity, delay: p.d }}
              />
            ))}
        </AnimatePresence>
      </motion.g>
    </svg>
  );
}

export const Parrot = memo(ParrotImpl);
