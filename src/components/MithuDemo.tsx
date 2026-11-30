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
            style={{ ["--phone-reserve" as string]: inCall ? "80px" : "250px" }}
            className={`mx-auto grid w-full max-w-[1320px] flex-1 items-center gap-x-10 gap-y-5 px-4 pb-6 md:px-8 md:pb-4 ${
              inCall
                ? "grid-cols-1 [grid-template-areas:'phone'_'side'_'notes'] md:grid-cols-[auto_minmax(0,1fr)] md:[grid-template-areas:'phone_side'_'phone_notes'] lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.1fr)] lg:[grid-template-areas:'notes_phone_side'] xl:gap-x-14"
                : "grid-cols-1 [grid-template-areas:'hero'_'phone'] md:grid-cols-[minmax(0,1fr)_auto] md:[grid-template-areas:'hero_phone'] md:gap-x-12 xl:gap-x-24"
            }`}
          >
            {!inCall && (
              <div className="[grid-area:hero] md:py-6">
                <Hero />
              </div>
            )}

            {inCall && (
              <motion.div
                className="flex min-h-0 flex-col self-center [grid-area:notes] lg:max-h-[calc(100svh-6rem)]"
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, delay: 0.15 }}
              >
                <p className="mb-4 hidden text-xs font-extrabold uppercase tracking-wider text-leaf-deep lg:block">
                  Live demo · {chapter.grade} {chapter.subject} · {chapter.title.en}
                </p>
                <JudgeNotes notes={call.frame.notes} summary={summary} now={call.frame.time} selfRating={selfRating} />
              </motion.div>
            )}

            <motion.div layout="position" className="flex justify-center [grid-area:phone]" transition={{ type: "spring", stiffness: 120, damping: 20 }}>
              <PhoneFrame tone={screen === "ringing" ? "light" : "dark"}>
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
                className="flex flex-col gap-4 self-center [grid-area:side]"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, delay: 0.25 }}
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
