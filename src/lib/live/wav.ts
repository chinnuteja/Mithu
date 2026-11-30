import { MAX_TURN_SECONDS } from "./protocol";

export const WAV_RATE = 16_000;
export const MAX_WAV_BYTES = 44 + MAX_TURN_SECONDS * WAV_RATE * 2;

// Accept PCM WAV with or without extra RIFF chunks, checking the actual byte
// count as well as the advertised duration before sending it to Sarvam REST.
export function durationOfWav(data: ArrayBuffer): number | null {
  if (data.byteLength < 44 || data.byteLength > MAX_WAV_BYTES + 4096) return null;
  const view = new DataView(data);
  if (view.getUint32(0) !== 0x52494646 || view.getUint32(8) !== 0x57415645 || view.getUint32(4, true) + 8 !== data.byteLength) return null;
  let validFormat = false;
  let samples = 0;
  for (let i = 12; i + 8 <= data.byteLength;) {
    const id = view.getUint32(i);
    const size = view.getUint32(i + 4, true);
    const start = i + 8;
    if (size > data.byteLength - start) return null;
    if (id === 0x666d7420 && size >= 16) {
      validFormat = view.getUint16(start, true) === 1 && view.getUint16(start + 2, true) === 1
        && view.getUint32(start + 4, true) === WAV_RATE && view.getUint32(start + 8, true) === WAV_RATE * 2
        && view.getUint16(start + 12, true) === 2 && view.getUint16(start + 14, true) === 16;
    }
    if (id === 0x64617461 && size > 0 && size % 2 === 0) samples += size / 2;
    i = start + size + (size % 2);
  }
  return validFormat && samples > 0 && samples <= WAV_RATE * MAX_TURN_SECONDS ? samples / WAV_RATE : null;
}

export function encodeWav(chunks: readonly Float32Array[], sourceRate: number): ArrayBuffer {
  const input = new Float32Array(chunks.reduce((count, chunk) => count + chunk.length, 0));
  let position = 0;
  for (const chunk of chunks) {
    input.set(chunk, position);
    position += chunk.length;
  }
  const ratio = sourceRate / WAV_RATE;
  const samples = Math.min(MAX_TURN_SECONDS * WAV_RATE, Math.floor(input.length / ratio));
  const wav = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(wav);
  view.setUint32(0, 0x52494646);
  view.setUint32(4, 36 + samples * 2, true);
  view.setUint32(8, 0x57415645);
  view.setUint32(12, 0x666d7420);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, WAV_RATE, true);
  view.setUint32(28, WAV_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461);
  view.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    const from = Math.floor(i * ratio);
    const to = Math.max(from + 1, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = from; j < to; j++) sum += input[j] ?? 0;
    const sample = Math.max(-1, Math.min(1, sum / (to - from)));
    view.setInt16(44 + i * 2, sample < 0 ? sample * 32768 : sample * 32767, true);
  }
  return wav;
}
