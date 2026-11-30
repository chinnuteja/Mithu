"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "framer-motion";
import { chapter, demoCall } from "@/lib/content";
import { playConnect, playHangUp, startRingtone, stopRingtone, unlockAudio } from "@/lib/sounds";
import { summarize } from "@/lib/timeline";
import { useCallSounds } from "@/lib/useCallSounds";
import { useCallTimeline } from "@/lib/useCallTimeline";
import { CallEndedCard, Captions } from "./Captions";
import { CallScreen } from "./CallScreen";
import { Hero } from "./Hero";
import { JudgeNotes } from "./JudgeNotes";
import { PhoneFrame } from "./PhoneFrame";
import { PlaybackControls } from "./PlaybackControls";
import { PostCall } from "./PostCall";
import { RingingScreen } from "./RingingScreen";
import { Toast } from "./Toast";
import { TopBar } from "./TopBar";

type Phase = "ringing" | "declined" | "call";

const DECLINE_MS = 2000;

export function MithuDemo({ liveVoiceKeys }: { liveVoiceKeys: boolean }) {
  const [phase, setPhase] = useState<Phase>("ringing");
  const [captionsOn, setCaptionsOn] = useState(true);
  const [selfRating, setSelfRating] = useState<string | null>(null);
  const call = useCallTimeline(demoCall);
  const inCall = phase === "call";
  const { ended, toggle, restart, play, seekToTurn } = call;
  const callHangUp = call.hangUp;

  // A fresh call (restart / seek back) forgets the previous self-rating.
  if (!ended && selfRating) setSelfRating(null);

  useCallSounds(call, chapter.ideas, inCall);

  // Browsers only allow audio after a user gesture: unlock on the first one.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // Ringtone while ringing (it waits silently for the first gesture).
  useEffect(() => {
    if (phase !== "ringing") return;
    startRingtone();
    return stopRingtone;
  }, [phase]);

  // Declining is never a dead end: Mithu calls back after 2 seconds.
  useEffect(() => {
    if (phase !== "declined") return;
    const t = setTimeout(() => setPhase("ringing"), DECLINE_MS);
    return () => clearTimeout(t);
  }, [phase]);

  // Space toggles play / pause during the call.
  useEffect(() => {
    if (!inCall || ended) return;
    const isSpace = (e: KeyboardEvent) => e.code === "Space" && !(e.target instanceof HTMLInputElement);
    const down = (e: KeyboardEvent) => {
      if (!isSpace(e)) return;
      e.preventDefault();
      if (!e.repeat) toggle();
    };
    // Stop a focused button from also "clicking" on Space.
    const up = (e: KeyboardEvent) => isSpace(e) && e.preventDefault();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [inCall, ended, toggle]);

  const answer = useCallback(() => {
    unlockAudio();
    playConnect();
    setPhase("call");
    restart();
  }, [restart]);

  const decline = useCallback(() => {
    unlockAudio();
    playHangUp();
    setPhase("declined");
  }, []);

  const hangUp = useCallback(() => {
    playHangUp();
    callHangUp();
  }, [callHangUp]);

  const skipToCleverBit = useCallback(() => {
    seekToTurn(demoCall.skipToTurnId);
    play();
  }, [seekToTurn, play]);

  const screen = phase !== "call" ? "ringing" : ended ? "post" : "call";
  const summary = ended ? summarize(call.timeline, call.frame, chapter.ideas.length) : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-svh flex-col">
        <TopBar liveVoiceKeys={liveVoiceKeys} />

        <LayoutGroup>
          <main
            style={{ ["--phone-reserve" as string]: inCall ? "76px" : "228px" }}
            className={`demo-main ${inCall ? "demo-main--call" : "demo-main--ringing"}`}
          >
            {!inCall && (
              <div className="[grid-area:hero]">
                <Hero />
              </div>
            )}

            {inCall && (
              <div className="flex min-h-0 flex-col [grid-area:notes] lg:max-h-[calc(100svh-6rem)]">
                <p className="eyebrow mb-3 text-coral-deep">
                  {chapter.grade} · {chapter.title.en}
                </p>
                <JudgeNotes notes={call.frame.notes} summary={summary} now={call.frame.time} selfRating={selfRating} />
              </div>
            )}

            <motion.div layout="position" className="demo-phone-stage" transition={{ type: "spring", stiffness: 142, damping: 22 }}>
              {!inCall && <PhoneDecoration />}
              <PhoneFrame>
                <AnimatePresence initial={false}>
                  <motion.div
                    key={screen}
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                  >
                    {screen === "ringing" && <RingingScreen declined={phase === "declined"} onAnswer={answer} onDecline={decline} />}
                    {screen === "call" && <CallScreen frame={call.frame} ideas={chapter.ideas} onHangUp={hangUp} />}
                    {screen === "post" && <PostCall ideas={chapter.ideas} earned={call.frame.earned} onRated={setSelfRating} />}
                  </motion.div>
                </AnimatePresence>
              </PhoneFrame>
            </motion.div>

            {inCall && (
              <motion.div
                className="flex flex-col gap-3.5 [grid-area:side]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
              >
                {ended ? (
                  <CallEndedCard time={call.frame.time} hungUp={call.hungUp} selfRating={selfRating} onReplay={restart} />
                ) : (
                  <Captions timeline={call.timeline} frame={call.frame} enabled={captionsOn} onToggle={() => setCaptionsOn((v) => !v)} />
                )}
                <PlaybackControls
                  timeline={call.timeline}
                  elapsed={call.elapsed}
                  playing={call.playing}
                  ended={ended}
                  speed={call.speed}
                  onToggle={toggle}
                  onSpeed={call.setSpeed}
                  onRestart={restart}
                  onSkip={skipToCleverBit}
                  onSeek={call.seek}
                />
              </motion.div>
            )}
          </main>
        </LayoutGroup>

        <Toast message={phase === "declined" ? "Mithu will call back later!" : null} />
      </div>
    </MotionConfig>
  );
}

function PhoneDecoration() {
  return (
    <svg viewBox="0 0 560 640" className="phone-decoration" aria-hidden="true">
      <path d="M59 591V291C59 163 154 56 280 21c128 36 221 145 221 270v300Z" fill="#ECC894" fillOpacity=".35" stroke="#BF8168" strokeOpacity=".36" />
      <path d="M72 578V292C72 172 159 69 280 34c120 35 208 138 208 258v286Z" fill="none" stroke="#AA5D52" strokeOpacity=".55" strokeWidth="2" strokeDasharray=".1 5.8" strokeLinecap="round" />
      <path d="M43 606h474m-493 9h512" stroke="#B8735B" strokeOpacity=".35" />
      <g fill="#B56757">
        <path d="M42 276q10 16 0 24-10-8 0-24Zm-12 12q16-10 24 0-8 10-24 0ZM521 318q10 16 0 24-10-8 0-24Zm-12 12q16-10 24 0-8 10-24 0Z" opacity=".6" />
        <circle cx="42" cy="266" r="2.4" opacity=".6" /><circle cx="42" cy="310" r="2.4" opacity=".6" />
        <circle cx="521" cy="309" r="2.4" opacity=".6" /><circle cx="521" cy="351" r="2.4" opacity=".6" />
      </g>
      <g fill="none" stroke="#B67760" strokeWidth="1.4">
        <path d="M32 583q11-60 52-95m-43 67q-22-4-30-32 25 9 30 32Zm9-19q26-5 35-37-29 12-35 37Zm9-16q-10-24 1-37 11 22-1 37Z" />
        <path d="M525 584q-9-54-45-91m42 68q20-4 27-30-21 8-27 30Zm-11-20q-21-5-29-32 25 10 29 32Zm-9-16q8-20-1-32-10 20 1 32Z" />
      </g>
    </svg>
  );
}
