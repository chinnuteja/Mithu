# How Mithu is built

Mithu is a Next.js app (TypeScript, React 19) with a small Node server. The child's phone does almost everything. The server only turns speech into text, admits voice requests, and optionally keeps a class register in SQLite. Mentors can see the same story on the [/inside](../src/app/inside/page.tsx) page.

```mermaid
flowchart LR
  subgraph Phone["Child's phone (browser)"]
    Mic["Mic button<br/>TheatreMic"] -->|16 kHz WAV per turn| Net
    Mic -. no server voice .-> Device["On-device speech<br/>(where available)<br/>+ “bas” keyword ear"]
    Tap["Touch on props"] --> Engine
    Router["Local router<br/>routeLocal"] --> Engine["Rules engine<br/>(pure recipe)"]
    Device --> Router
    Engine --> Stage["Stage, captions,<br/>bundled voices"]
    Engine --> Evidence["Evidence per idea<br/>alone · with help · watched"]
    Evidence --> Notebook[("Notebook<br/>localStorage")]
    Notebook --> Parent["Parent receipt<br/>/parent"]
  end
  subgraph Server["Next.js server (one instance)"]
    Net["/api/theatre<br/>origin check · token · rate limits"] --> STT["Sarvam<br/>speech-to-text"]
    STT --> Understand["understand()<br/>local router first"]
    Understand -. optional, off by default,<br/>never Gemini .-> LLM["Reviewed model<br/>(Anthropic / OpenAI)"]
    Classes["/api/classes"] --> DB[("SQLite<br/>MITHU_CLASS_DB")]
  end
  Understand -->|typed cue or two choices| Router
  Notebook -. only if the family joins a class .-> Classes
  DB --> Teacher["Teacher register<br/>/teacher"]
  Packs[("Chapter packs<br/>content/packs/*.json")] --> Engine
  Packs --> Check["Validator + simulator<br/>src/packs/check.ts"]
```

## Voice pipeline

1. **Capture.** The mic opens only when the child taps it, and only on a stage. `TheatreMic` resamples to 16 kHz and cuts a turn after 560 ms of silence. Stop, leaving the page, the family timer, backgrounding and Home Show all end the track through one cleanup (`stage.endStage`).
2. **Transport.** Each scene first asks `/api/theatre` for a scene token (a *start*). Each turn is then posted with that token. The server rejects cross-site requests, oversize bodies and unknown scenes, and applies per-IP, per-server, per-scene and daily limits (`src/lib/live/server.ts`).
3. **Speech-to-text.** Sarvam transcribes the clip, with the cast names and the show's voice hints as key terms. A direction has a 4-second budget end to end.
4. **Interpretation.** `understand()` always runs the shared local router (`src/lib/voice/router.ts`) first. A spoken stop wins over everything. Negations (“don't give five”), corrections (“five, no, two”), questions, decimals, negative numbers and unsupported phrasing are held or turned into a two-choice repair. Clear commands become a typed cue such as `{action:"give",amount:5}`. Only if model routing is switched on, the router is unsure and no guard applies, a reviewed model may classify the direction; its answer is checked against the allowed actions. The same router runs on the device when the browser offers local recognition, so phone and server decide the same way.
5. **Stage.** The cue goes to the show, which applies it through the rules engine. A blocked move gets a spoken reason and nothing changes. Replies that arrive after Stop, navigation or a newer turn are dropped.

Every turn is noted in an in-memory journal (**Grown-ups → How Mithu heard you**): source, layer, action, what changed and timings. It holds no words or audio and is cleared when the panel closes.

## Recipe engines

`src/engine` holds eight pure state machines: Shop, Experiment, Builder, Sorter, Clock, Journey, Story and Judge. Each takes a validated configuration, accepts a typed action and returns either a new state with evidence events or the same state with the reason it was blocked. Each also provides a goal check, invariants, a deterministic variant picker and a reference solution. Watch replays authored moves through the same recipe the child uses, so a demonstration can never do something the child couldn't.

Guava Shop applies a whole spoken instruction at once (`applyShopInstruction`): “give nine” is planned and checked as one move, animated as coins, and credited only for the final state. Passing ₹7 on the way to ₹9 is not success.

## Chapter packs

A pack (`content/packs/<id>/pack.json`, schema in `src/packs/schema.ts`) holds the chapter identity and NCERT link, three to five ideas with proof sequences, authored misconceptions, Watch and Help beats, captions and recorded audio in English, Hindi and Kannada, voice hints, report text and the recipe configuration. Lines that need fluent review carry `review: "needs fluent review"`. The four newer chapter packs carry a draft `status` and their show cards read “Draft preview”. The app loads all six through `src/packs/library.ts`.

## Validator and simulator

`src/packs/check.ts` is used by `npm run packs:validate`, `npm run packs:simulate`, the internal Studio and `/inside`.

- **Validate** parses each pack, checks language coverage and asset references, and replays the proof for every idea, every misconception and the Watch and Help sequences.
- **Simulate** plays 200 seeds per pack with four player types (correct, confused, careless and random), checks invariants after every move, detects loops, then tries to reach the goal by the reference route. A dead end or invariant violation fails the run. Six packs give 4,800 runs.

These are mechanical checks. They show the rules are consistent, not that a chapter teaches well.

## Evidence model

For each idea in a visit, Mithu records how the action was done: **alone**, **with help** (a hint or a shown answer made it assisted) or **watched**. Separately, an explanation is **said**, **not yet** or **couldn't judge**, and only if one was actually submitted for checking. A skipped or ungraded explanation stays empty. Local visits may also carry a receipt (the two Guava Shop deals, or the cup prediction) for the parent. A class receives dated per-idea rows without the receipt.

## Privacy rules in the code

- No raw audio or transcripts are saved. Audio goes to Sarvam only in live mode, one turn at a time.
- A notebook (mark, optional nickname, visits) lives in `localStorage` under `mithu.notebook.<id>.*`. No account is needed.
- Joining a class is optional. Earlier visits are shared only if the family ticks **Include earlier visits**. **Leave class** stops uploads at once and deletes the school copy when online. A teacher can remove a notebook. Class and family secrets are stored as SHA-256 hashes.
- Studio is off in production unless `STUDIO_ENABLED=1`. The legacy `/api/turn` call is off in production.

## Provider layer

`src/lib/live/config.ts` turns environment variables into three separate capabilities:

| Capability | Needs | Default |
| --- | --- | --- |
| Transcription | `SARVAM_API_KEY` | on when the key is set |
| Model routing | a key, a non-Gemini provider, `MITHU_ENABLE_MODEL_ROUTING=1` | off |
| Explanation grading | a key, a non-Gemini provider, `MITHU_ENABLE_MODEL_GRADING=1` | off |

The Gemini Developer API is never allowed in the theatre, because its terms exclude services likely to be used by under-18s. `MOCK_LIVE` works only outside production. `src/lib/live/providers.ts` makes the HTTP calls with timeouts and aborts. Keys never reach the browser. `/api/status` reports the capabilities without secrets.

## Fallbacks

| Situation | What happens |
| --- | --- |
| No keys | Touch, Watch, Help, bundled voices, notebooks and parent receipts work. The mic uses on-device recognition where the browser supports it, plus a small “bas” detector. |
| Speech-to-text fails or times out | “I didn't hear that”; the mic stays open. After two misses, tap choices and Help appear. Nothing moves. |
| Rate limit (429) | “Voice busy. Tap a prop or retry.” The mic is released. |
| Scene expired (410) | The mic closes. A new token is requested only when the child reopens it. Speech is never replayed. |
| Request lost | “Voice offline.” The mic is released; touch continues. |
| Grading off | Teach asks the child to explain to someone out loud with the mic off; nothing is recorded as an explanation. |
| Venue network down | `npm run fallback` serves the production build from a laptop (see [deploy.md](deploy.md)). |

`npm run demo:check` exercises these paths in a phone-sized browser.
