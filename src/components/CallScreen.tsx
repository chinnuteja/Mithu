"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { formatClock, type Frame } from "@/lib/timeline";
import type { Idea, IdeaId } from "@/lib/types";
import { Feather } from "./Feather";
import { Parrot } from "./Parrot";
import { Waveform, type WaveMode } from "./Waveform";
import { PhoneDownIcon } from "./icons";

// Feathers sit around Mithu clockwise, like the water cycle itself.
const SLOTS: Record<IdeaId, { pos: string; tilt: number }> = {
  sun: { pos: "left-[1cqw] top-0", tilt: -14 },
  vapour: { pos: "right-[1cqw] top-0", tilt: 14 },
  clouds: { pos: "right-[1cqw] bottom-0", tilt: 20 },
  rain: { pos: "left-[1cqw] bottom-0", tilt: -20 },
};

interface CallScreenProps {
  frame: Frame;
  ideas: readonly Idea[];
  onHangUp: () => void;
}

export function CallScreen({ frame, ideas, onHangUp }: CallScreenProps) {
  const earnedKey = frame.earned.join(",");
  const tailColors = useMemo(
    () => ideas.map((i) => (earnedKey.split(",").includes(i.id) ? i.color : null)),
    [ideas, earnedKey],
  );

  const childSpeaking = frame.speaking && frame.turn.speaker === "child";
  const wave: WaveMode = !childSpeaking ? "off" : frame.turn.effect === "noisy" ? "noisy" : "voice";

  return (
    <div className="relative flex h-full flex-col bg-gradient-to-b from-[#E6F6EA] via-cream to-[#FFF3DA] pb-[4.5cqh] pt-[8cqh]">
      <div className="pointer-events-none absolute left-1/2 top-[30cqh] size-[90cqw] -translate-x-1/2 rounded-full bg-white/60 blur-2xl" aria-hidden />

      {/* Call header */}
      <div className="relative text-center">
        <p className="text-[5.6cqw] font-black leading-tight">Mithu 🦜</p>
        <p className="mt-[0.4cqh] flex items-center justify-center gap-[1.5cqw] text-[3.8cqw] font-bold tabular-nums text-ink-soft">
          <span className="size-[1.8cqw] animate-pulse rounded-full bg-leaf" aria-hidden />
          {formatClock(frame.time)}
        </p>
      </div>

      {/* Stage: Mithu + four feathers */}
      <div className="relative mx-[3cqw] mt-[2cqh] flex-1">
        <svg className="pointer-events-none absolute inset-[12%] h-[76%] w-[76%]" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <ellipse cx="50" cy="50" rx="46" ry="46" fill="none" stroke="#2E9E5B" strokeOpacity="0.18" strokeWidth="0.8" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        </svg>

        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            className="w-[74cqw]"
            animate={frame.mood === "happy" ? { scale: 1.06 } : { scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
          >
            <Parrot mood={frame.mood} talking={frame.mithuTalking} tailColors={tailColors} className="w-full" />
          </motion.div>
        </div>

        {ideas.map((idea) => (
          <div key={idea.id} className={`absolute w-[27cqw] ${SLOTS[idea.id].pos}`}>
            <Feather idea={idea} filled={frame.earned.includes(idea.id)} tilt={SLOTS[idea.id].tilt} vaneClassName="w-[14cqw]" />
          </div>
        ))}
      </div>

      {/* Child's voice */}
      <div className="h-[8cqh]">
        <Waveform mode={wave} />
      </div>

      <div className="flex justify-center">
        <motion.button
          type="button"
          onClick={onHangUp}
          whileTap={{ scale: 0.9 }}
          className="flex size-[16cqw] min-h-12 min-w-12 items-center justify-center rounded-full bg-berry text-white shadow-lg shadow-berry/30"
          aria-label="Hang up"
        >
          <PhoneDownIcon className="size-[7.5cqw]" />
        </motion.button>
      </div>
    </div>
  );
}
