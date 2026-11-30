"use client";

import type { ReactNode } from "react";
import { formatClock } from "@/lib/timeline";
import { HandsetIcon } from "./Doodles";
import { MithuFace } from "./MithuDoodle";

function Bezel({ children, radius, pad, className }: { children: ReactNode; radius: number; pad: number; className?: string }) {
  return (
    <div
      className={className}
      style={{
        borderRadius: radius,
        padding: pad,
        background: "linear-gradient(150deg, #3b3f46, #15171b 40%, #2a2d33)",
        boxShadow: "0 2px 0 #50555d inset, 0 26px 34px -12px rgb(40 20 5 / .6), 0 6px 10px rgb(40 20 5 / .35)",
      }}
    >
      <div
        className="relative h-full w-full overflow-hidden text-white"
        style={{ borderRadius: radius - pad, background: "radial-gradient(120% 70% at 50% 20%, #2c3b6e, #141b36 70%)" }}
      >
        {children}
      </div>
    </div>
  );
}

/** A paper-disc avatar with the doodle Mithu face. */
function Avatar({ size }: { size: number }) {
  return (
    <div className="paper flex items-center justify-center rounded-full" style={{ width: size, height: size, boxShadow: "0 0 0 3px #ffffff22" }}>
      <MithuFace className="w-[78%]" />
    </div>
  );
}

interface RingingProps {
  declined: boolean;
  onAnswer: () => void;
  onDecline: () => void;
}

/** The phone lying on the desk, buzzing in bursts: 330 × 660 design px. */
export function RingingPhone({ declined, onAnswer, onDecline }: RingingProps) {
  return (
    <div className={`h-[660px] w-[330px] ${declined ? "" : "buzz"}`}>
      <Bezel radius={48} pad={11} className="h-full w-full">
        <div className="ui flex items-center justify-between px-7 pt-3 text-[13px] font-semibold text-white/85" aria-hidden>
          <span>9:41</span>
          <span className="h-[22px] w-[90px] rounded-full bg-black" />
          <span>4G ▮▮▮</span>
        </div>
        <div className="mt-12 flex flex-col items-center text-center">
          <p className="ui text-[15px] font-semibold uppercase tracking-[0.2em] text-white/60">{declined ? "Call declined" : "Homework call"}</p>
          <p className="hand mt-1 text-[46px] font-bold leading-none">Mithu</p>
          <p className="ui mt-2 text-[17px] text-white/75">{declined ? "He'll call back in a moment" : "calling…"}</p>
        </div>
        <div className="mt-10 flex justify-center">
          <div className="relative">
            {!declined && <span className="absolute inset-[-14px] animate-ping rounded-full border-2 border-white/25" aria-hidden />}
            <Avatar size={190} />
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-12 flex justify-around px-6">
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onDecline}
              disabled={declined}
              aria-label="Decline call"
              className="flex h-[78px] w-[78px] items-center justify-center rounded-full bg-[#e5383b] text-white shadow-[0_6px_0_#a51f22] transition active:translate-y-1 active:shadow-[0_2px_0_#a51f22] disabled:opacity-40"
            >
              <HandsetIcon down className="h-9 w-9" />
            </button>
            <span className="ui text-[15px] text-white/80">Decline</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onAnswer}
              disabled={declined}
              aria-label="Answer call"
              className="relative flex h-[78px] w-[78px] items-center justify-center rounded-full bg-[#2fbf5b] text-white shadow-[0_6px_0_#1d8a3e] transition hover:brightness-110 active:translate-y-1 active:shadow-[0_2px_0_#1d8a3e] disabled:opacity-40"
            >
              {!declined && <span className="absolute inset-0 animate-ping rounded-full bg-[#2fbf5b]/50" aria-hidden />}
              <HandsetIcon className="relative h-9 w-9" />
            </button>
            <span className="ui text-[15px] text-white/80">Answer</span>
          </div>
        </div>
      </Bezel>
    </div>
  );
}

interface WidgetProps {
  time: number;
  ended: boolean;
  onHangUp: () => void;
  /** Slim horizontal bar for the single-page (mobile) layout. */
  slim?: boolean;
}

/** The phone after answering: a small in-call widget lying in the desk's corner. */
export function PhoneWidget({ time, ended, onHangUp, slim = false }: WidgetProps) {
  const hangUp = (
    <button
      type="button"
      onClick={onHangUp}
      disabled={ended}
      aria-label="Hang up"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e5383b] text-white shadow-[0_4px_0_#a51f22] active:translate-y-0.5 disabled:opacity-35"
    >
      <HandsetIcon down className="h-6 w-6" />
    </button>
  );
  const status = (
    <p className="ui text-[15px] font-semibold tabular-nums text-white/80">
      {ended ? "Call ended" : <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#2fbf5b] align-middle" aria-hidden />}
      {ended ? ` · ${formatClock(time)}` : formatClock(time)}
    </p>
  );
  if (slim) {
    return (
      <Bezel radius={22} pad={5} className="h-[64px] w-full">
        <div className="flex h-full items-center gap-3 px-3">
          <Avatar size={42} />
          <div className="flex-1 leading-tight">
            <p className="hand text-[20px] font-bold">Mithu</p>
            {status}
          </div>
          {hangUp}
        </div>
      </Bezel>
    );
  }
  return (
    <Bezel radius={30} pad={7} className="h-[250px] w-[150px]">
      <div className="flex h-full flex-col items-center pt-6 text-center">
        <Avatar size={68} />
        <p className="hand mt-2 text-[24px] font-bold leading-none">Mithu</p>
        <div className="mt-1">{status}</div>
        <div className="mt-auto mb-5">{hangUp}</div>
      </div>
    </Bezel>
  );
}
