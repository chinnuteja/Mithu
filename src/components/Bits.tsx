"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { GoldStar, Tape } from "./Doodles";

/** Scales a fixed-size design (e.g. a 470×520 notebook page) to the container's width. */
export function ScaleBox({ w, h, children, className }: { w: number; h: number; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => el.style.setProperty("--k", String(entry.contentRect.width / w)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div ref={ref} className={`relative w-full ${className ?? ""}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: w, height: h, transform: "scale(var(--k, 0.75))" }}>
        {children}
      </div>
    </div>
  );
}

/** "Send this page to Papa" and "See the teacher's morning", as paper chits. */
export function ResultChits({ vertical = true }: { vertical?: boolean }) {
  const chits = [
    { href: "/parent", text: "Send this page to Papa →", tilt: -3, color: "#fff6d6" },
    { href: "/teacher", text: "See the teacher's morning →", tilt: 2.5, color: "#fffaf0" },
  ];
  return (
    <nav className={`flex ${vertical ? "flex-col gap-6" : "flex-col gap-3"}`} aria-label="What happens next">
      {chits.map((c, i) => (
        <motion.div
          key={c.href}
          className="drop relative"
          initial={{ opacity: 0, y: -18, rotate: c.tilt - 8 }}
          animate={{ opacity: 1, y: 0, rotate: c.tilt }}
          transition={{ delay: 0.3 + i * 0.2, type: "spring", stiffness: 260, damping: 18 }}
        >
          <Link href={c.href} className="chit hand block px-5 py-4 text-[22px] font-bold leading-tight text-ink transition hover:text-redpen" style={{ background: c.color }}>
            {c.text}
          </Link>
          <Tape style={{ left: "35%", top: -12, width: 64, transform: "rotate(-6deg)" }} />
        </motion.div>
      ))}
    </nav>
  );
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(7);
const STARS = Array.from({ length: 24 }, () => ({
  left: rand() * 100,
  end: 45 + rand() * 50,
  delay: rand() * 0.9,
  dur: 1.3 + rand() * 0.8,
  spin: (rand() - 0.5) * 540,
  size: 24 + rand() * 24,
}));
/** Stars that stay stuck on the page afterwards (percent of the area). */
const KEEPERS = [
  { left: 56, end: 16, size: 46, spin: 200, delay: 0.2 },
  { left: 82, end: 50, size: 40, spin: -160, delay: 0.5 },
  { left: 61, end: 62, size: 34, spin: 120, delay: 0.8 },
];

/** 4/4: gold star stickers rain down; a few stick to the page. */
export function StarRain({ fixed = false }: { fixed?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div className={`pointer-events-none ${fixed ? "fixed" : "absolute"} inset-0 z-40 overflow-hidden`} aria-hidden>
      {!reduce &&
        STARS.map((s, i) => (
          <motion.div
            key={i}
            className="absolute"
            style={{ left: `${s.left}%` }}
            initial={{ top: "-8%", rotate: 0, opacity: 1 }}
            animate={{ top: `${s.end}%`, rotate: s.spin, opacity: [1, 1, 0] }}
            transition={{ duration: s.dur, delay: s.delay, ease: [0.3, 0.2, 0.4, 1], opacity: { duration: s.dur + 0.6, delay: s.delay, times: [0, 0.7, 1] } }}
          >
            <GoldStar size={s.size} />
          </motion.div>
        ))}
      {!fixed &&
        KEEPERS.map((s, i) => (
          <motion.div
            key={`k${i}`}
            className="absolute"
            style={{ left: `${s.left}%` }}
            initial={reduce ? false : { top: "-8%", rotate: 0 }}
            animate={{ top: `${s.end}%`, rotate: s.spin }}
            transition={{ duration: 1.4, delay: s.delay, type: "spring", stiffness: 70, damping: 12 }}
          >
            <GoldStar size={s.size} />
          </motion.div>
        ))}
    </div>
  );
}

/** A torn paper chit for short messages (the decline toast). */
export function ChitToast({ message }: { message: string | null }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-8 z-50 flex justify-center px-4" role="status" aria-live="polite">
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            className="drop"
            initial={{ opacity: 0, y: 30, rotate: -6 }}
            animate={{ opacity: 1, y: 0, rotate: -2 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ type: "spring", stiffness: 380, damping: 22 }}
          >
            <p className="chit hand px-7 py-3 text-[26px] font-bold text-ink">{message}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
