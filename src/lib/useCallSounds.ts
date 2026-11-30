"use client";

import { useEffect, useRef } from "react";
import type { CallController } from "./useCallTimeline";
import type { Idea, SceneEffectType } from "./types";
import type { SceneState } from "./scene";
import {
  playChime,
  playCrayon,
  playEraser,
  playHangUp,
  playPencilScratch,
  playRip,
  playSquawk,
  playStamp,
  playSticker,
  startStatic,
  stopStatic,
} from "./sounds";

const EFFECT_SOUNDS: Partial<Record<SceneEffectType, () => void>> = {
  roteStamp: playStamp,
  roteRip: playRip,
  sunScribble: () => playPencilScratch(),
  sunErase: playEraser,
  goldStarSun: () => playSticker(),
  chaiGlass: () => playPencilScratch(),
  chaiSteam: () => playPencilScratch(),
  shabash: () => {
    playStamp();
    playSticker(0.35);
  },
};

/**
 * Turns timeline and notebook-scene changes into sound effects. Jumps
 * (seek / restart / skip) are silent, so scrubbing never fires a burst of sounds.
 */
export function useCallSounds(call: CallController, scene: SceneState, ideas: readonly Idea[], active: boolean) {
  const { frame, playing, ended, hungUp, seekVersion } = call;
  const prev = useRef({ earned: 0, turnId: "", ended: false, seekVersion, fired: new Set<SceneEffectType>() });

  useEffect(() => {
    const p = prev.current;
    const jumped = seekVersion !== p.seekVersion;
    const firedNow = new Set(
      (Object.keys(scene.since) as SceneEffectType[]).filter((k) => scene.since[k] !== null),
    );
    if (active && !jumped) {
      const newIdeas = frame.earned.slice(p.earned);
      if (newIdeas.length > 0) {
        // Ballpoint trace, crayon fill, then a soft chime per idea as its label is written.
        playPencilScratch();
        playCrayon(0.8);
        newIdeas.forEach((id, k) => playChime(ideas.findIndex((i) => i.id === id), 1.5 + k * 0.3));
      }
      for (const fx of firedNow) if (!p.fired.has(fx)) EFFECT_SOUNDS[fx]?.();
      if (frame.turn.id !== p.turnId && frame.turn.effect === "mimic" && frame.speaking && !frame.turn.audioSrc) playSquawk();
      if (ended && !p.ended && !hungUp) playHangUp();
    }
    prev.current = { earned: frame.earned.length, turnId: frame.turn.id, ended, seekVersion, fired: firedNow };
  });

  const noisy = active && playing && frame.speaking && frame.turn.effect === "noisy" && !frame.turn.audioSrc;
  useEffect(() => {
    if (noisy) startStatic();
    else stopStatic();
  }, [noisy]);
  useEffect(() => stopStatic, []);
}
