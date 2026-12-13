<img src="src/app/icon.svg" width="72" height="72" alt="Mithu the parrot doodle">

# Mithu’s Paper Theatre

A child’s notebook opens into a small paper stage. The child directs a short play of this week’s Class 3 or Class 5 lesson by voice (English, Hindi with English, or Kannada with English) or by touch, and then teaches **Mithu**, a confidently wrong parrot. Parents and teachers see what the child actually did, idea by idea.

## Try it

1. Open the notebook and choose **Guava Shop**. A guava costs ₹13 and Chikki pays with ₹20. Give back ₹7: tap ₹5 and ₹2, or say “give five”, then “now two”. Saying “give nine” and then “take back two” works too; ₹9 is not counted as right.
2. Choose **Teach Mithu** and explain out loud how you checked. With grading off, Mithu asks you to tell someone and records no grade.
3. Choose **Let Mithu try**. A new customer pays ₹20 for a ₹15 guava. Give back ₹5, then **Bow Time**.
4. Open **Grown-ups → Parent voice note** for the receipt: both deals, how much help was used and a dinner question. **Grown-ups → Inside Mithu** explains how it works.

## How it’s built

Speech goes to Sarvam speech-to-text. A local rules-based router turns it into a typed direction, and no AI model is needed. A pure rules engine decides whether the move is legal. The result is recorded as per-idea evidence for the parent and, if the family joins a class, the teacher. Six chapter packs drive the shows, and a validator and simulator check every pack. Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), or open `/inside` in the app for the one-screen version with a live simulation.

## What’s measured

| Evidence type | Result |
| --- | --- |
| Authored test fixtures | 345/345 spoken-direction transcripts routed correctly in five language styles; 23/23 adversarial off-script probes held or acted as expected |
| Synthetic speech clips | 29/30 text-to-speech clips through Sarvam STT (earlier run, before this week’s router changes) |
| Simulations | 4,800 playthroughs of the six packs, 0 dead ends, 0 rule violations |
| Automated tests | 174 unit and route tests; 7 phone-sized browser checks (`npm run demo:check`) |

Details and the full method are in [docs/RISKS-AND-EVALUATION.md](docs/RISKS-AND-EVALUATION.md).

## What’s not proven yet

- **No children have tested Mithu.** Learning, enjoyment and recognition of real children’s speech are unmeasured.
- 116 Hindi and Kannada lines need review by fluent speakers.
- 4 of the 6 shows are drafts awaiting teacher review.
- Explanation grading is off; its accuracy on children’s answers is unknown.

## Privacy

- The child opts in with the mic button, and the **Mic on** sign stays visible during capture. Stop, leaving a page, the family timer and going into the background release the track. A chosen voice session can carry into a new stage with a fresh track. Entering Home Show ends capture before the family stage opens.
- Mithu does not persist raw audio or transcripts. In live mode audio is sent to Sarvam for transcription. If optional model features are enabled, their configured provider can receive transcripts. Review the providers' terms and retention before collecting children's data.
- Each notebook stores an optional nickname, a mark, choices and dated per-idea results in the browser. No account is required. Joining a class is optional and shares that notebook’s mark, nickname and recorded evidence with the teacher. Home Show records and uploads nothing.

## Run it

Neither option needs a `.env` file or any keys.

```sh
docker compose up --build
```

```sh
npm install
npm run dev        # or: npm run build && npm start
```

Open [localhost:3000](http://localhost:3000), pick a notebook mark, and open the book. Under **Grown-ups**, the parent view shows that notebook’s visits and the teacher view can create a class. Families enter the short join code from the parent view. The teacher’s separate access credential stays in the browser where the class was created.

The class SQLite file defaults to `.data/classes.sqlite`. Docker Compose mounts the `class_data` volume and sets `MITHU_CLASS_DB=/data/classes.sqlite`. Without a class code, a child’s notebook works locally.

### Laptop fallback

To demo without the deployed link or venue network, run the production build on a laptop with speech-to-text only:

```sh
npm run fallback              # build, then serve http://localhost:3000
npm run fallback -- --no-build
```

It reads `SARVAM_API_KEY` from `.env` if present and forces model features, Studio and mock replies off. Class data goes to `.data/fallback-classes.sqlite`. With the network off, touch play, Watch and bundled voices keep working. See [docs/deploy.md](docs/deploy.md) for deployment, capacity and verification.

## The six shows

| Show | Chapter (NCERT) | What the child does |
| --- | --- | --- |
| **Guava Shop** | Class 3 Maths · *Maths Mela – Give and Take* | A guava costs ₹13 and Chikki pays with ₹20. The child gives back the right change with ₹1, ₹2 and ₹5 coins, then undoes moves or swaps who runs the shop. |
| **Magic Spoon** | Class 5 EVS · *Water: The Essence of Life* | Put a warm spoon and a cold spoon in the same air. Drops form only on the cold one. The child explains why in their own words. |
| **Talking Toys** | Class 3 English · *Santoor* | Direct two toy actors through a greeting and reply. |
| **Taking Charge of Waste** | Class 3 EVS · *Our Wondrous World* | Sort a peel, paper and a jar into compost, recycling and reuse. |
| **Maps and Locations** | Class 5 Maths · *Maths Mela* | Direct Chikki around a neighbourhood grid using directions and steps. |
| **The Decision of the Panchayat** | Class 5 English · *Santoor* | Hear both sides of an original neighbourhood dispute, make a decision and give a reason. |

Each show has these modes: **Just watch**, **I’ll do it**, **Free play**, **Help me** and **Why?**. **Stop / Bas** ends the show at any time. At **Bow Time** the child can prepare a Home Show. Guava Shop and Magic Spoon also offer props for the **Prop Box**.

Open the cover to play with a local notebook right away. The featured show follows the notebook’s class. **More shows** opens the full catalogue, and the **Notebooks** button on the cover manages marks and profiles.

After Teach Mithu, **Let Mithu try** opens a second problem. Guava Shop starts with a new price. Magic Spoon asks for a prediction about two empty cups before revealing the result. Both use the original rule engines and work with touch and bundled character audio.

## How voice works

- **Without keys:** the shows, Help me, notebook history, parent voice notes and Home Show use bundled assets. Touch works throughout. The offline mic has a best-effort stop detector and can use an installed on-device language pack where supported.
- **With a Sarvam key:** live mic turns go to Sarvam speech-to-text and the local router handles spoken directions. Some scenes also offer two-choice clarification. Model routing and explanation checks are separate opt-in features for reviewed providers. A submitted explanation has an eight-second budget. An unavailable check is recorded as “couldn’t judge” only when an explanation was submitted.

## Environment variables (optional)

Copy `.env.example` to `.env` to turn on live voice.

| Variable | Purpose |
| --- | --- |
| `SARVAM_API_KEY` | Speech-to-text (and `npm run voices`). |
| `LLM_API_KEY`, `LLM_PROVIDER` | `gemini` (default), `anthropic` or `openai`. `LLM_MODEL` overrides the default model. |
| `MAX_SESSIONS_PER_DAY` | Live scene starts allowed per UTC day across the server process (default 240). |
| `MOCK_LIVE=1` | Canned replies for local development and tests. Production ignores this setting. |
| `MITHU_ENABLE_MODEL_ROUTING` and `MITHU_ENABLE_MODEL_GRADING` | Separate optional features. Both are off by default. The theatre does not accept the Gemini Developer API. |
| `STUDIO_ENABLED=1` | Enables `/studio` and its API in a production build. Set only on an internal deployment. |

Real microphone access needs HTTPS or localhost. Rate limits are kept in memory, so run a single replica. See the [deployment guide](docs/deploy.md) for the container, SQLite volume and phone smoke test.

## Development

```sh
npm run lint && npm run typecheck && npm test && npm run build
npm run demo:check                                                        # Production build, 390 × 844: demo path, off-script speech, failures, network off
npm run packs:validate && npm run packs:simulate
node scripts/screenshots.mjs http://localhost:3000                       # Playwright phone checks
node scripts/screenshots-phase5.mjs http://localhost:3000               # Start the server with MOCK_LIVE=1
node scripts/screenshots-phase6.mjs http://localhost:3000               # Six-show phone checks with MOCK_LIVE=1
node scripts/screenshots-phase2-finale.mjs http://localhost:3000          # Phone flow and screenshots, with speech configured and grading off
npm run eval:voice                                                        # Add -- --audio for real Sarvam STT
npm run eval:explain                                                      # About 13 minutes at default pacing
npm run eval:explain -- --core-only                                         # Core set only when tuning the prompt
npm run voices -- --only=five,leak,market                               # regenerate a few clips (needs SARVAM_API_KEY)
```

## Chapter packs

The six shows load scripted moves, voice references and report text from `content/packs`. Each notebook’s class appears first on Show Cards. The headless recipes also run in the pack validator and simulator.

Open `/studio` in development to pick a chapter and recipe, draft its dialogue, edit the pack, and preview it on the stage. The Validate and Simulate actions run the same checks as the CLI. Export writes a new pack under `content/packs/<id>/` in a writable source checkout. Existing pack IDs can be downloaded for manual review.

```sh
npm run packs:validate
npm run packs:simulate
```

See the [engine and authoring guide](docs/engine.md) and the [NCERT chapter shortlist](docs/chapter-shortlist.md).

## Known limitations

- The four new chapter packs are drafts awaiting teacher review and child testing. Hindi and Kannada dialogue drafts need fluent review. Parent voice notes are available in English, Hindi and Kannada.
- Explanation grading requires separate enablement for a reviewed provider. The [evaluation report](docs/explain-eval.md) reports agreement on agent-written test explanations.
- The on-device “bas” detector compares sounds against a few recorded samples. It can miss real children’s voices, so the Stop button is always on screen. With live voice on, “bas” also goes through speech-to-text.
- The voices are AI-generated (Sarvam Bulbul). Recognition of real children’s speech in noisy homes is still being validated.
- The earlier water-cycle call is no longer linked from the app. Its samples remain at `/parent?sample=1` and `/teacher?sample=1`.

## Credits

All illustrations are hand-built SVG. Fonts are self-hosted under the SIL Open Font License 1.1: [Kalam](src/app/fonts/Kalam-OFL.txt) by Indian Type Foundry · [Mukta](src/app/fonts/Mukta-OFL.txt) · [Courier Prime](src/app/fonts/CourierPrime-OFL.txt) · [Noto Sans Kannada](src/app/fonts/NotoSansKannada-OFL.txt).
