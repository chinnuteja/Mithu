import { memo } from "react";
import { FolkIcon } from "./FolkArt";

export type WaveMode = "off" | "voice" | "noisy";

const BARS = 26;
// Deterministic per-bar timing so bars move out of sync like a real voice.
const BAR_STYLE = Array.from({ length: BARS }, (_, i) => {
  const wobble = Math.sin(i * 1.7) * 0.5 + 0.5;
  const envelope = Math.sin((i / (BARS - 1)) * Math.PI);
  return {
    height: `${30 + envelope * 70}%`,
    d: `${0.55 + wobble * 0.6}s`,
    delay: `${-(i * 0.13) % 1}s`,
  };
});

const JAGGED = "M0 20 L8 6 L14 30 L22 12 L28 34 L36 4 L44 28 L50 14 L58 36 L66 8 L72 26 L80 2 L88 32 L94 16 L102 38 L110 10 L116 24 L124 6 L132 30 L140 14 L146 36 L154 8 L160 20";

/** The child's voice at the bottom of the phone. Noisy turns turn jagged and grey. */
function WaveformImpl({ mode }: { mode: WaveMode }) {
  if (mode === "off") {
    return (
      <div className="flex h-full items-center justify-center" aria-hidden>
        <div className="h-px w-[27cqw] bg-[#60374D]/40" />
      </div>
    );
  }
  if (mode === "noisy") {
    return (
      <div className="relative flex h-full items-center justify-center" aria-hidden>
        <svg viewBox="0 0 160 40" preserveAspectRatio="none" className="static-jitter h-[70%] w-[59%]">
          <path d={JAGGED} fill="none" stroke="#534B63" strokeWidth={2.4} strokeLinejoin="bevel" />
          <path d={JAGGED} fill="none" stroke="#F9E2B7" strokeWidth={1.2} transform="translate(4 3)" opacity={0.8} />
        </svg>
        <FolkIcon kind="tv" className="absolute right-[5cqw] top-1/2 size-[8cqw] -translate-y-1/2 rotate-8 text-[#503756]" />
      </div>
    );
  }
  return (
    <div className="flex h-full items-center justify-center gap-[0.9cqw]" aria-hidden>
      {BAR_STYLE.map((s, i) => (
        <span
          key={i}
          className="wave-bar w-[1.3cqw] bg-gradient-to-t from-[#683B5F] to-[#F8DB9D]"
          style={{ height: s.height, ["--d" as string]: s.d, ["--delay" as string]: s.delay }}
        />
      ))}
    </div>
  );
}

export const Waveform = memo(WaveformImpl);
