"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { buildTimeline, clampTime, frameAt, turnStart } from "./timeline";
import type { DemoCall, Turn } from "./types";
import { isMuted, setVoiceDucking, subscribeMuted } from "./sounds";

export type Speed = 1 | 1.5;

export interface CallState {
  elapsed: number;
  playing: boolean;
  speed: Speed;
  hungUp: boolean;
  /** Bumped on every jump (seek / restart) so effects can tell jumps from playback. */
  seekVersion: number;
}

export type CallAction =
  | { type: "tick"; dt: number; total: number }
  | { type: "play"; total: number }
  | { type: "pause" }
  | { type: "seek"; to: number; total: number }
  | { type: "speed"; speed: Speed }
  | { type: "restart" }
  | { type: "hangUp" };

export const initialCallState: CallState = {
  elapsed: 0,
  playing: false,
  speed: 1,
  hungUp: false,
  seekVersion: 0,
};

export function isEnded(s: CallState, total: number): boolean {
  return s.hungUp || s.elapsed >= total;
}

/** Pure state machine for the call player. */
export function callReducer(s: CallState, a: CallAction): CallState {
  switch (a.type) {
    case "tick": {
      if (!s.playing || s.hungUp) return s;
      const elapsed = Math.min(a.total, s.elapsed + Math.max(0, a.dt) * s.speed);
      return { ...s, elapsed, playing: elapsed < a.total };
    }
    case "play":
      // Playing a finished or hung-up call starts it again.
      if (isEnded(s, a.total)) return { ...s, elapsed: 0, hungUp: false, playing: true, seekVersion: s.seekVersion + 1 };
      return { ...s, playing: true };
    case "pause":
      return s.playing ? { ...s, playing: false } : s;
    case "seek": {
      const elapsed = Math.min(a.total, Math.max(0, Number.isFinite(a.to) ? a.to : 0));
      // Jumping back into a call that had ended resumes playback; otherwise keep play/pause as is.
      const playing = (s.playing || isEnded(s, a.total)) && elapsed < a.total;
      return { ...s, elapsed, hungUp: false, playing, seekVersion: s.seekVersion + 1 };
    }
    case "speed":
      return { ...s, speed: a.speed };
    case "restart":
      return { ...s, elapsed: 0, hungUp: false, playing: true, seekVersion: s.seekVersion + 1 };
    case "hangUp":
      return { ...s, hungUp: true, playing: false };
  }
}

/** Real audio lengths for available files, seeded with the generator's measurements. */
function useAudioDurations(turns: readonly Turn[]): Record<string, number> {
  const [durations, setDurations] = useState<Record<string, number>>(() =>
    Object.fromEntries(turns.flatMap((turn) => turn.audioSrc && turn.audioDurationMs ? [[turn.id, turn.audioDurationMs]] : [])),
  );
  useEffect(() => {
    const withAudio = turns.filter((t) => t.audioSrc);
    const els = withAudio.map((t) => {
      const a = new Audio();
      a.preload = "metadata";
      a.onloadedmetadata = () => {
        if (Number.isFinite(a.duration) && a.duration > 0) {
          setDurations((d) => ({ ...d, [t.id]: Math.ceil(a.duration * 1000) + 150 }));
        }
      };
      a.src = t.audioSrc!;
      return a;
    });
    return () => els.forEach((a) => {
      a.onloadedmetadata = null;
      a.removeAttribute("src");
      a.load();
    });
  }, [turns]);
  return durations;
}

export function useCallTimeline(call: DemoCall) {
  const audioDurations = useAudioDurations(call.turns);
  const timeline = useMemo(
    () => buildTimeline(call.turns, call.gapMs, audioDurations),
    [call.turns, call.gapMs, audioDurations],
  );
  const total = timeline.total;
  const [state, dispatch] = useReducer(callReducer, initialCallState);

  // Clock: advance elapsed with requestAnimationFrame while playing.
  useEffect(() => {
    if (!state.playing) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      // Cap dt so a tab returning from the background never jumps ahead,
      // while slow machines (a few fps) still play in real time.
      dispatch({ type: "tick", dt: Math.min(now - last, 250), total });
      last = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [state.playing, total]);

  const frame = useMemo(() => frameAt(timeline, state.elapsed), [timeline, state.elapsed]);
  const ended = isEnded(state, total);

  useTurnAudio(frame.turn, frame.speaking && state.playing && !ended, frame.turnElapsed, state.speed, state.seekVersion);

  const play = useCallback(() => dispatch({ type: "play", total }), [total]);
  const pause = useCallback(() => dispatch({ type: "pause" }), []);
  const toggle = useCallback(
    () => dispatch(state.playing ? { type: "pause" } : { type: "play", total }),
    [state.playing, total],
  );
  const seek = useCallback((to: number) => dispatch({ type: "seek", to: clampTime(timeline, to), total }), [timeline, total]);
  const seekToTurn = useCallback(
    (turnId: string) => dispatch({ type: "seek", to: turnStart(timeline, turnId), total }),
    [timeline, total],
  );
  const restart = useCallback(() => dispatch({ type: "restart" }), []);
  const setSpeed = useCallback((speed: Speed) => dispatch({ type: "speed", speed }), []);
  const hangUp = useCallback(() => dispatch({ type: "hangUp" }), []);

  return {
    timeline,
    frame,
    elapsed: state.elapsed,
    playing: state.playing,
    speed: state.speed,
    hungUp: state.hungUp,
    seekVersion: state.seekVersion,
    ended,
    play,
    pause,
    toggle,
    seek,
    seekToTurn,
    restart,
    setSpeed,
    hangUp,
  };
}

export type CallController = ReturnType<typeof useCallTimeline>;

/** Plays a turn's recorded audio in sync with the clock. Does nothing for turns without audioSrc. */
function useTurnAudio(turn: Turn, active: boolean, turnElapsed: number, speed: Speed, seekVersion: number) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const elapsedRef = useRef(turnElapsed);
  useEffect(() => {
    elapsedRef.current = turnElapsed;
  });

  useEffect(() => {
    const src = turn.audioSrc;
    const a = audioRef.current;
    if (!active || !src) {
      a?.pause();
      setVoiceDucking(false);
      return;
    }
    const el = a ?? (audioRef.current = new Audio());
    if (el.dataset.src !== src) {
      el.src = src;
      el.dataset.src = src;
    }
    el.muted = isMuted();
    el.onplaying = () => setVoiceDucking(true);
    el.onpause = el.onended = el.onwaiting = () => setVoiceDucking(false);
    el.playbackRate = speed;
    const target = elapsedRef.current / 1000;
    if (Math.abs(el.currentTime - target) > 0.35) el.currentTime = target;
    el.play().catch(() => {
      /* Missing file or autoplay block: the clock keeps the call going on durationMs. */
      setVoiceDucking(false);
    });
  }, [turn, active, speed, seekVersion]);

  useEffect(() => subscribeMuted(() => {
    if (audioRef.current) audioRef.current.muted = isMuted();
  }), []);

  useEffect(() => () => {
    const el = audioRef.current;
    if (el) {
      el.onplaying = el.onpause = el.onended = el.onwaiting = null;
      el.pause();
    }
    setVoiceDucking(false);
  }, []);
}
