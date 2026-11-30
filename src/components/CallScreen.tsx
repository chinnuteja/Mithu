import { memo, type CSSProperties } from "react";
import { formatClock, type Frame } from "@/lib/timeline";
import type { Idea } from "@/lib/types";
import { IDEA_INK } from "./FolkArt";
import { Parrot } from "./Parrot";
import { Rangoli } from "./Rangoli";
import { Waveform, type WaveMode } from "./Waveform";
import { PhoneDownIcon } from "./icons";

const TailLabels = memo(function TailLabels({ ideas, earned }: { ideas: readonly Idea[]; earned: string }) {
  const filled = earned.split(",");
  return (
    <ul className="tail-labels" aria-label="Water cycle feathers">
      {ideas.map((idea) => (
        <li key={idea.id} data-earned={filled.includes(idea.id)} style={{ "--feather-ink": IDEA_INK[idea.id] } as CSSProperties}>
          <span>{idea.label.en}</span>
          <span className="sr-only">{filled.includes(idea.id) ? ", explained" : ", not yet explained"}</span>
        </li>
      ))}
    </ul>
  );
});

export function CallScreen({ frame, ideas, onHangUp }: {
  frame: Frame;
  ideas: readonly Idea[];
  onHangUp: () => void;
}) {
  const childSpeaking = frame.speaking && frame.turn.speaker === "child";
  const wave: WaveMode = !childSpeaking ? "off" : frame.turn.effect === "noisy" ? "noisy" : "voice";
  const earned = frame.earned.join(",");

  return (
    <div className="relative h-full">
      <div className="phone-caller">
        <p className="font-display text-[9cqw] leading-none">Mithu</p>
        <p className="mt-[.8cqh] flex items-center justify-center gap-2 text-[4.2cqw] font-bold tabular-nums text-[#FFE1A3]">
          <span className="size-1.5 rotate-45 bg-mango" aria-hidden="true" />
          {formatClock(frame.time)}
        </p>
      </div>

      <div className="puppet-stage">
        {frame.earned.length === ideas.length && <Rangoli className="call-rangoli rangoli-bloom" />}
        <Parrot mood={frame.mood} talking={frame.mithuTalking} earned={earned} className="relative size-full" />
      </div>
      <TailLabels ideas={ideas} earned={earned} />

      <div className="absolute inset-x-0 bottom-[12cqh] h-[6.2cqh]"><Waveform mode={wave} /></div>
      <button type="button" onClick={onHangUp} className="phone-action decline-action hangup-action" aria-label="Hang up">
        <PhoneDownIcon className="size-[7.6cqw]" />
      </button>
    </div>
  );
}
