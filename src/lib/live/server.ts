import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { IDEA_IDS } from "../scene";
import { liveConfig, type LiveConfig } from "./config";
import { mockReply, mockTranscript } from "./mock";
import { MITHU_PROMPT } from "./mithuPrompt";
import { LIVE_TIMEOUT_MS, MAX_CALL_MS, replySchema, type LiveReport, type LiveTurn } from "./protocol";
import { llm, transcribe, tts, ProviderError } from "./providers";
import { buildReport } from "./report";
import { needsModel, newSession, transition, type SessionState, type TurnIntent } from "./session";
import { durationOfWav, MAX_WAV_BYTES } from "./wav";

const RETAIN_MS = 30 * 60_000;
/** Longest family time limit (5 min) plus slack for Bow Time. */
const SCENE_MS = 10 * 60_000;
const MAX_BODY_BYTES = MAX_WAV_BYTES + 20_000;
type Entry = { id: string; started: number; state: SessionState; busy: boolean; report?: LiveReport | "pending" | "failed" };
type Memory = {
  sessions: Map<string, Entry>;
  ips: Map<string, { until: number; turns: number; starts: number }>;
  /** Live theatre scenes: token → expiry. Each one was admitted as a start. */
  scenes?: Map<string, number>;
  minute?: {until:number; requests:number; starts:number};
  day: number;
  daily: number;
};

const runtime = globalThis as typeof globalThis & { mithuLiveMemory?: Memory };
const memory: Memory = runtime.mithuLiveMemory ??= { sessions: new Map(), ips: new Map(), day: 0, daily: 0 };
const header = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

function send(payload: object, status = 200) {
  return NextResponse.json(payload, { status, headers: header });
}

function available(config: LiveConfig) {
  return config.mock;
}

// The venue can put dozens of adults behind a single IP. Keep both shared and per-scene limits.
const ipRequestsPerMinute=360, ipStartsPerMinute=80;
const totalRequestsPerMinute=600, totalStartsPerMinute=120;
const sceneRequestsPerMinute=24;
const sceneTraffic=new Map<string,{until:number;requests:number}>();

export function admit(request: Request, start: boolean, config: LiveConfig, now: number) {
  for (const [id, entry] of memory.sessions) if (now - entry.started > RETAIN_MS) memory.sessions.delete(id);
  for (const [ip, bucket] of memory.ips) if (bucket.until <= now) memory.ips.delete(ip);
  for (const [token, until] of memory.scenes ??= new Map()) if (until <= now) { memory.scenes.delete(token); sceneTraffic.delete(token); }
  const day = Math.floor(now / 86_400_000);
  if (day !== memory.day) { memory.day = day; memory.daily = 0; }
  // Use the closest forwarded hop. In production the trusted proxy must
  // overwrite the inbound forwarding header. The daily cap is also global.
  const ip = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim().slice(0, 80) || "local";
  const bucket = memory.ips.get(ip) ?? { until: now + 60_000, turns: 0, starts: 0 };
  if(!memory.minute||memory.minute.until<=now)memory.minute={until:now+60_000,requests:0,starts:0};
  const minute=memory.minute;
  if(bucket.turns>=ipRequestsPerMinute||minute.requests>=totalRequestsPerMinute)return false;
  if(start&&(bucket.starts>=ipStartsPerMinute||minute.starts>=totalStartsPerMinute||memory.daily>=config.dailyLimit))return false;
  bucket.turns++;minute.requests++;
  if(start){bucket.starts++;minute.starts++;memory.daily++;}
  memory.ips.set(ip, bucket);
  return true;
}

/** A theatre scene start counts toward MAX_SESSIONS_PER_DAY, the same as a legacy call start. */
export function startTheatreScene(request: Request, config: LiveConfig, now: number): string | null {
  if (!admit(request, true, config, now)) return null;
  const token = randomUUID();
  (memory.scenes ??= new Map()).set(token, now + SCENE_MS);
  return token;
}

export function theatreSceneOpen(token: unknown, now: number) {
  const until = typeof token === "string" ? memory.scenes?.get(token) : undefined;
  return until !== undefined && until > now;
}

export function admitTheatreTurn(request:Request,token:string,config:LiveConfig,now:number){
  const previous=sceneTraffic.get(token);
  const quota=previous&&previous.until>now?previous:{until:now+60_000,requests:0};
  if(quota.requests>=sceneRequestsPerMinute||!admit(request,false,config,now))return false;
  quota.requests++;
  sceneTraffic.set(token,quota);
  return true;
}

/** Test helper: forget all admissions. */
export function resetLiveMemory() {
  memory.sessions.clear(); memory.ips.clear(); memory.scenes?.clear(); sceneTraffic.clear(); memory.minute=undefined; memory.day = 0; memory.daily = 0;
}

const fields = z.object({
  action: z.enum(["start", "audio", "empty", "finish"]),
  id: z.uuid().optional(),
  revision: z.coerce.number().int().nonnegative().max(26).optional(),
});

export async function boundedForm(request: Request): Promise<FormData | null> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES || !request.body) return null;
  const reader = request.body.getReader();
  const chunks: BlobPart[] = [];
  let total = 0;
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      total += next.value.byteLength;
      if (total > MAX_BODY_BYTES) { await reader.cancel(); return null; }
      chunks.push(Uint8Array.from(next.value));
    }
    const type = request.headers.get("content-type") ?? "";
    if (!type.startsWith("multipart/form-data;")) return null;
    return await new Response(new Blob(chunks), { headers: { "Content-Type": type } }).formData();
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function startReport(entry: Entry, config: LiveConfig) {
  if (entry.report) return;
  entry.report = "pending";
  void buildReport(config, entry.state).then(
    (report) => { entry.report = report; },
    () => { entry.report = "failed"; },
  );
}

export async function handleTurn(request: Request) {
  const config = liveConfig();
  if (!available(config)) return send({ error: "unavailable" }, 503);
  // Never accept browser requests sent from another site's origin.
  const origin = request.headers.get("origin");
  const originUrl = origin ? URL.parse(origin) : null;
  if (request.headers.get("sec-fetch-site") === "cross-site"
    || (origin && originUrl?.host !== (request.headers.get("host") || new URL(request.url).host))) {
    return send({ error: "bad-request" }, 403);
  }
  const data = await boundedForm(request);
  const parsed = fields.safeParse(Object.fromEntries([
    ["action", data?.get("action")],
    ["id", data?.get("id") ?? undefined],
    ["revision", data?.get("revision") ?? undefined],
  ]));
  if (!data || !parsed.success) return send({ error: "bad-request" }, 400);
  const { action, id, revision } = parsed.data;
  const media = data.get("wav");
  let wav: Blob | undefined;
  if (action === "audio" && (media !== null || !config.mock)) {
    if (!(media instanceof Blob) || !durationOfWav(await media.arrayBuffer())) return send({ error: "bad-audio" }, 400);
    wav = media;
  }

  const now = Date.now();
  if (!admit(request, action === "start", config, now)) return send({ error: "limit" }, 429);
  const entry: Entry | undefined = action === "start" ? { id: randomUUID(), started: now, state: newSession(), busy: false } : memory.sessions.get(id ?? "");
  if (!entry || entry.state.ended) return send({ error: "ended" }, 410);
  if (action !== "start" && (entry.busy || revision !== entry.state.revision)) return send({ error: "conflict" }, 409);

  entry.busy = true;
  const signal = AbortSignal.any([AbortSignal.timeout(LIVE_TIMEOUT_MS), request.signal]);
  const start = performance.now();
  const latency = { stt: 0, llm: 0, tts: 0 };
  async function measured<T>(stage: keyof typeof latency, run: () => Promise<T>) {
    const began = performance.now();
    try { return await run(); } finally { latency[stage] = Math.round(performance.now() - began); }
  }
  let stage = "turn";
  try {
    let intent: TurnIntent = now - entry.started >= MAX_CALL_MS ? "finish" : action;
    let transcript = "";
    if (intent === "audio") {
      stage = "stt";
      transcript = config.mock ? mockTranscript(entry.state) : await measured("stt", () => transcribe(config, wav!, signal));
    }
    stage = "llm";
    const suggestion = needsModel(intent, transcript)
      ? config.mock ? mockReply(transcript) : await measured("llm", () => llm(config, MITHU_PROMPT, {
          transcript, earned: entry.state.ideas.map(({ id }) => id), currentIdea: entry.state.askedIdea,
          activeWhatIf: entry.state.whatIf, askedWhatIf: entry.state.whatIfSeen,
          stillToCover: IDEA_IDS.filter((idea) => !entry.state.ideas.some(({ id }) => id === idea)),
        }, replySchema, signal))
      : undefined;

    if (Date.now() - entry.started >= MAX_CALL_MS) intent = "finish";
    const outcome = transition(entry.state, intent, transcript, suggestion);
    stage = "tts";
    const audio = config.mock ? undefined : await measured("tts", () => tts(config, outcome.response.say, signal));
    entry.state = outcome.state;
    memory.sessions.set(entry.id, entry);
    if (entry.state.ended) startReport(entry, config);
    const payload: LiveTurn = {
      id: entry.id, revision: entry.state.revision, transcript, reply: outcome.response, audio,
      askedIdea: entry.state.askedIdea, eraseWhatIf: outcome.erase,
      result: { explained: entry.state.ideas, unheard: entry.state.unheard, roteCount: entry.state.roteCount,
        noisyCount: entry.state.noisyCount, whatIfSeen: entry.state.whatIfSeen },
    };
    return send(payload);
  } catch (error) {
    // Do not serialize upstream error bodies, transcripts or audio.
    console.warn("[mithu:provider]", { stage, status: error instanceof ProviderError ? error.status : undefined, timeout: signal.aborted });
    entry.state = { ...entry.state, ended: true };
    return send({ error: "busy" }, 503);
  } finally {
    entry.busy = false;
    console.info("[mithu:turn]", { ...latency, total: Math.round(performance.now() - start) });
  }
}

export function handleReport(request: Request) {
  const id = request.headers.get("authorization")?.replace(/^Bearer /, "");
  const entry = id ? memory.sessions.get(id) : undefined;
  if (!entry || !entry.state.ended || Date.now() - entry.started > RETAIN_MS) return send({ status: "unavailable" }, 404);
  if (!entry.report || entry.report === "failed") return send({ status: "unavailable" }, 503);
  return entry.report === "pending" ? send({ status: "pending" }, 202) : send({ status: "ready", report: entry.report });
}
