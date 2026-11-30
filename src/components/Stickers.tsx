"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { isMuted, setMuted, subscribeMuted, unlockAudio } from "@/lib/sounds";
import { MithuFace } from "./MithuDoodle";

/** A die-cut sticker: white border, slight lift. */
function Sticker({ children, tilt = 0, className }: { children: ReactNode; tilt?: number; className?: string }) {
  return (
    <div className={`drop ${className ?? ""}`} style={{ transform: `rotate(${tilt}deg)` }}>
      <div className="rounded-[14px] bg-white p-[4px]">{children}</div>
    </div>
  );
}

export function LogoSticker() {
  return (
    <Sticker tilt={-3}>
      <div className="paper flex items-center gap-2 rounded-[10px] py-1 pl-2 pr-4">
        <MithuFace className="h-10 w-12" />
        <span className="hand text-[30px] font-bold leading-none text-ink">Mithu</span>
      </div>
    </Sticker>
  );
}

export function SoundSticker() {
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false);
  return (
    <button
      type="button"
      onClick={() => {
        unlockAudio();
        setMuted(!muted);
      }}
      aria-pressed={!muted}
      aria-label={muted ? "Turn sound on" : "Turn sound off"}
      className="transition hover:-translate-y-0.5"
    >
      <Sticker tilt={2}>
        <span className="flex items-center gap-1.5 rounded-[10px] bg-[#fff6d6] px-3 py-1">
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
            <g fill="none" stroke="#1B3FA0" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9 L 8 9 L 13 5 L 13 19 L 8 15 L 4 15 Z" fill="#7fb2f0" />
              {muted ? <path d="M16 9 l 5 6 M21 9 l -5 6" stroke="#D7263D" /> : <path d="M16 9 q 3 3 0 6 M18.5 6.5 q 5 5.5 0 11" />}
            </g>
          </svg>
          <span className="hand text-[18px] font-bold text-ink">{muted ? "Sound off" : "Sound on"}</span>
        </span>
      </Sticker>
    </button>
  );
}

/** Disabled on purpose: the live voice pipeline lands in a later build. */
export function LiveVoiceSticker({ keysPresent }: { keysPresent: boolean }) {
  return (
    <button
      type="button"
      disabled
      aria-disabled
      title={keysPresent ? "Keys found. Live voice is wired up in a later build." : "Add SARVAM_API_KEY, LLM_PROVIDER and LLM_API_KEY to .env (see .env.example)"}
      className="cursor-not-allowed"
    >
      <Sticker tilt={-1.5}>
        <span className="flex items-center gap-1.5 rounded-[10px] border-2 border-dashed border-[#b8b8b8] bg-[#f3f3ef] px-3 py-0.5 opacity-80">
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
            <g fill="none" stroke="#6a6a6a" strokeWidth={2} strokeLinecap="round">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11 a 7 7 0 0 0 14 0 M12 18 v 3" />
            </g>
          </svg>
          <span className="hand text-[16px] text-[#6a6a6a]">{keysPresent ? "Live voice: keys found, coming next" : "Live voice: add keys to enable"}</span>
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden>
            <g fill="none" stroke="#6a6a6a" strokeWidth={2.2} strokeLinecap="round">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11 V 8 a 4 4 0 0 1 8 0 v 3" />
            </g>
          </svg>
        </span>
      </Sticker>
    </button>
  );
}
