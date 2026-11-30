"use client";

import { useSyncExternalStore } from "react";
import { isMuted, setMuted, subscribeMuted, unlockAudio } from "@/lib/sounds";
import { LockIcon, MicIcon, SpeakerIcon, SpeakerOffIcon } from "./icons";
import { ParrotPortrait } from "./Parrot";

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="brand-mark"><ParrotPortrait className="w-7" /></span>
      <span className="font-display text-[1.7rem] leading-none">Mithu</span>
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
      className="header-control hover:bg-cream-deep"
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
      className="header-control max-sm:!hidden"
    >
      <MicIcon className="size-4" />
      {keysPresent ? "Live voice: keys found, coming next" : "Live voice: add keys to enable"}
      <LockIcon className="size-3.5" />
    </button>
  );
}

export function TopBar({ liveVoiceKeys }: { liveVoiceKeys: boolean }) {
  return (
    <header className="site-header">
      <Logo />
      <div className="flex items-center gap-2">
        <LiveVoiceChip keysPresent={liveVoiceKeys} />
        <SoundToggle />
      </div>
    </header>
  );
}
