/**
 * Every sound in Mithu is synthesised with WebAudio: no audio files.
 * The AudioContext is only created inside a user gesture (unlockAudio), so
 * browsers never log autoplay warnings. Before that, every call is a no-op,
 * except the ringtone, which remembers it was requested and starts on unlock.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
let voiceDucking = false;
const listeners = new Set<() => void>();

let ringWanted = false;
let ringTimer: ReturnType<typeof setInterval> | null = null;
let staticNodes: { src: AudioBufferSourceNode; gain: GainNode; lfo: OscillatorNode } | null = null;

function live(): AudioContext | null {
  return ctx && ctx.state === "running" && master ? ctx : null;
}

/** Call from a user gesture (click / key). Safe to call many times. */
export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = fxGain();
    master.connect(ctx.destination);
  }
  const resumed = ctx.state === "suspended" ? ctx.resume() : Promise.resolve();
  resumed
    .then(() => {
      if (ringWanted && !ringTimer) startRingLoop();
    })
    .catch(() => {});
}

// ---- mute store (useSyncExternalStore-compatible) ----
export function isMuted(): boolean {
  return muted;
}
function fxGain(): number {
  return muted ? 0 : voiceDucking ? 0.46 : 0.8;
}

export function setVoiceDucking(active: boolean): void {
  voiceDucking = active;
  if (ctx && master) master.gain.setTargetAtTime(fxGain(), ctx.currentTime, 0.035);
}

export function setMuted(value: boolean): void {
  muted = value;
  if (ctx && master) master.gain.setTargetAtTime(fxGain(), ctx.currentTime, 0.02);
  listeners.forEach((l) => l());
}
export function subscribeMuted(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// ---- primitives ----
interface ToneOpts {
  freq: number;
  at?: number;
  dur?: number;
  type?: OscillatorType;
  gain?: number;
  attack?: number;
  freqEnd?: number;
}

function tone(c: AudioContext, { freq, at = 0, dur = 0.4, type = "sine", gain = 0.2, attack = 0.006, freqEnd }: ToneOpts) {
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master!);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Soft marimba-like note: sine body plus a quiet octave sparkle. */
function pluck(c: AudioContext, freq: number, at: number, gain = 0.16, dur = 0.5) {
  tone(c, { freq, at, dur, gain });
  tone(c, { freq: freq * 2, at, dur: dur * 0.45, gain: gain * 0.25, type: "triangle" });
}

const NOTE = { G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, C7: 2093 };

// ---- ringtone ----
function ringPhrase() {
  const c = live();
  if (!c) return;
  const seq = [NOTE.G5, NOTE.C6, NOTE.E6, NOTE.G6, NOTE.E6, NOTE.C6];
  seq.forEach((f, i) => pluck(c, f, i * 0.12, 0.11, 0.35));
  [NOTE.A5, NOTE.D6, NOTE.G6].forEach((f, i) => pluck(c, f, 0.95 + i * 0.12, 0.1, 0.4));
}

function startRingLoop() {
  if (!live()) return;
  ringPhrase();
  ringTimer = setInterval(ringPhrase, 2600);
}

export function startRingtone(): void {
  ringWanted = true;
  if (!ringTimer) startRingLoop();
}

export function stopRingtone(): void {
  ringWanted = false;
  if (ringTimer) clearInterval(ringTimer);
  ringTimer = null;
}

// ---- call sounds ----
export function playConnect(): void {
  const c = live();
  if (!c) return;
  pluck(c, NOTE.C6, 0, 0.14, 0.25);
  pluck(c, NOTE.G6, 0.1, 0.14, 0.4);
}

export function playHangUp(): void {
  const c = live();
  if (!c) return;
  [0, 0.22, 0.44].forEach((at) => tone(c, { freq: 480, at, dur: 0.16, gain: 0.08, type: "triangle" }));
}

/** Bell chime for an earned feather; each idea gets its own rising pitch. */
export function playChime(step: number, delaySec = 0): void {
  const c = live();
  if (!c) return;
  const base = [NOTE.C6, NOTE.E6, NOTE.G6, NOTE.C7][Math.min(3, Math.max(0, step))];
  const at = delaySec;
  tone(c, { freq: base, at, dur: 1.4, gain: 0.14 });
  tone(c, { freq: base * 2.01, at, dur: 0.9, gain: 0.05 });
  tone(c, { freq: base * 3.0, at, dur: 0.5, gain: 0.025 });
  pluck(c, base * 1.5, at + 0.09, 0.05, 0.6);
}

/** Two quick parrot squawks for the mimic moment. Quiet and silly. */
export function playSquawk(): void {
  const c = live();
  if (!c) return;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1400;
  bp.Q.value = 2.5;
  bp.connect(master!);
  [0, 0.2].forEach((at) => {
    const t0 = c.currentTime + at;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(900, t0);
    osc.frequency.exponentialRampToValueAtTime(1700, t0 + 0.06);
    osc.frequency.exponentialRampToValueAtTime(750, t0 + 0.16);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.09, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.17);
    osc.connect(g).connect(bp);
    osc.start(t0);
    osc.stop(t0 + 0.2);
  });
}

export function playCelebrate(): void {
  const c = live();
  if (!c) return;
  [NOTE.C6, NOTE.E6, NOTE.G6, NOTE.C7, NOTE.G6, NOTE.C7].forEach((f, i) => pluck(c, f, i * 0.09, 0.12, 0.5));
}

export function playTap(): void {
  const c = live();
  if (!c) return;
  pluck(c, NOTE.E6, 0, 0.09, 0.18);
}

/** A small two-note chirp for the ringing puppet. */
export function playChirp(): void {
  const c = live();
  if (!c) return;
  tone(c, { freq: 1580, freqEnd: 2310, dur: 0.095, gain: 0.055 });
  tone(c, { freq: 2200, freqEnd: 1410, at: 0.11, dur: 0.14, gain: 0.052 });
}

// ---- paper and stationery sounds (filtered noise) ----
let noiseBuffer: AudioBuffer | null = null;

function noise(c: AudioContext): AudioBuffer {
  if (!noiseBuffer || noiseBuffer.sampleRate !== c.sampleRate) {
    noiseBuffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

interface NoiseOpts {
  at?: number;
  dur: number;
  type: BiquadFilterType;
  freq: number;
  freqEnd?: number;
  q?: number;
  gain: number;
  /** Amplitude flutter in Hz, for scratchy strokes. */
  flutter?: number;
}

function noiseBurst(c: AudioContext, { at = 0, dur, type, freq, freqEnd, q = 1, gain, flutter }: NoiseOpts) {
  const t0 = c.currentTime + at;
  const src = c.createBufferSource();
  src.buffer = noise(c);
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t0);
  if (freqEnd) filter.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
  filter.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.03, dur / 4));
  g.gain.setValueAtTime(gain, t0 + dur * 0.75);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let node: AudioNode = src.connect(filter).connect(g);
  if (flutter) {
    // Square-ish amplitude flutter makes the noise read as a pen moving in strokes.
    const lfo = c.createOscillator();
    const depth = c.createGain();
    const am = c.createGain();
    lfo.type = "square";
    lfo.frequency.value = flutter;
    depth.gain.value = 0.5;
    am.gain.value = 0.5;
    lfo.connect(depth).connect(am.gain);
    node = node.connect(am);
    lfo.start(t0);
    lfo.stop(t0 + dur + 0.05);
  }
  node.connect(master!);
  src.start(t0, Math.random());
  src.stop(t0 + dur + 0.05);
}

/** Ballpoint tracing over the dotted outline (about 0.8 s). */
export function playPencilScratch(delaySec = 0): void {
  const c = live();
  if (!c) return;
  noiseBurst(c, { at: delaySec, dur: 0.8, type: "bandpass", freq: 3200, freqEnd: 4200, q: 1.4, gain: 0.05, flutter: 11 });
}

/** Crayon colouring in: lower, waxier strokes. */
export function playCrayon(delaySec = 0): void {
  const c = live();
  if (!c) return;
  noiseBurst(c, { at: delaySec, dur: 0.65, type: "bandpass", freq: 1500, freqEnd: 1200, q: 0.9, gain: 0.045, flutter: 7 });
}

/** A rubber stamp landing on paper. */
export function playStamp(): void {
  const c = live();
  if (!c) return;
  tone(c, { freq: 110, freqEnd: 48, dur: 0.22, gain: 0.32, attack: 0.002 });
  noiseBurst(c, { dur: 0.08, type: "lowpass", freq: 1400, gain: 0.12 });
}

/** Tearing a taped strip off the page. */
export function playRip(): void {
  const c = live();
  if (!c) return;
  noiseBurst(c, { dur: 0.42, type: "highpass", freq: 900, freqEnd: 2600, q: 0.7, gain: 0.085, flutter: 34 });
  noiseBurst(c, { at: 0.5, dur: 0.3, type: "bandpass", freq: 2000, q: 0.8, gain: 0.04, flutter: 18 });
}

/** A notebook page or cover turning. */
export function playPageFlip(): void {
  const c = live();
  if (!c) return;
  noiseBurst(c, { dur: 0.38, type: "bandpass", freq: 700, freqEnd: 2400, q: 0.8, gain: 0.07 });
}

/** An eraser rubbing out the scribble. */
export function playEraser(): void {
  const c = live();
  if (!c) return;
  noiseBurst(c, { dur: 0.85, type: "lowpass", freq: 900, q: 0.6, gain: 0.06, flutter: 9 });
}

/** A gold star sticker pressed onto the page. */
export function playSticker(delaySec = 0): void {
  const c = live();
  if (!c) return;
  pluck(c, NOTE.G6, delaySec, 0.08, 0.35);
  pluck(c, NOTE.C7, delaySec + 0.07, 0.07, 0.45);
}

// ---- TV static for the noisy turn ----
export function startStatic(): void {
  const c = live();
  if (!c || staticNodes) return;
  const buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2200;
  bp.Q.value = 0.5;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 0.15);
  // A little 11 Hz flutter so it reads as "TV in the room", not hiss.
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  lfo.frequency.value = 11;
  lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(bp).connect(gain).connect(master!);
  src.start();
  lfo.start();
  staticNodes = { src, gain, lfo };
}

export function stopStatic(): void {
  if (!staticNodes || !ctx) return;
  const { src, gain, lfo } = staticNodes;
  staticNodes = null;
  const t = ctx.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(0.0001, t, 0.04);
  src.stop(t + 0.25);
  lfo.stop(t + 0.25);
}

export function tinku(sound: "bell"|"creak"|"thunder"|1|2|5) {
  if (!ctx || !master || muted) return;
  if (typeof sound === "number") {
    const hz = {1:1220,2:950,5:730}[sound];
    tone(ctx,{freq:hz,dur:0.09,gain:0.13});
    tone(ctx,{freq:hz*1.7,at:0.025,dur:0.12,gain:0.07});
  } else if (sound === "bell") {
    tone(ctx,{freq:810,dur:0.24,gain:0.12});
    tone(ctx,{freq:1205,dur:0.19,gain:0.06});
  } else tone(ctx,{freq:sound==="creak"?220:105,freqEnd:58,dur:0.19,gain:0.06,type:"triangle"});
}

/** Theatre opening, all synthesised (0 KB): card on wood, thread through paper, one tin "ting" from Tinku. */
export function theatreOpening(): void {
  if (!ctx || !master || muted) return;
  const c = ctx;
  noiseBurst(c, { at: 0, dur: 0.09, type: "lowpass", freq: 700, q: 0.7, gain: 0.32 });
  tone(c, { freq: 120, freqEnd: 70, dur: 0.12, gain: 0.16, type: "triangle" });
  noiseBurst(c, { at: 0.42, dur: 0.34, type: "bandpass", freq: 2400, freqEnd: 5200, q: 2.2, gain: 0.1, flutter: 34 });
  tone(c, { freq: 2637, at: 0.8, dur: 0.6, gain: 0.08 });
  tone(c, { freq: 3956, at: 0.8, dur: 0.35, gain: 0.035 });
  tone(c, { freq: 1318, at: 0.8, dur: 0.5, gain: 0.03 });
}
/** Small paper sounds for the gag: a pop and a ruler flick. */
export function theatreGag(): void {
  if (!ctx || !master || muted) return;
  const c = ctx;
  tone(c, { freq: 520, freqEnd: 900, at: 0.02, dur: 0.12, gain: 0.07, type: "triangle" });
  noiseBurst(c, { at: 0.62, dur: 0.06, type: "highpass", freq: 1800, q: 0.8, gain: 0.14 });
  tone(c, { freq: 700, freqEnd: 1400, at: 0.66, dur: 0.14, gain: 0.05 });
}
