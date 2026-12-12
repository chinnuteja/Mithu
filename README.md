<img src="src/app/icon.svg" width="72" height="72" alt="Mithu the parrot doodle">

# Mithu’s Paper Theatre

A small paper theatre on a phone where a child plays out this week’s school chapter with three friends: **Mithu** the parrot, **Chikki** the mouse and **Tinku** the tin (Tinku never talks, he only makes sounds). The child can just watch the show, run it themselves by tapping props or speaking, play freely, or ask for help. Mithu has memorised the textbook but understands nothing, so if the child only says the book line he parrots it back and asks them to show it on stage. Afterwards a parent gets a short voice note in Hindi or Kannada, and a teacher sees what the child did.

## The two shows

| Show | Chapter (NCERT) | What the child does |
| --- | --- | --- |
| **Guava Shop** | Class 3 Maths · *Maths Mela – Give and Take* | A guava costs ₹13 and Chikki pays with ₹20. The child gives back the right change with ₹1, ₹2 and ₹5 coins, then undoes moves or swaps who runs the shop. |
| **Magic Spoon** | Class 5 EVS · *Water: The Essence of Life* | Put a warm spoon and a cold spoon in the same air. Drops form only on the cold one. The child explains why in their own words. |

Each show has these modes: **Just watch**, **I’ll do it**, **Free play**, **Help me** and **Why?**. **Stop / Bas** ends the show at any time. At **Bow Time** the child picks a prop for their **Prop Box**.

## How voice works

- **Without keys:** the shows, Help me, notebook history, parent voice notes and Home Show use bundled assets. Touch works throughout. The offline mic has a best-effort stop detector and can use an installed on-device language pack where supported.
- **With keys:** live mic turns go to Sarvam speech-to-text. The local router handles recognised directions, and the configured model handles ambiguous directions and explanation checks. If the model cannot grade an explanation, the notebook records “couldn’t judge”. Explanation requests are paced per provider and model. A busy provider can be retried while the child is free to keep playing or stop.

## Privacy

- The child opts in with the mic button, and the **Mic on** sign stays visible during capture. Stop, leaving a page, the family timer and going into the background release the track. A chosen voice session can carry into a new stage with a fresh track. Entering Home Show ends capture before the family stage opens.
- Child audio is never stored. In live mode each turn is sent to Sarvam to be transcribed, then discarded. Transcripts are not logged.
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

## Environment variables (optional)

Copy `.env.example` to `.env` to turn on live voice.

| Variable | Purpose |
| --- | --- |
| `SARVAM_API_KEY` | Speech-to-text (and `npm run voices`). |
| `LLM_API_KEY`, `LLM_PROVIDER` | `gemini` (default), `anthropic` or `openai`. `LLM_MODEL` overrides the default model. |
| `MAX_SESSIONS_PER_DAY` | Number of live starts allowed per day across the server process (default 50). Every live theatre scene start counts. |
| `MOCK_LIVE=1` | Canned live replies for local testing without keys. |

Real microphone access needs HTTPS or localhost. Rate limits are kept in memory, so run a single replica.

## Development

```sh
npm run lint && npm run typecheck && npm test && npm run build
node scripts/screenshots.mjs http://localhost:3000                       # Playwright phone checks
node scripts/screenshots-phase5.mjs http://localhost:3000               # Start the server with MOCK_LIVE=1
npm run eval:voice                                                        # Add -- --audio for real Sarvam STT
npm run eval:explain                                                      # About 7 minutes at default pacing
npm run eval:explain -- --core-only                                         # Core set only when tuning the prompt
npm run voices -- --only=five,leak,market                               # regenerate a few clips (needs SARVAM_API_KEY)
```

## Chapter packs

Guava Shop and Magic Spoon load their scripted moves, voice references and report text from `content/packs`. The headless recipes also run in the pack validator and simulator.

```sh
npm run packs:validate
npm run packs:simulate
```

See the [engine and authoring guide](docs/engine.md) and the [NCERT chapter shortlist](docs/chapter-shortlist.md).

## Known limitations

- There are two shows and two chapters. Parent voice notes are available in English, Hindi and Kannada.
- Explanation grading requires live credentials. The [evaluation report](docs/explain-eval.md) records the provider quota limits encountered during verification.
- The on-device “bas” detector compares sounds against a few recorded samples. It can miss real children’s voices, so the Stop button is always on screen. With live voice on, “bas” also goes through speech-to-text.
- The voices are AI-generated (Sarvam Bulbul). Recognition of real children’s speech in noisy homes is still being validated.
- The earlier water-cycle call is no longer linked from the app. Its samples remain at `/parent?sample=1` and `/teacher?sample=1`.

## Credits

All illustrations are hand-built SVG. Fonts are self-hosted under the SIL Open Font License 1.1: [Kalam](src/app/fonts/Kalam-OFL.txt) by Indian Type Foundry · [Mukta](src/app/fonts/Mukta-OFL.txt) · [Courier Prime](src/app/fonts/CourierPrime-OFL.txt) · [Noto Sans Kannada](src/app/fonts/NotoSansKannada-OFL.txt).
