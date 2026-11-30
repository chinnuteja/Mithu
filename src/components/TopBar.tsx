"use client";

import { useSyncExternalStore } from "react";
import { isMuted, setMuted, subscribeMuted, unlockAudio } from "@/lib/sounds";
import { LockIcon, MicIcon, SpeakerIcon, SpeakerOffIcon } from "./icons";

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="flex size-9 items-center justify-center rounded-xl bg-leaf text-xl shadow-sm shadow-leaf/30" aria-hidden>
        🦜
      </span>
      <span className="text-xl font-black tracking-tight">Mithu</span>
    </span>
  );
}

function SoundToggle() {
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false);
  return (
    <button
      type="button"
      onClick={() => {
        unlockAudio();
        setMuted(!muted);
      }}
      className="flex h-9 items-center gap-1.5 rounded-full bg-white/80 px-3 text-sm font-bold text-ink ring-1 ring-ink/10 transition hover:bg-white"
      aria-pressed={!muted}
      aria-label={muted ? "Turn sound on" : "Turn sound off"}
    >
      {muted ? <SpeakerOffIcon className="size-4" /> : <SpeakerIcon className="size-4" />}
      <span className="hidden sm:inline">{muted ? "Sound off" : "Sound on"}</span>
    </button>
  );
}

/** Disabled on purpose: the live voice pipeline lands in the next build. */
function LiveVoiceChip({ keysPresent }: { keysPresent: boolean }) {
  return (
    <button
      type="button"
      disabled
      aria-disabled
      title={
        keysPresent
          ? "Keys found. Live voice is wired up in the next build."
          : "Add SARVAM_API_KEY, LLM_PROVIDER and LLM_API_KEY to .env (see .env.example)"
      }
      className="hidden h-9 cursor-not-allowed items-center gap-1.5 rounded-full border-2 border-dashed border-ink/15 px-3 text-sm font-bold text-ink/45 sm:flex"
    >
      <MicIcon className="size-4" />
      {keysPresent ? "Live voice: keys found, coming next" : "Live voice: add keys to enable"}
      <LockIcon className="size-3.5" />
    </button>
  );
}

export function TopBar({ liveVoiceKeys }: { liveVoiceKeys: boolean }) {
  return (
    <header className="mx-auto flex h-14 w-full max-w-[1320px] shrink-0 items-center justify-between px-4 md:px-8">
      <Logo />
      <div className="flex items-center gap-2">
        <LiveVoiceChip keysPresent={liveVoiceKeys} />
        <SoundToggle />
      </div>
    </header>
  );
}
