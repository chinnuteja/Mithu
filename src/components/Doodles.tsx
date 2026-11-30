"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Shared SVG filters, rendered once:
 *  - #boil:   "boiling line" wobble for hand-drawn layers (seed changes ~8×/s)
 *  - #crayon: waxy, grainy crayon fill with visible stroke direction
 *  - #ink:    uneven rubber-stamp ink
 *  - #graphite: soft grain for pencil marks
 */
export function DoodleDefs({ boil = true }: { boil?: boolean }) {
  const turb = useRef<SVGFETurbulenceElement>(null);
  useEffect(() => {
    if (!boil || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let seed = 1;
    const id = setInterval(() => {
      seed = (seed % 6) + 1;
      turb.current?.setAttribute("seed", String(seed));
    }, 125);
    return () => clearInterval(id);
  }, [boil]);

  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden focusable="false">
      <defs>
        <filter id="boil" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence ref={turb} type="turbulence" baseFrequency="0.035" numOctaves="2" seed="1" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="crayon" x="-4%" y="-4%" width="108%" height="108%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05 0.75" numOctaves="2" seed="4" result="streak" />
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="11" result="grain" />
          <feComposite in="streak" in2="grain" operator="arithmetic" k2="0.55" k3="0.55" result="tex" />
          <feColorMatrix in="tex" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 2.2" result="mask" />
          <feComposite in="SourceGraphic" in2="mask" operator="in" result="wax" />
          <feDisplacementMap in="wax" in2="grain" scale="3" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="ink" x="-6%" y="-10%" width="112%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="3" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3 2.45" result="mask" />
          <feComposite in="SourceGraphic" in2="mask" operator="in" />
        </filter>
        <filter id="graphite" x="-4%" y="-4%" width="108%" height="108%">
          <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="8" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.8 1.7" result="mask" />
          <feComposite in="SourceGraphic" in2="mask" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}

export function Tape({ style, className }: { style?: CSSProperties; className?: string }) {
  return <span className={`tape ${className ?? ""}`} style={style} aria-hidden />;
}

/** A shiny gold star sticker with a white die-cut border. */
export function GoldStar({ size = 44, style, className }: { size?: number; style?: CSSProperties; className?: string }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} style={style} className={className} aria-hidden>
      <defs>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2a8" />
          <stop offset="0.45" stopColor="#f4c430" />
          <stop offset="1" stopColor="#c98a0b" />
        </linearGradient>
      </defs>
      <path
        d="M30 2 37.6 20.4 57.4 21.6 42.2 34.4 47 53.8 30 43.2 13 53.8 17.8 34.4 2.6 21.6 22.4 20.4Z"
        fill="#fff"
        stroke="#fff"
        strokeWidth="5"
        strokeLinejoin="round"
        style={{ filter: "drop-shadow(0 1.5px 1px rgb(60 30 8 / .35))" }}
      />
      <path d="M30 6 36.2 21.8 53 22.9 40.1 33.8 44.2 50.2 30 41.2 15.8 50.2 19.9 33.8 7 22.9 23.8 21.8Z" fill="url(#gold)" />
      <path d="M24 20 29 12 31 19Z" fill="#fff" opacity=".6" />
    </svg>
  );
}

/** A tilted rubber stamp in red ink. */
export function Stamp({ children, rotate = -8, size = 34, style }: { children: ReactNode; rotate?: number; size?: number; style?: CSSProperties }) {
  return (
    <div
      className="hand font-bold whitespace-nowrap"
      style={{
        color: "var(--color-redpen)",
        border: "4px solid var(--color-redpen)",
        outline: "2px solid var(--color-redpen)",
        outlineOffset: "3px",
        borderRadius: 10,
        padding: "2px 14px 0",
        fontSize: size,
        lineHeight: 1.15,
        transform: `rotate(${rotate}deg)`,
        mixBlendMode: "multiply",
        filter: "url(#ink)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function HandsetIcon({ down = false, className }: { down?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <g transform={down ? "rotate(135 24 24)" : undefined}>
        <path
          d="M14 6c3-1 5 0 6 3l2 6c1 2 0 4-2 5l-3 2c2 5 6 9 11 11l2-3c1-2 3-3 5-2l6 2c3 1 4 3 3 6l-1 4c-1 3-4 4-7 3C21 40 8 27 5 13c-1-3 1-6 4-7Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export type FaceKind = "great" | "okay" | "unsure";

/** Pencil faces for the self-rating. */
export function FaceDoodle({ kind, className }: { kind: FaceKind; className?: string }) {
  const mouth = {
    great: "M22 38 C 28 50, 44 50, 50 38 C 44 42, 28 42, 22 38 Z",
    okay: "M24 41 C 30 47, 42 47, 48 41",
    unsure: "M24 44 C 29 40, 33 47, 38 43 S 45 41, 48 44",
  }[kind];
  return (
    <svg viewBox="0 0 72 72" className={className} aria-hidden>
      <g fill="none" stroke="#4a4a4a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" filter="url(#graphite)">
        <path d="M36 6 C 54 5, 67 18, 66 36 C 66 54, 53 67, 35 66 C 17 66, 5 53, 6 35 C 7 19, 19 7, 36 6 Z" />
        {kind === "great" ? (
          <>
            <path d="M22 27 q 4 -6 8 0" />
            <path d="M42 27 q 4 -6 8 0" />
          </>
        ) : (
          <>
            <circle cx="26" cy="28" r="2.4" fill="#4a4a4a" />
            <circle cx="46" cy="28" r="2.4" fill="#4a4a4a" />
          </>
        )}
        {kind === "unsure" && <path d="M40 19 l 10 -3" />}
        <path d={mouth} fill={kind === "great" ? "#e87a8a" : "none"} />
      </g>
    </svg>
  );
}

export type DoodleIconKind = "book" | "call" | "voice" | "teacher";

/** Small ballpoint icons for the journey chits. */
export function DoodleIcon({ kind, className }: { kind: DoodleIconKind; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <g fill="none" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {kind === "book" && (
          <>
            <path d="M6 12 C 14 9, 20 10, 24 14 C 28 10, 34 9, 42 12 L 42 38 C 34 35, 28 36, 24 40 C 20 36, 14 35, 6 38 Z" />
            <path d="M24 14 L 24 40" />
            <path d="M11 19 l 8 1 M11 25 l 8 1 M29 20 l 8 -1" opacity=".7" />
            <path d="M31 27 l 3 3 l 5 -7" stroke="var(--color-redpen)" />
          </>
        )}
        {kind === "call" && (
          <>
            <path d="M14 5 L 32 5 C 35 5, 36 7, 36 9 L 36 40 C 36 42, 35 43, 32 43 L 14 43 C 12 43, 11 42, 11 40 L 11 8 C 11 6, 12 5, 14 5 Z" />
            <path d="M20 38 l 7 0" />
            <path d="M17 18 c 3 -4 9 -4 12 0 c -1 5 -4 7 -6 7 c -3 0 -5 -3 -6 -7 Z" fill="#7ccf8a" stroke="var(--color-ink)" />
            <path d="M29 17 l 4 1 l -3 2" fill="#e0362b" />
            <path d="M40 14 q 4 4 0 8 M43 11 q 7 7 0 14" opacity=".8" />
          </>
        )}
        {kind === "voice" && (
          <>
            <path d="M8 10 C 8 7, 10 6, 13 6 L 37 6 C 40 6, 42 8, 42 11 L 42 28 C 42 31, 40 33, 37 33 L 20 33 L 11 41 L 13 33 C 10 33, 8 31, 8 28 Z" />
            <path d="M16 20 l 0 2 M21 15 l 0 12 M26 12 l 0 18 M31 16 l 0 10 M36 19 l 0 4" stroke="var(--color-teal)" />
          </>
        )}
        {kind === "teacher" && (
          <>
            <path d="M10 6 L 38 6 L 38 42 L 10 42 Z" />
            <path d="M15 14 l 12 0 M15 21 l 16 0 M15 28 l 10 0" opacity=".6" />
            <path d="M24 33 l 4 4 l 10 -13" stroke="var(--color-redpen)" strokeWidth="2.8" />
            <circle cx="33" cy="15" r="5" stroke="var(--color-redpen)" />
          </>
        )}
      </g>
    </svg>
  );
}
