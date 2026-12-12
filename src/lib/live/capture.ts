import { MAX_TURN_SECONDS } from "./protocol";
import { encodeWav } from "./wav";

export class VoiceDetector {
  private tail: Float32Array[] = [];
  private turn: Float32Array[] = [];
  private loudRun = 0;
  private voiced = 0;
  private quiet = 0;
  private length = 0;
  private floor = 0.004;
  speaking = false;

  constructor(readonly rate: number,private readonly silenceSeconds=1.5) {}

  reset() {
    this.tail = [];
    this.turn = [];
    this.loudRun = this.voiced = this.quiet = this.length = 0;
    this.speaking = false;
  }

  take(): ArrayBuffer | null {
    const result = this.length >= this.rate * 0.24 && this.voiced >= this.rate * 0.18
      ? encodeWav(this.turn, this.rate) : null;
    this.reset();
    return result;
  }

  push(chunk: Float32Array, hold: boolean): { done: boolean; wav: ArrayBuffer | null } {
    let squared = 0;
    for (const pcm of chunk) squared += pcm * pcm;
    const level = Math.sqrt(squared / chunk.length);
    const loud = level > Math.max(0.012, Math.min(0.052, this.floor * 2.8));
    if (!loud && !this.speaking && !hold) this.floor = this.floor * 0.9 + level * 0.1;
    this.loudRun = loud ? this.loudRun + chunk.length : 0;

    if (!hold && !this.speaking) {
      this.tail.push(chunk);
      if (this.tail.length > Math.ceil(this.rate * 0.24 / chunk.length)) this.tail.shift();
      if (this.loudRun < this.rate * 0.13) return { done: false, wav: null };
      this.turn = this.tail.slice(0, -1);
      this.length = this.turn.reduce((sum, item) => sum + item.length, 0);
      this.voiced = Math.max(0, this.loudRun - chunk.length);
      this.speaking = true;
      this.tail = [];
    }

    this.turn.push(chunk);
    this.length += chunk.length;
    if (loud || hold && level > 0.002) this.voiced += chunk.length;
    this.quiet = loud ? 0 : this.quiet + chunk.length;
    if (hold && loud) this.speaking = true;
    if (this.length >= MAX_TURN_SECONDS * this.rate || !hold && this.quiet >= this.rate * this.silenceSeconds) {
      // Leave a short tail for transcription, not the whole listening pause.
      if (!hold) {
        while (this.quiet > this.rate * 0.2 && this.turn.length > 1) {
          const removed = this.turn.pop()!;
          this.length -= removed.length;
          this.quiet -= removed.length;
        }
      }
      return { done: true, wav: this.take() };
    }
    return { done: false, wav: null };
  }
}

export type Mic = { context: AudioContext; track?:MediaStreamTrack; close: () => void };

export async function openMic(context: AudioContext, onChunk: (chunk: Float32Array) => void): Promise<Mic> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  try {
    await context.audioWorklet.addModule("/live-capture.js");
    const source = context.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(context, "mithu-capture");
    const gain = context.createGain();
    gain.gain.value = 0;
    node.port.onmessage = (evt: MessageEvent<Float32Array>) => onChunk(evt.data);
    source.connect(node).connect(gain).connect(context.destination);
    return { context, track:stream.getAudioTracks()[0], close() {
      node.port.onmessage = null;
      stream.getTracks().forEach((track) => track.stop());
      source.disconnect();
      node.disconnect();
      gain.disconnect();
    } };
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop());
    throw error;
  }
}
