"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { playChirp, unlockAudio } from "@/lib/sounds";
import { Parrot } from "./Parrot";
import { PhoneDownIcon, PhoneIcon } from "./icons";

export function RingingScreen({ declined, onAnswer, onDecline }: {
  declined: boolean;
  onAnswer: () => void;
  onDecline: () => void;
}) {
  const [flap, setFlap] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (declined) return;
    const chirp = window.setInterval(() => {
      if (!document.hidden) playChirp();
    }, 5100);
    return () => window.clearInterval(chirp);
  }, [declined]);

  function follow(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 6;
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 5;
    event.currentTarget.style.setProperty("--gaze-x", `${x}px`);
    event.currentTarget.style.setProperty("--gaze-y", `${y}px`);
  }

  function chirp() {
    unlockAudio();
    playChirp();
    if (timer.current) clearTimeout(timer.current);
    setFlap(true);
    timer.current = setTimeout(() => setFlap(false), 700);
  }

  return (
    <div className="relative h-full">
      <div className="phone-caller">
        <p className="font-display text-[12cqw] leading-none">Mithu</p>
        <p className="mt-[1.3cqh] flex items-center justify-center gap-2 text-[4.7cqw] font-semibold text-[#FFE1A3]">
          <span className="size-1 rotate-45 bg-mango" aria-hidden="true" />
          Homework call
          <span className="size-1 rotate-45 bg-mango" aria-hidden="true" />
        </p>
      </div>

      <button
        type="button"
        className="puppet-stage group cursor-pointer border-0 bg-transparent"
        onClick={chirp}
        onPointerMove={follow}
        onPointerLeave={(event) => {
          event.currentTarget.style.removeProperty("--gaze-x");
          event.currentTarget.style.removeProperty("--gaze-y");
        }}
        aria-label="Make Mithu chirp"
      >
        <Parrot mood={declined ? "confused" : "ringing"} flap={flap} className="size-full" />
      </button>

      <div className="absolute inset-x-[13cqw] bottom-[7.5cqh] flex justify-between text-[#FFF0D0]">
        <div className="flex flex-col items-center gap-[.8cqh]">
          <button type="button" onClick={onDecline} disabled={declined} aria-label="Decline call" className="phone-action decline-action">
            <PhoneDownIcon className="size-[7.6cqw]" />
          </button>
          <span className="text-[4.6cqw] font-bold">Decline</span>
        </div>
        <div className="flex flex-col items-center gap-[.8cqh]">
          <button type="button" onClick={onAnswer} disabled={declined} aria-label="Answer call" className="phone-action answer-action">
            {!declined && <span className="ring-pulse absolute inset-0 rounded-[inherit] border-2 border-[#B6E38F]" aria-hidden="true" />}
            <PhoneIcon className="relative size-[7.6cqw]" />
          </button>
          <span className="text-[4.6cqw] font-bold">Answer</span>
        </div>
      </div>
    </div>
  );
}
