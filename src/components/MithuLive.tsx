"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { markJourneySeen, saveCallResult } from "@/lib/journeyStore";
import { BUSY_AUDIO, BUSY_LINE, LIVE_TIMEOUT_MS, MAX_CALL_MS, type LiveTurn } from "@/lib/live/protocol";
import { openMic, VoiceDetector, type Mic } from "@/lib/live/capture";
import { applyLiveTurn, emptyLiveEvents, liveScene, type Activity } from "@/lib/live/liveScene";
import { RIP_MS } from "@/lib/scene";
import { isMuted, playChime, playChirp, playHangUp, playRip, playSquawk, playStamp, setVoiceDucking, subscribeMuted, unlockAudio } from "@/lib/sounds";
import { Tape, type FaceKind } from "./Doodles";
import { SharedDesk } from "./MithuDemo";

type Problem = "insecure" | "permission" | "limit" | "busy";
type Intent = "start" | "audio" | "empty" | "finish";

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const COPY: Record<Problem, string> = {
  insecure: "Live voice needs a secure page. Open this site over HTTPS or use localhost, then try again.",
  permission: "Mithu can’t hear you yet. Allow the microphone in your browser’s site settings and make sure it’s connected.",
  limit: "Mithu has had a lot of calls today. Try again later, or listen to the demo now.",
  busy: BUSY_LINE,
};

function decode(base64: string) {
  const binary = atob(base64);
  const data = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i);
  return data.buffer;
}

export function MithuLive({ mock }: { mock: boolean }) {
  const router = useRouter();
  const [events, setEvents] = useState(emptyLiveEvents);
  const [time, setTime] = useState(0);
  const [captions, setCaptions] = useState(true);
  const [rating, setRating] = useState<FaceKind | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [holdMode, setHoldMode] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [permissionPending, setPermissionPending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [noMic, setNoMic] = useState(false);
  const [hungUp, setHungUp] = useState(false);
  const activity = useRef<Activity>("permission");
  const context = useRef<AudioContext | null>(null);
  const mic = useRef<Mic | null>(null);
  const detector = useRef<VoiceDetector | null>(null);
  const recording = useRef(false);
  const mode = useRef(false);
  const playing = useRef<AudioBufferSourceNode | null>(null);
  const audioVolume = useRef<GainNode | null>(null);
  const last = useRef<LiveTurn | null>(null);
  const fetchAbort = useRef<AbortController | null>(null);
  const pending = useRef(false);
  const finishing = useRef(false);
  const alive = useRef(true);
  const busySound = useRef<HTMLAudioElement | null>(null);

  function change(value: Activity) {
    activity.current = value;
    setEvents((state) => ({ ...state, activity: value, speaking: false, talking: false }));
  }

  function releaseMic() {
    recording.current = false;
    detector.current?.reset();
    mic.current?.close();
    mic.current = null;
  }

  function stopPlaying() {
    const src = playing.current;
    playing.current = null;
    try { src?.stop(); } catch { /* already stopped */ }
  }

  function problemChit(reason: Problem) {
    change("error");
    setProblem(reason);
    setPressed(false);
    stopPlaying();
    releaseMic();
    if (reason === "busy" && !isMuted()) {
      busySound.current = new Audio(BUSY_AUDIO);
      void busySound.current.play().catch(() => undefined);
    }
  }

  async function play(data: ArrayBuffer, semitones: number, speed = 1, closing = false) {
    const audio = context.current;
    if (!audio || audio.state === "closed") return;
    const decoded = await audio.decodeAudioData(data);
    if (!alive.current || finishing.current && !closing) return;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = decoded;
    source.detune.value = semitones * 100;
    source.playbackRate.value = speed;
    gain.gain.value = isMuted() ? 0 : 0.92;
    source.connect(gain).connect(audio.destination);
    audioVolume.current = gain;
    playing.current = source;
    setVoiceDucking(true);
    try {
      await new Promise<void>((resolve) => {
        source.onended = () => resolve();
        source.start();
      });
    } finally {
      source.disconnect();
      gain.disconnect();
      if (playing.current === source) playing.current = null;
      audioVolume.current = null;
      setVoiceDucking(false);
    }
  }

  function recordResult(turn: LiveTurn) {
    saveCallResult({
      live: true, reportId: turn.id, explained: turn.result.explained.map(({ id }) => id),
      unheard: turn.result.unheard, rote: turn.result.roteCount > 0,
      labels: Object.fromEntries(turn.result.explained.map(({ id, childLabel }) => [id, childLabel])),
      illustrations: { chaiGlass: false, chaiSteam: false, goldStarSun: turn.result.whatIfSeen.includes("sun"), shabash: true },
    });
  }

  async function requestTurn(intent: Intent, wav: ArrayBuffer | null = null) {
    if (pending.current || !alive.current || activity.current === "error" || activity.current === "ended") return;
    pending.current = true;
    recording.current = false;
    detector.current?.reset();
    setPressed(false);
    if (intent !== "start") {
      change("thinking");
      if (intent !== "finish") playChirp();
    }
    const body = new FormData();
    body.set("action", intent);
    if (last.current) {
      body.set("id", last.current.id);
      body.set("revision", String(last.current.revision));
    }
    if (wav) body.set("wav", new Blob([wav], { type: "audio/wav" }), "turn.wav");
    const controller = new AbortController();
    fetchAbort.current = controller;
    try {
      const response = await fetch("/api/turn", { method: "POST", body,
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(LIVE_TIMEOUT_MS + 2000)]) });
      body.delete("wav");
      if (!response.ok) {
        wav = null;
        problemChit(response.status === 429 ? "limit" : "busy");
        return;
      }
      const turn: LiveTurn = await response.json();
      if (!alive.current) return;
      last.current = { ...turn, audio: undefined, transcript: "" };
      activity.current = "replying";
      const at = Date.now();
      setTime(at);
      setEvents((state) => applyLiveTurn(state, turn, at));
      if (turn.reply.endCall) {
        releaseMic();
        recordResult(turn);
      }
      if (turn.reply.isRote && !finishing.current) {
        playStamp();
        if (wav) await play(wav, 2.4, 1.04).catch(() => undefined);
        wav = null;
        playSquawk();
        await pause(380);
        const ripped = Date.now();
        playRip();
        setEvents((state) => ({ ...state, stamps: { ...state.stamps, roteRip: ripped } }));
        await pause(RIP_MS);
        setEvents((state) => ({ ...state, echo: false }));
      }
      wav = null;
      if (turn.reply.ideaUpdates.length) {
        playChime(0, 0.4);
      }
      if (turn.audio && (!finishing.current || turn.reply.endCall)) {
        setEvents((state) => ({ ...state, talking: true }));
        await play(decode(turn.audio), 2, 1, turn.reply.endCall);
      } else if (!turn.reply.endCall) {
        await pause(turn.reply.audioQuality === "bad" ? 800 : 330);
      }
      if (!alive.current) return;
      if (turn.reply.audioQuality === "bad") {
        const faded = Date.now();
        setEvents((state) => ({ ...state, stamps: { ...state.stamps, inkFade: faded } }));
      }
      if (turn.reply.endCall) change("ended");
      else change("listening");
    } catch {
      if (alive.current) problemChit("busy");
    } finally {
      wav = null;
      pending.current = false;
      fetchAbort.current = null;
      if (alive.current && finishing.current && activity.current === "listening") void requestTurn("finish");
    }
  }

  function chunk(pcm: Float32Array) {
    if (activity.current !== "listening" || !detector.current || mode.current && !recording.current) return;
    const vad = detector.current;
    const before = vad.speaking;
    const captured = vad.push(pcm, mode.current);
    if (before !== vad.speaking) setEvents((state) => ({ ...state, speaking: vad.speaking }));
    if (captured.done && captured.wav) void requestTurn("audio", captured.wav);
    else if (captured.done) { recording.current = false; setPressed(false); }
  }

  async function begin(withMic: boolean) {
    if (permissionPending) return;
    setProblem(null);
    if (withMic && (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)) {
      setProblem("insecure");
      return;
    }
    setPermissionPending(true);
    let audio: AudioContext | undefined;
    try {
      unlockAudio();
      audio = new AudioContext();
      context.current = audio;
      await audio.resume();
      if (withMic) {
        detector.current = new VoiceDetector(audio.sampleRate);
        const opened = await openMic(audio, chunk);
        if (!alive.current) { opened.close(); void audio.close().catch(() => undefined); return; }
        mic.current = opened;
      }
      if (!alive.current) return;
      setNoMic(!withMic);
      const started = Date.now();
      markJourneySeen(2);
      setTime(started);
      activity.current = "opening";
      setEvents({ ...emptyLiveEvents(), activity: "opening", started });
      await requestTurn("start");
    } catch {
      releaseMic();
      void audio?.close().catch(() => undefined);
      if (alive.current) setProblem("permission");
    } finally {
      if (alive.current) setPermissionPending(false);
    }
  }

  function hangUp() {
    if (finishing.current || !last.current) return;
    finishing.current = true;
    setHungUp(true);
    stopPlaying();
    releaseMic();
    playHangUp();
    if (!pending.current) void requestTurn("finish");
  }

  function replay() {
    releaseMic();
    detector.current = null;
    if (context.current && context.current.state !== "closed") void context.current.close().catch(() => undefined);
    context.current = null;
    last.current = null;
    finishing.current = false;
    mode.current = false;
    activity.current = "permission";
    setEvents(emptyLiveEvents());
    setTime(0);
    setProblem(null);
    setRating(null);
    setShowResults(false);
    setHoldMode(false);
    setHungUp(false);
  }

  function switchHolding() {
    mode.current = !mode.current;
    recording.current = false;
    detector.current?.reset();
    setEvents((state) => ({ ...state, speaking: false }));
    setPressed(false);
    setHoldMode(mode.current);
  }

  function startHold() {
    if (activity.current !== "listening" || recording.current) return;
    detector.current?.reset();
    recording.current = true;
    setPressed(true);
  }

  function stopHold() {
    if (!recording.current) return;
    recording.current = false;
    setPressed(false);
    const wav = detector.current?.take();
    setEvents((state) => ({ ...state, speaking: false }));
    if (wav) void requestTurn("audio", wav);
  }

  const hint = useEffectEvent(() => { void requestTurn("empty"); });
  const endAtDeadline = useEffectEvent(hangUp);
  useEffect(() => {
    if (events.activity !== "listening" || events.speaking || pressed || noMic) return;
    const timer = setTimeout(hint, 6000);
    return () => clearTimeout(timer);
  }, [events.activity, events.speaking, pressed, noMic]);
  useEffect(() => {
    if (!events.started || events.activity === "ended" || events.activity === "error") return;
    const timer = setTimeout(endAtDeadline, Math.max(0, events.started + MAX_CALL_MS - Date.now()));
    return () => clearTimeout(timer);
  }, [events.started, events.activity]);
  useEffect(() => {
    if (!events.started || events.activity === "error") return;
    // Let the closing stamp finish animating, then leave the call clock fixed.
    const timer = setInterval(() => setTime(Date.now()), 42);
    const freeze = events.activity === "ended" ? setTimeout(() => clearInterval(timer), 1800) : undefined;
    return () => { clearInterval(timer); clearTimeout(freeze); };
  }, [events.started, events.activity]);
  useEffect(() => {
    if (!rating) return;
    const timer = setTimeout(() => setShowResults(true), 750);
    return () => clearTimeout(timer);
  }, [rating]);

  useEffect(() => {
    alive.current = true;
    const unsubscribe = subscribeMuted(() => {
      if (audioVolume.current && context.current) {
        audioVolume.current.gain.setTargetAtTime(isMuted() ? 0 : 0.92, context.current.currentTime, 0.02);
      }
      if (busySound.current) busySound.current.muted = isMuted();
    });
    return () => {
      alive.current = false;
      fetchAbort.current?.abort();
      busySound.current?.pause();
      mic.current?.close();
      if (context.current && context.current.state !== "closed") void context.current.close().catch(() => undefined);
      unsubscribe();
    };
  }, []);

  const scene = liveScene(events, time);
  const ended = events.activity === "ended";
  const earned = events.last?.result.explained.map(({ id }) => id) ?? [];
  const beforeCall = events.activity === "permission";
  const listening = events.activity === "listening";
  const status = events.activity === "thinking" ? "Mithu is thinking…"
    : events.activity === "replying" || events.activity === "opening" ? "Mithu is speaking…"
    : events.speaking ? "Mithu can hear you" : "Your turn. Teach Mithu!";
  const controls = !ended && (
    <div className="live-controls chit hand" aria-label="Live microphone controls">
      <p role="status" className="text-ink">{status}</p>
      {!noMic && (
        <>
          <button type="button" className="live-pencil ui" aria-pressed={holdMode} onClick={switchHolding} disabled={!listening}>
            <svg viewBox="0 0 25 25" width="22" height="22" aria-hidden="true"><path d="M3 20l2-7L17 2l6 6L11 20 3 23Z" fill="#F4C430" stroke="#1B3FA0" strokeWidth="1.5" /></svg>
            Hold to talk
          </button>
          {holdMode && <button type="button" className="follow-chit" disabled={!listening} aria-pressed={pressed}
            onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); startHold(); }}
            onPointerUp={stopHold} onPointerCancel={stopHold} onLostPointerCapture={stopHold}
            onKeyDown={(event) => { if ((event.key === " " || event.key === "Enter") && !event.repeat) { event.preventDefault(); startHold(); } }}
            onKeyUp={(event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); stopHold(); } }}
            onBlur={stopHold}>Hold to speak</button>}
        </>
      )}
      {mock && <button type="button" className="follow-chit" disabled={!listening} onClick={() => void requestTurn("audio")}>Mock a spoken turn</button>}
    </div>
  );
  const overlay = beforeCall || problem ? (
    <div className="live-overlay">
      <section className="live-chit chit drop" role="dialog" aria-modal="true" aria-label={problem ? "Live call help" : "Teach Mithu live"}>
        <Tape style={{ left: "34%", top: -9, width: 100, transform: "rotate(-5deg)" }} />
        <h1 className="hand text-4xl font-bold text-ink">{problem ? "Mithu needs a moment" : "Teach Mithu live"}</h1>
        {problem ? <p className="hand mt-3 text-[1.28rem]" role="alert">{COPY[problem]}</p> : (
          <>
            <p className="hand mt-3 text-[1.25rem]">Can Mithu use your microphone? He’ll turn what you say into words for his notebook.</p>
            <p className="ui mt-2 text-base text-[#584c44]">Speak Hindi, English or both. Try reciting the textbook line first, then explain it in your own words.</p>
          </>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          {beforeCall && problem !== "insecure" && <button type="button" className="follow-chit hand" disabled={permissionPending} onClick={() => void begin(true)}>
            {permissionPending ? "Waiting for microphone…" : problem ? "Try the microphone again" : "Allow microphone and start"}
          </button>}
          {beforeCall && mock && <button type="button" className="follow-chit hand" disabled={permissionPending} onClick={() => void begin(false)}>Run mock call without mic</button>}
          <Link href="/" className="follow-chit hand">Back to the demo</Link>
        </div>
      </section>
    </div>
  ) : null;

  return <SharedDesk ctx={{
    phase: beforeCall ? "ringing" : "call", book: beforeCall ? "closed" : "open", scene,
    drawing: !!events.started && scene.time < 2700, captionsOn: captions, setCaptionsOn: setCaptions,
    rating, rate: setRating, showResults, allEarned: earned.length === 4,
    ended, hungUp, earned,
    summary: ended ? { explained: earned.length, totalIdeas: 4, roteCaught: events.last?.result.roteCount ?? 0, noisyHandled: events.last?.result.noisyCount ?? 0 } : null,
    answer: () => void begin(true), decline: () => router.push("/"), hangUp, skip: () => undefined,
    liveVoiceKeys: true, durationLabel: "live", liveControls: controls, overlay,
    onReplay: replay,
  }} />;
}
