"use client";

import { useEffect, useRef } from "react";
import type { CallController } from "./useCallTimeline";
import type { Idea } from "./types";
import { playChime, playHangUp, playSquawk, startStatic, stopStatic } from "./sounds";

/**
 * Turns timeline changes into sound effects. Jumps (seek / restart / skip) are
 * silent, so scrubbing never fires a burst of chimes.
 */
export function useCallSounds(call: CallController, ideas: readonly Idea[], active: boolean) {
  const { frame, playing, ended, hungUp, seekVersion } = call;
  const prev = useRef({ earned: 0, turnId: "", ended: false, seekVersion });

  useEffect(() => {
    const p = prev.current;
    const jumped = seekVersion !== p.seekVersion;
    if (active && !jumped) {
      frame.earned.slice(p.earned).forEach((id, k) => {
        // Land the chime with the feather's colour sweep.
        playChime(ideas.findIndex((i) => i.id === id), 0.45 + k * 0.3);
      });
      if (frame.turn.id !== p.turnId && frame.turn.effect === "mimic" && frame.speaking) playSquawk();
      if (ended && !p.ended && !hungUp) playHangUp();
    }
    prev.current = { earned: frame.earned.length, turnId: frame.turn.id, ended, seekVersion };
  });

  const noisy = active && playing && frame.speaking && frame.turn.effect === "noisy";
  useEffect(() => {
    if (noisy) startStatic();
    else stopStatic();
  }, [noisy]);
  useEffect(() => stopStatic, []);
}
