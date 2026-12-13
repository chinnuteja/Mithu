import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdtemp, mkdir, readFile, writeFile, copyFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import type { DemoCall, Turn } from "../src/lib/types";

const MODEL = "bulbul:v4-flash";
const RATE = 24000;
const RIP_SECONDS = 1.4;
const URL = "https://api.sarvam.ai";
const VOICES = {
  chikki: { speaker: "roopa_hi_companion", language: "hi-IN", pace: 1.02, temperature: 0.43, semitones: 1 },
  mithu: { speaker: "advait_hi_character", language: "hi-IN", pace: 1.09, temperature: 0.7, semitones: 2 },
  child: { speaker: "chhavi_hi_kids", language: "hi-IN", pace: 0.97, temperature: 0.55, semitones: 4 },
  robot: { speaker: "advait_hi_character", language: "hi-IN", pace: 0.96, temperature: 0.12, semitones: 0 },
  hindi: { speaker: "roopa_hi_companion", language: "hi-IN", pace: 1.08, temperature: 0.48, semitones: 0.7 },
  kannada: { speaker: "chaitra_kn_conversation", language: "kn-IN", pace: 1.08, temperature: 0.48, semitones: 0.7 },
} as const;

const KEEP_LATIN = /(\b(?:water cycle|hello|school|vapour|clouds|rain|steam|drops|heavy|words|bye)\b)/gi;
const FOLLOW_UP = "Par iska matlab kya hai? Apne words mein batao!";
const NOISY_ATTEMPT = "Upar... upar thanda hota hai na, toh baadal bante hain.";
const KANNADA_SOURCE = "नमस्ते! आज मीना ने मुझे जल चक्र सिखाया। उसने सूरज, जलवाष्प, बादल और बारिश के बारे में मुझे अपने शब्दों में समझाया। उसने पहले किताब की पंक्ति रटकर सुनाई। फिर उसने उसका मतलब खुद समझाया। आज रात घर पर खाने के वक्त मीना से पूछिए। चाय से उठने वाली भाप और आसमान के बादलों में क्या समानता है?";
const require = createRequire(import.meta.url);
if (!process.env.SARVAM_API_KEY) { try { process.loadEnvFile(".env"); } catch { /* Environment-only builds */ } }
const apiKey = process.env.SARVAM_API_KEY?.trim();
const callPath = "src/data/demoCall.json";
const reportPath = "src/data/parentNote.json";
const destination = "public/demo";
const selected = process.argv.find((arg) => arg.startsWith("--only="))?.slice(7).split(",");

type Voice = (typeof VOICES)[keyof typeof VOICES];
type Report = { hindi: string; kannada: string; english: string; hindiAudio: string; kannadaAudio: string; kannadaSource: string };

let characters = 0;

async function post<T>(endpoint: string, payload: object): Promise<T> {
  if (!apiKey) throw new Error("Set SARVAM_API_KEY before running npm run voices.");
  for (let attempt = 0; ; attempt++) {
    let response: Response;
    try {
      response = await fetch(URL + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "api-subscription-key": apiKey },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(60000),
      });
    } catch (error) {
      if (attempt >= 3) throw error;
      await delay(1000 * 2 ** attempt);
      continue;
    }
    if (response.ok) return await response.json() as T;
    if ((response.status === 429 || response.status >= 500) && attempt < 3) {
      await delay(1000 * 2 ** attempt);
      continue;
    }
    const detail = await response.json().catch(() => ({})) as { request_id?: string };
    throw new Error(`Sarvam ${endpoint} returned HTTP ${response.status}${detail.request_id ? ` (request ${detail.request_id})` : ""}.`);
  }
}

async function devanagari(source: string): Promise<string> {
  const parts = source.split(KEEP_LATIN);
  // Process the Hindi spans only. Some APIs transliterate the English vocabulary too.
  for (let i = 0; i < parts.length; i += 2) {
    const span = parts[i];
    if (!/[a-z]/i.test(span)) continue;
    const { transliterated_text } = await post<{ transliterated_text: string }>("/transliterate", {
      input: span.trim(),
      source_language_code: "en-IN",
      target_language_code: "hi-IN",
      spoken_form: true,
    });
    if (!/[\u0900-\u097F]/u.test(transliterated_text)) throw new Error("Sarvam returned a non-Devanagari transliteration.");
    parts[i] = (span.match(/^\s*/)?.[0] ?? "") + transliterated_text.trim() + (span.match(/\s*$/)?.[0] ?? "");
  }
  return parts.join("").replaceAll("...", "…")
    .replaceAll("मिथु", "मिठू")
    .replace(/^वू!/, "ओह!")
    .replaceAll("rain गर्ती", "rain गिरती")
    .replaceAll("vapour हां नहीं", "vapour ही नहीं");
}

async function translateReport(): Promise<string> {
  const { translated_text: text } = await post<{ translated_text: string }>("/translate", {
    input: KANNADA_SOURCE, source_language_code: "hi-IN", target_language_code: "kn-IN",
    speaker_gender: "Female", model: "sarvam-translate:v1", mode: "formal",
  });
  if (!/[\u0c80-\u0cff]/u.test(text)) throw new Error("Sarvam returned a non-Kannada translation.");
  // Keep the distinction between reading and reciting from memory in the localized report.
  return text.replace(/ಮೊದಲು[^.!?]*ಓದಿ[^.!?]*\./u, "ಮೊದಲು ಪುಸ್ತಕದ ಒಂದು ಸಾಲನ್ನು ಕಂಠಪಾಠ ಮಾಡಿ ಹೇಳಿದಳು.")
    .replaceAll("ತಿಳಿಸಿದರು", "ತಿಳಿಸಿದಳು")
    .replaceAll("ವಿವರಿಸಿದರು", "ವಿವರಿಸಿದಳು")
    .replaceAll("ತಮ್ಮದೇ ಆದ", "ತನ್ನದೇ ಆದ")
    .replace(/ಮೀನಾ[ನರ]ನ್ನು/gu, "ಮೀನಾಳನ್ನು");
}

async function tts(text: string, voice: Omit<Voice, "language"> & { language: string }, out: string) {
  const { audios } = await post<{ audios?: string[] }>("/text-to-speech", {
    text, model: MODEL, speaker: voice.speaker, language_code: voice.language,
    pace: voice.pace, temperature: voice.temperature, speech_sample_rate: RATE, output_audio_codec: "wav",
  });
  if (!audios?.[0]) throw new Error(`Sarvam returned empty audio for ${voice.speaker}.`);
  characters += [...text].length;
  await writeFile(out, Buffer.from(audios[0], "base64"));
}

function ffmpeg(args: string[]): string {
  const binary: string | null = require("ffmpeg-static");
  if (!binary) throw new Error("The ffmpeg-static binary is unavailable on this platform.");
  const result = spawnSync(binary, ["-hide_banner", "-nostdin", "-y", ...args], { encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr.trim() || "FFmpeg failed.");
  return result.stderr;
}

function duration(file: string): number {
  const log = ffmpeg(["-i", file, "-f", "null", "-"]);
  const time = log.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!time) throw new Error("FFmpeg could not measure the generated clip.");
  return Number(time[1]) * 3600 + Number(time[2]) * 60 + Number(time[3]);
}

function pitch(semitones: number): string {
  const rate = Math.round(RATE * 2 ** (semitones / 12));
  return `aresample=${RATE},asetrate=${rate},aresample=${RATE},atempo=${(RATE / rate).toFixed(7)}`;
}

const mono = `aformat=sample_rates=${RATE}:channel_layouts=mono`;
const encode = ["-ar", String(RATE), "-ac", "1", "-c:a", "libmp3lame", "-b:a", "80k"];

function normalise(input: string, output: string) {
  const target = "loudnorm=I=-17:TP=-1.5:LRA=7";
  const report = ffmpeg(["-i", input, "-af", `${target}:print_format=json`, "-f", "null", "-"]);
  const json = report.match(/\{\s*"input_i"[\s\S]*?\}/)?.[0];
  if (!json) throw new Error("FFmpeg did not return a loudness measurement.");
  const measured = JSON.parse(json) as Record<string, string>;
  const values = ["input_i", "input_tp", "input_lra", "input_thresh", "target_offset"].map((key) => measured[key]);
  if (!values.every((value) => Number.isFinite(Number(value)))) throw new Error("Generated audio has no measurable speech.");
  const [i, tp, lra, threshold, offset] = values;
  const normaliser = `${target}:measured_I=${i}:measured_TP=${tp}:measured_LRA=${lra}:measured_thresh=${threshold}:offset=${offset}:linear=true`;
  ffmpeg(["-i", input, "-af", normaliser, ...encode, output]);
}

function renderVoice(raw: string, wet: string, semitones: number) {
  ffmpeg(["-i", raw, "-af", `${pitch(semitones)},highpass=f=65,${mono}`, wet]);
}

async function voiceTurn(turn: Turn, previous: Turn | undefined, workspace: string, file: string) {
  const raw = join(workspace, "raw.wav");
  const wet = join(workspace, "wet.wav");
  if (turn.effect === "mimic" && previous) {
    const question = await devanagari(FOLLOW_UP);
    turn.ttsText = `${previous.hinglish} ${question}`;
    const robot = join(workspace, "robot.wav");
    const prompt = join(workspace, "prompt.wav");
    await tts(previous.hinglish, VOICES.robot, raw);
    ffmpeg(["-i", raw, "-af", `highpass=f=240,lowpass=f=2600,tremolo=f=24:d=0.44,${mono}`, robot]);
    await tts(question, VOICES.mithu, raw);
    renderVoice(raw, prompt, VOICES.mithu.semitones);

    const chirp = "aevalsrc=0.27*sin(2*PI*(860*t+1200*t*t))*exp(-8*t):s=24000:d=0.36";
    ffmpeg(["-f", "lavfi", "-i", chirp, "-i", robot, "-f", "lavfi", "-i", `anullsrc=r=${RATE}:cl=mono:d=${RIP_SECONDS}`, "-i", prompt,
      "-filter_complex", `[0:a]${mono}[bird];[bird][1:a][2:a][3:a]concat=n=4:v=0:a=1[out]`, "-map", "[out]", wet]);
    const ripSeconds = 0.36 + duration(robot);
    const totalSeconds = duration(wet) + 0.15;
    const stamp = turn.sceneEffects?.find((effect) => effect.type === "roteStamp");
    const rip = turn.sceneEffects?.find((effect) => effect.type === "roteRip");
    if (stamp) stamp.at = Math.max(0.2, (ripSeconds - 1.05) / totalSeconds);
    if (rip) rip.at = ripSeconds / totalSeconds;
    turn.mimicEndFraction = (ripSeconds + RIP_SECONDS) / totalSeconds;
  } else {
    const voice = VOICES[turn.speaker];
    const source = turn.effect === "noisy" ? NOISY_ATTEMPT : turn.hinglish;
    const fullEnglish = turn.hinglish === turn.english && turn.effect !== "noisy";
    turn.ttsText = fullEnglish ? source : await devanagari(source);
    await tts(turn.ttsText, voice, raw);
    if (turn.effect === "noisy") {
      const cartoon = "aevalsrc=0.1*sin(2*PI*(330+55*sin(5*t))*t)*(0.35+0.65*sin(PI*6*t)^2):s=24000";
      ffmpeg(["-i", raw, "-f", "lavfi", "-i", "anoisesrc=color=pink:amplitude=0.52:r=24000:seed=142",
        "-f", "lavfi", "-i", cartoon, "-filter_complex",
        `[0:a]${pitch(voice.semitones)},lowpass=f=1500,volume=0.17,${mono}[meena];[1:a]highpass=f=320,lowpass=f=4800,volume=0.88[hiss];[2:a]lowpass=f=2500,volume=0.32[tv];[meena][hiss][tv]amix=inputs=3:duration=first:normalize=0[out]`,
        "-map", "[out]", wet]);
    } else {
      renderVoice(raw, wet, voice.semitones);
    }
  }
  normalise(wet, file);
  turn.audioDurationMs = Math.ceil(duration(file) * 1000) + 150;
}

async function main() {
  if (selected?.includes("languages")) {
    const {localiseTheatre} = await import("./localise-theatre.mjs");
    await localiseTheatre();
    return;
  }
  if (!apiKey) throw new Error("Set SARVAM_API_KEY before running npm run voices.");
  const call = JSON.parse(await readFile(callPath, "utf8")) as DemoCall;
  const report = JSON.parse(await readFile(reportPath, "utf8")) as Report;
  const lines = JSON.parse(await readFile("src/data/theatreLines.json", "utf8")) as {id:string;voice:keyof typeof VOICES;say:string;language?:"en-IN"}[];
  const packPaths = ["content/packs/guava-shop/pack.json", "content/packs/magic-spoon/pack.json"];
  const packs = await Promise.all(packPaths.map(async path => {
    const data = JSON.parse(await readFile(path,"utf8")) as {lines:Record<string,{
      speaker:keyof typeof VOICES; durationMs:number; translations:Record<string,{ttsText?:string;audio?:string}>;
    }>};
    for (const [id, line] of Object.entries(data.lines)) {
      const recording = Object.values(line.translations).find(t => t.ttsText && t.audio);
      if (recording?.ttsText) lines.push({id,voice:line.speaker,say:recording.ttsText});
    }
    return {path,data};
  }));
  const lineIds = new Set(lines.map(({ id }) => id));
  const names = new Set([...call.turns.map(({ id }) => id), ...lineIds, "hindi", "kannada", "busy", "theatre", "counts", "keywords", "variants"]);
  if (selected?.some((name) => !names.has(name))) throw new Error("Unknown clip in --only. Use turn IDs, theatre line IDs, hindi, kannada, or busy.");
  // `--only=five,leak` regenerates just those theatre clips and their measured lengths.
  const pickedLines = selected?.filter((name) => lineIds.has(name)) ?? [];
  const workspace = await mkdtemp(join(tmpdir(), "mithu-voices-"));
  const files: string[] = [];
  try {
    if (!selected || selected.includes("keywords") || selected.includes("theatre")) {
      const { KeywordEar } = await import("../src/lib/" + "keywordEar.ts");
      const templates: {word:string; frames:number[][]}[] = [];
      for (const voice of [VOICES.child, VOICES.mithu, VOICES.chikki]) {
        for (const [word, phrase] of [["stop","बस"],["stop","स्टॉप"],["open","खोल दो"]]) {
          const raw = join(workspace,"keyword.wav"), pcm = join(workspace,"keyword.pcm");
          await tts(phrase,voice,raw);
          ffmpeg(["-i",raw,"-ar","16000","-ac","1","-f","f32le",pcm]);
          const bytes = await readFile(pcm);
          const samples = new Float32Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
          const ear = new KeywordEar();
          const parts:number[][][] = [];
          const collect = (frames:number[][])=>parts.push(frames);
          ear.push(samples,collect);ear.push(new Float32Array(3200),collect);
          const frames = parts.sort((a,b)=>b.length-a.length)[0];
          if(!frames)throw new Error("Missing keyword template for "+word);
          templates.push({word,frames});
        }
      }
      await writeFile("src/data/keywordTemplates.json", JSON.stringify(templates));
      if(selected?.length===1 && selected.includes("keywords"))return;
    }
    if (!selected || pickedLines.length || (selected.includes("theatre") || selected.includes("counts") || selected.includes("variants"))) {
      const lengths: Record<string,number> = JSON.parse(await readFile("src/data/theatreDurations.json","utf8"));
      const out = "public/theatre";
      await mkdir(out, { recursive: true });
      for (const line of lines) {
        if (pickedLines.length && !pickedLines.includes(line.id) && !selected?.includes("theatre")) continue;
        if (selected?.includes("variants") && !line.id.endsWith("setup")) continue;
        if (selected?.includes("counts") && !line.id.startsWith("number-") && !line.id.startsWith("hand-") && !line.id.endsWith("-watched-hi")) continue;
        const voice = VOICES[line.voice];
        const file = join(out, line.id + ".mp3");
        const raw = join(workspace, "raw.wav"), wet = join(workspace, "wet.wav");
        // English story lines keep the character voice but read as Indian English.
        await tts(line.say, line.language ? { ...voice, language: line.language } : voice, raw);
        renderVoice(raw, wet, voice.semitones);
        normalise(wet, file);
        lengths[line.id] = Math.ceil(duration(file) * 1000) + 150;
        console.log("Mixed theatre/" + line.id);
      }
      await writeFile("src/data/theatreDurations.json", JSON.stringify(lengths, null, 2) + "\n");
      for (const {path,data} of packs) {
        for (const [id,line] of Object.entries(data.lines)) line.durationMs = lengths[id] ?? line.durationMs;
        await writeFile(path, JSON.stringify(data,null,2)+"\n");
      }
      if (selected?.length === 1 || selected?.every((name) => lineIds.has(name))) {
        console.log(`Generated ${selected.length} theatre clips from ${characters} TTS characters (${MODEL}).`);
        return;
      }
    }
    for (const [i, turn] of call.turns.entries()) {
      if (selected && !selected.includes(turn.id)) continue;
      const name = `${turn.speaker}_${String(i + 1).padStart(2, "0")}.mp3`;
      await voiceTurn(turn, call.turns[i - 1], workspace, join(workspace, name));
      turn.audioSrc = `/demo/${name}`;
      files.push(name);
      console.log(`Mixed ${name} (${turn.audioDurationMs} ms)`);
    }
    for (const language of ["hindi", "kannada"] as const) {
      if (selected && !selected.includes(language)) continue;
      if (language === "kannada") {
        report.kannada = await translateReport();
        report.kannadaSource = "sarvam";
      }
      const raw = join(workspace, "report.wav");
      const wet = join(workspace, "report-mix.wav");
      const name = `parent_${language === "hindi" ? "hi" : "kn"}.mp3`;
      await tts(report[language], VOICES[language], raw);
      renderVoice(raw, wet, VOICES[language].semitones);
      const seconds = duration(wet);
      let noteInput = wet;
      if (seconds > 22.2) {
        noteInput = join(workspace, "report-paced.wav");
        ffmpeg(["-i", wet, "-af", `atempo=${Math.min(1.16, seconds / 22).toFixed(5)}`, noteInput]);
      }
      normalise(noteInput, join(workspace, name));
      report[language === "hindi" ? "hindiAudio" : "kannadaAudio"] = `/demo/${name}`;
      files.push(name);
      console.log(`Mixed ${name} (${duration(join(workspace, name)).toFixed(1)} seconds)`);
    }

    if (!selected || selected.includes("busy")) {
      const raw = join(workspace, "busy.wav");
      const wet = join(workspace, "busy-mix.wav");
      const name = "mithu_busy.mp3";
      await tts("मिठू की line busy है, थोड़ी देर में try करो!", VOICES.mithu, raw);
      renderVoice(raw, wet, VOICES.mithu.semitones);
      normalise(wet, join(workspace, name));
      files.push(name);
    }

    await mkdir(destination, { recursive: true });
    for (const name of files) await copyFile(join(workspace, name), join(destination, name));
    await writeFile(callPath, JSON.stringify(call, null, 2) + "\n");
    await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n");
    console.log(`Generated ${files.length} clips from ${characters} TTS characters (${MODEL}).`);
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Voice generation failed.");
  process.exitCode = 1;
});
