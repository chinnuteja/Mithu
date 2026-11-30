"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { chapter, demoCall } from "@/lib/content";
import { resultFromCall } from "@/lib/journey";
import { markJourneySeen, saveCallResult } from "@/lib/journeyStore";
import { focusPage, sceneAt, type SceneState } from "@/lib/scene";
import { playConnect, playHangUp, playPageFlip, playPencilScratch, startRingtone, stopRingtone, unlockAudio } from "@/lib/sounds";
import { summarize, type CallSummary } from "@/lib/timeline";
import type { IdeaId } from "@/lib/types";
import { useCallSounds } from "@/lib/useCallSounds";
import { useCallTimeline, type CallController } from "@/lib/useCallTimeline";
import { ChitToast, ResultChits, ScaleBox, StarRain } from "./Bits";
import { CaptionChit } from "./CaptionChit";
import { PhoneWidget, RingingPhone } from "./DeskPhone";
import { CompassBox, Eraser, PencilShavings, Tiffin } from "./DeskObjects";
import { DiagramPage } from "./DiagramPage";
import { DoodleDefs, Tape, type FaceKind } from "./Doodles";
import { FACES, MithuPage } from "./MithuPage";
import { Notebook, type BookState } from "./Notebook";
import { JourneyChits, PickUpArrow, PitchNote } from "./Pitch";
import { RulerControls } from "./RulerControls";
import { LiveVoiceSticker, LogoSticker, SoundSticker } from "./Stickers";

type Phase = "ringing" | "declined" | "opening" | "call";

const DECLINE_MS = 2000;
/** The opening: phone slides away, cover flips (lands at ~1.15 s), Mithu draws himself, then the call starts (times from Answer). */
const COVER_LANDS_MS = 1150;
const CALL_STARTS_MS = 1700;
const MITHU_DRAWN_MS = 2700;
const RESULTS_DELAY_MS = 750;

// ---------- layout switch (decided before first paint by the script in layout.tsx) ----------
type LayoutKind = "desk" | "mobile" | "both";
function subscribeLayout(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}
const getLayout = (): LayoutKind => (document.documentElement.dataset.layout === "mobile" ? "mobile" : "desk");

// ---------- shared state for both layouts ----------
export interface DeskContext {
  phase: Phase;
  call?: CallController;
  ended: boolean;
  summary: CallSummary | null;
  hungUp: boolean;
  earned: readonly IdeaId[];
  scene: SceneState;
  book: BookState;
  drawing: boolean;
  captionsOn: boolean;
  setCaptionsOn: (fn: (v: boolean) => boolean) => void;
  rating: FaceKind | null;
  rate: (f: FaceKind) => void;
  showResults: boolean;
  allEarned: boolean;
  answer: () => void;
  decline: () => void;
  hangUp: () => void;
  skip: () => void;
  liveVoiceKeys: boolean;
  durationLabel: string;
  liveControls?: ReactNode;
  overlay?: ReactNode;
  onReplay: () => void;
}
type Ctx = DeskContext;

export function MithuDemo({ liveVoiceKeys, audioTurnIds }: { liveVoiceKeys: boolean; audioTurnIds: string[] }) {
  const [phase, setPhase] = useState<Phase>("ringing");
  const [coverLanded, setCoverLanded] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [rating, setRating] = useState<FaceKind | null>(null);
  const [showResults, setShowResults] = useState(false);
  const playableCall = useMemo(() => ({
    ...demoCall,
    turns: demoCall.turns.map((turn) => audioTurnIds.includes(turn.id) ? turn : { ...turn, audioSrc: undefined }),
  }), [audioTurnIds]);
  const call = useCallTimeline(playableCall);
  const { ended, toggle, restart, play, seekToTurn } = call;
  const callHangUp = call.hangUp;
  const scene = useMemo(() => sceneAt(call.timeline, call.elapsed, call.frame), [call.timeline, call.elapsed, call.frame]);
  const inCall = phase === "call";

  // A fresh call (restart / seek back) forgets the previous self-rating.
  if (!ended && (rating || showResults)) {
    setRating(null);
    setShowResults(false);
  }

  useCallSounds(call, scene, chapter.ideas, inCall);

  const { frame, timeline } = call;
  useEffect(() => {
    if (inCall && ended) saveCallResult(resultFromCall(timeline, frame));
  }, [inCall, ended, timeline, frame]);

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

  // The opening sequence after Answer.
  useEffect(() => {
    if (phase !== "opening") return;
    const timers = [
      setTimeout(playPageFlip, 450),
      setTimeout(() => {
        setCoverLanded(true);
        playPencilScratch();
      }, COVER_LANDS_MS),
      setTimeout(() => {
        setPhase("call");
        restart();
      }, CALL_STARTS_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [phase, restart]);

  useEffect(() => {
    if (!drawing) return;
    const t = setTimeout(() => setDrawing(false), MITHU_DRAWN_MS);
    return () => clearTimeout(t);
  }, [drawing]);

  // After the self-rating, the results appear on the diagram.
  useEffect(() => {
    if (!rating) return;
    const t = setTimeout(() => setShowResults(true), RESULTS_DELAY_MS);
    return () => clearTimeout(t);
  }, [rating]);

  // Space toggles play / pause during the call.
  useEffect(() => {
    if (!inCall || ended) return;
    const isSpace = (e: KeyboardEvent) => e.code === "Space" && !(e.target instanceof HTMLInputElement);
    const down = (e: KeyboardEvent) => {
      if (!isSpace(e)) return;
      e.preventDefault();
      if (!e.repeat) toggle();
    };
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
    markJourneySeen(2);
    playConnect();
    // Mithu draws himself as soon as his page appears (after the cover flip on the desk, at once on mobile).
    setDrawing(true);
    setPhase("opening");
  }, []);
  const decline = useCallback(() => {
    unlockAudio();
    playHangUp();
    setPhase("declined");
  }, []);
  const hangUp = useCallback(() => {
    playHangUp();
    callHangUp();
  }, [callHangUp]);
  const skip = useCallback(() => {
    seekToTurn(demoCall.skipToTurnId);
    play();
  }, [seekToTurn, play]);

  const book: BookState = phase === "ringing" || phase === "declined" ? "closed" : coverLanded ? "open" : "opening";
  const ctx: Ctx = {
    phase,
    call,
    scene: { ...scene, phase: call.ended ? "ended" : phase },
    ended: inCall && call.ended,
    summary: inCall && call.ended ? summarize(call.timeline, call.frame, chapter.ideas.length) : null,
    hungUp: call.hungUp,
    earned: call.frame.earned,
    book,
    drawing,
    captionsOn,
    setCaptionsOn,
    rating,
    rate: setRating,
    showResults,
    allEarned: chapter.ideas.every((i) => call.frame.earned.includes(i.id)),
    answer,
    decline,
    hangUp,
    skip,
    liveVoiceKeys,
    durationLabel: `${Math.round(call.timeline.total / 10000) * 10} sec`,
    onReplay: restart,
  };

  return <SharedDesk ctx={ctx} />;
}

export function SharedDesk({ ctx }: { ctx: DeskContext }) {
  const layout = useSyncExternalStore(subscribeLayout, getLayout, () => "both" as LayoutKind);
  return (
    <MotionConfig reducedMotion="user">
      <DoodleDefs />
      <div inert={ctx.overlay ? true : undefined}>
        {layout !== "mobile" && <DeskLayout ctx={ctx} />}
        {layout !== "desk" && <MobileLayout ctx={ctx} />}
      </div>
      <ChitToast message={ctx.phase === "declined" ? "Mithu will call back!" : null} />
      {ctx.overlay}
    </MotionConfig>
  );
}

// ---------- pieces shared by both layouts ----------
function Pages({ ctx, only }: { ctx: Ctx; only: "left" | "right" }) {
  const { ended, scene } = ctx;
  const shake = scene.since.roteStamp !== null && scene.since.roteStamp < 320;
  if (only === "left") {
    return (
    <MithuPage
      scene={scene}
      drawing={ctx.drawing}
      shake={shake}
      rating={ended ? { chosen: ctx.rating, onRate: ctx.rate, allEarned: ctx.allEarned } : null}
    />
    );
  }
  return <DiagramPage scene={scene} labels={scene.labels} results={ctx.showResults ? ctx.earned : null} notes={scene.notes} now={scene.time} />;
}

function controls(ctx: Ctx, compact = false) {
  const { call } = ctx;
  if (!call) return ctx.liveControls;
  return (
    <RulerControls
      timeline={call.timeline}
      elapsed={call.elapsed}
      playing={call.playing}
      ended={call.ended}
      speed={call.speed}
      onToggle={call.toggle}
      onSpeed={call.setSpeed}
      onRestart={call.restart}
      onSkip={ctx.skip}
      onSeek={call.seek}
      compact={compact}
    />
  );
}

function captions(ctx: Ctx, compact = false) {
  const ratingLabel = ctx.rating ? (FACES.find((f) => f.kind === ctx.rating)?.label ?? null) : null;
  return (
    <CaptionChit
      live={!ctx.call}
      scene={ctx.scene}
      enabled={ctx.captionsOn}
      onToggle={() => ctx.setCaptionsOn((v) => !v)}
      ended={ctx.summary ? { summary: ctx.summary, hungUp: ctx.hungUp, rating: ratingLabel, onReplay: ctx.onReplay } : null}
      compact={compact}
    />
  );
}

function VoiceDisclosure() {
  return (
    <div className="drop relative w-fit">
      <p className="chit hand px-3 pb-1 pt-2 text-[15px] font-bold leading-tight text-[#574827]">Demo voices are AI-generated</p>
      <Tape style={{ left: "36%", top: -7, width: 45, height: 12, transform: "rotate(-7deg)" }} />
    </div>
  );
}

function LiveEntry() {
  return (
    <Link href="/?mode=live" className="hand sticky-note drop relative inline-flex items-center gap-2 px-3 py-2 text-ink hover:text-redpen">
      <svg width="20" height="24" viewBox="0 0 20 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="7" y="2" width="6" height="12" rx="3" /><path d="M4 10v2a6 6 0 0 0 12 0v-2m-6 8v4m-3 0h6" /></svg>
      Try it yourself: teach Mithu live
      <Tape style={{ left: "34%", top: -6, width: 45, height: 12, transform: "rotate(-6deg)" }} />
    </Link>
  );
}

// ---------- Desk layout (≥ 768 px): a 1440×800 stage scaled to the window ----------
/** Desk objects move out of the way when homework starts. */
const OBJECTS = {
  compass: { ringing: { x: 610, y: -64, rotate: 6 }, call: { x: 20, y: 96, rotate: -10 } },
  pencil: { ringing: { x: 150, y: 640, rotate: -4 }, call: { x: 18, y: 290, rotate: 8 } },
  eraser: { ringing: { x: 440, y: 716, rotate: 14 }, call: { x: 150, y: 470, rotate: -12 } },
  tiffin: { ringing: { x: -70, y: 640, rotate: 0 }, call: { x: 1296, y: 600, rotate: 20 } },
};

function DeskLayout({ ctx }: { ctx: Ctx }) {
  const { phase, ended, scene } = ctx;
  const ringing = phase === "ringing" || phase === "declined";
  const key = ringing ? "ringing" : "call";
  const objectTransition = { duration: 0.7, ease: [0.3, 0.7, 0.3, 1] as const };

  return (
    <div className="only-desk fixed inset-0 overflow-hidden">
      <div className="stage">
        {/* Desk objects */}
        {(
          [
            ["compass", <CompassBox key="c" />],
            ["pencil", <PencilShavings key="p" />],
            ["eraser", <Eraser key="e" />],
            ["tiffin", <Tiffin key="t" />],
          ] as const
        ).map(([name, el]) => (
          <motion.div key={name} className="absolute left-0 top-0" initial={false} animate={OBJECTS[name][key]} transition={objectTransition}>
            {el}
          </motion.div>
        ))}

        {/* Stickers */}
        <div className="absolute left-[26px] top-[16px] z-30">
          <LogoSticker />
        </div>
        <div className="absolute left-[640px] top-[16px] z-30">
          {ctx.call && (ctx.liveVoiceKeys ? ringing && <LiveEntry /> : <LiveVoiceSticker />)}
        </div>
        <div className="absolute left-[1040px] top-[14px] z-30">
          <SoundSticker />
        </div>
        {!ringing && ctx.call && <div className="absolute left-[340px] top-[20px] z-30 -rotate-2"><VoiceDisclosure /></div>}

        {/* The pitch, only while ringing */}
        <AnimatePresence>
          {ringing && (
            <motion.div key="pitch" className="absolute left-0 top-0" exit={{ opacity: 0, x: -80 }} transition={{ duration: 0.45 }}>
              <div className="absolute left-[44px] top-[90px] z-10">
                <PitchNote />
              </div>
              <div className="absolute left-[58px] top-[506px] z-10">
                <JourneyChits />
              </div>
              <div className="absolute left-[566px] top-[592px] z-20">
                <PickUpArrow durationLabel={ctx.durationLabel} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The notebook */}
        <Notebook state={ctx.book} left={<Pages ctx={ctx} only="left" />} right={<Pages ctx={ctx} only="right" />} className="z-10" />

        {/* Captions chit and stationery controls */}
        <AnimatePresence>
          {!ringing && (
            <motion.div key="chit" className="absolute left-[28px] top-[566px] z-20" initial={{ opacity: 0, y: 60, rotate: -6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.6, duration: 0.5 }}>
              {captions(ctx)}
            </motion.div>
          )}
          {!ringing && (
            <motion.div key="ruler" className="absolute left-[548px] top-[612px] z-20" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 0.5 }}>
              {controls(ctx)}
            </motion.div>
          )}
        </AnimatePresence>

        {/* The phone: ringing on the desk, then a small in-call widget in the corner */}
        <AnimatePresence>
          {ringing ? (
            <motion.div
              key="ringing-phone"
              id="answer"
              className="absolute left-[1070px] top-[70px] z-30"
              initial={{ opacity: 0, rotate: 3 }}
              animate={{ opacity: 1, rotate: 3 }}
              exit={{ opacity: 0, x: 200, y: -40, scale: 0.45, rotate: 6, transition: { duration: 0.55, ease: [0.4, 0.1, 0.3, 1] } }}
              style={{ transformOrigin: "top right" }}
            >
              <RingingPhone declined={phase === "declined"} onAnswer={ctx.answer} onDecline={ctx.decline} />
            </motion.div>
          ) : (
            <motion.div
              key="widget"
              className="absolute left-[1266px] top-[64px] z-30"
              initial={{ opacity: 0, scale: 1.3 }}
              animate={{ opacity: 1, scale: 1, rotate: 4 }}
              transition={{ delay: 0.35, duration: 0.4 }}
            >
              <PhoneWidget time={scene.time} ended={ended} onHangUp={ctx.hangUp} />
            </motion.div>
          )}
        </AnimatePresence>

        {ended && ctx.showResults && (
          <div className="absolute left-[1248px] top-[350px] z-30 w-[184px]">
            <ResultChits />
          </div>
        )}
        {ended && ctx.showResults && ctx.allEarned && <StarRain />}
      </div>
    </div>
  );
}

// ---------- Single-page layout (< 768 px): the notebook page flips between Mithu and the diagram ----------
function MobileLayout({ ctx }: { ctx: Ctx }) {
  const { phase, ended, scene } = ctx;
  const ringing = phase === "ringing" || phase === "declined";
  const page: "mithu" | "diagram" = ended ? (ctx.showResults ? "diagram" : "mithu") : phase === "call" ? focusPage(scene) : "mithu";

  if (ringing) {
    return (
      <div className="only-mobile flex min-h-svh flex-col gap-4 px-4 pb-8 pt-3">
        <div className="flex items-center justify-between">
          <LogoSticker />
          <SoundSticker />
        </div>
        <PitchNote compact />
        <div id="answer" className="relative mx-auto w-[min(62%,250px)]">
          <p className="hand absolute -top-7 left-1/2 z-10 -translate-x-1/2 -rotate-3 whitespace-nowrap text-[22px] font-bold text-redpen">Pick up! ({ctx.durationLabel}) ↓</p>
          <ScaleBox w={330} h={660}>
            <RingingPhone declined={phase === "declined"} onAnswer={ctx.answer} onDecline={ctx.decline} />
          </ScaleBox>
        </div>
        <JourneyChits compact />
        {ctx.liveVoiceKeys && <div className="mx-auto mt-2"><LiveEntry /></div>}
      </div>
    );
  }

  return (
    <div className="only-mobile min-h-svh px-3 pb-[290px] pt-3">
      <div className="sticky top-2 z-30">
        <PhoneWidget slim time={scene.time} ended={ended} onHangUp={ctx.hangUp} />
      </div>
      {ctx.call && <div className="mx-auto mt-3 w-fit -rotate-2"><VoiceDisclosure /></div>}
      <div className="relative mt-4" style={{ perspective: 1600 }}>
        <ScaleBox w={470} h={520} className="drop">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={page}
              className="absolute inset-0"
              initial={{ rotateY: page === "diagram" ? 70 : -70, opacity: 0.4 }}
              animate={{ rotateY: 0, opacity: 1 }}
              exit={{ rotateY: page === "diagram" ? -70 : 70, opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.4, 0.1, 0.3, 1] }}
              style={{ transformOrigin: "left center" }}
            >
              <Pages ctx={ctx} only={page === "mithu" ? "left" : "right"} />
            </motion.div>
          </AnimatePresence>
        </ScaleBox>
      </div>
      {ended && ctx.showResults && (
        <div className="mt-6 px-4">
          <ResultChits vertical={false} />
        </div>
      )}
      {ended && ctx.showResults && ctx.allEarned && <StarRain fixed />}
      <div className="desk fixed inset-x-0 bottom-0 z-30 flex flex-col gap-3 px-3 pb-3 pt-8 shadow-[0_-8px_20px_rgb(60_30_8/0.35)]">
        {captions(ctx, true)}
        {controls(ctx, true)}
      </div>
    </div>
  );
}
