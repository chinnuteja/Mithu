import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const ffmpeg = process.env.FFMPEG_PATH || require("ffmpeg-static");
const rate = 8000;
const window = 320; // 40 ms
const prefix=process.argv[2];
const output="src/data/theatreMouthCues.json";
const clips=prefix?JSON.parse(readFileSync(output,"utf8")).clips:{};

for (const file of readdirSync("public/theatre").filter(name => name.endsWith(".mp3")&&(!prefix||name.startsWith(prefix))).sort()) {
  const result = spawnSync(ffmpeg, [
    "-v", "error", "-i", "public/theatre/" + file, "-ac", "1", "-ar", String(rate), "-f", "s16le", "pipe:1",
  ]);
  if (result.error || result.status !== 0) throw new Error("Could not decode " + file);
  const pcm = result.stdout;
  const energy = [];
  for (let i = 0; i < pcm.length; i += window * 2) {
    let squares = 0, samples = 0;
    for (let j = i; j < Math.min(i + window * 2, pcm.length); j += 2) {
      squares += (pcm.readInt16LE(j) / 32768) ** 2;
      samples++;
    }
    energy.push(Math.sqrt(squares / samples));
  }
  const sorted = energy.toSorted((a, b) => a - b);
  const strong = Math.max(.035, sorted[Math.floor(sorted.length * .9)] || 0);
  const frames = energy.map((rms, i) => {
    const nearby = Math.max(energy[i - 1] ?? 0, energy[i + 1] ?? 0);
    return rms >= strong * .72 ? "2" : rms >= strong * .25 ||
      (nearby >= strong * .72 && rms >= strong * .12) ? "1" : "0";
  });
  clips[file] = frames.join("") + "0";
}

writeFileSync(output, JSON.stringify({ frameMs: window * 1000 / rate, clips }, null, 2) + "\n");
console.log("Wrote envelopes for " + Object.keys(clips).length + " theatre clips.");
