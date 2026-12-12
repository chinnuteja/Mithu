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

- **Without keys (default):** the shows use bundled voice clips. The mic is optional. When it is on, it only listens for the word “bas” or “stop”, and this check runs in the browser.
- **With keys (live voice):** grown-ups can turn on live voice in the **Grown-ups** panel. Each mic turn goes to Sarvam speech-to-text. Simple directions such as “give five”, “cold spoon” or “bas” are understood with local rules. An LLM is only used to confirm a spoken coin direction.

## Privacy

- The mic opens only during a show, after the child taps the mic button, and only while that button shows **Mic on**. The mic turns off when the child taps Stop or says “bas”, at Bow Time, when the family time limit runs out, when going back to Show Cards, when changing page, and when the app goes into the background.
- Child audio is never stored. In live mode each turn is sent to Sarvam to be transcribed, then discarded. Transcripts are not logged.
- The browser’s local storage keeps only the Prop Box, the next shopkeeper and a summary of the last show (which scene, which mode, and whether coins were moved). There are no accounts.

## Run it

Neither option needs a `.env` file or any keys.

```sh
docker compose up --build
```

```sh
npm install
npm run dev        # or: npm run build && npm start
```

Open [localhost:3000](http://localhost:3000), tap the book, and pick a show. Parent and teacher views are under **Grown-ups**.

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
node scripts/screenshots.mjs http://localhost:3000 docs/screens/phase1   # Playwright phone checks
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

- There are two shows and two chapters. The parent note covers Hindi and Kannada.
- The teacher view does not assess spoken explanations yet. For example, “Explain condensation” shows **Not checked yet**.
- The on-device “bas” detector compares sounds against a few recorded samples. It can miss real children’s voices, so the Stop button is always on screen. With live voice on, “bas” also goes through speech-to-text.
- The scene art is wide, so on phones the stage has empty backdrop above it. The art will be redrawn in a later phase.
- The voices are AI-generated (Sarvam Bulbul). Recognition of real children’s speech in noisy homes is still being validated.
- The earlier water-cycle call is no longer linked from the app. Its samples remain at `/parent?sample=1` and `/teacher?sample=1`.

## Credits

All illustrations are hand-built SVG. Fonts are self-hosted under the SIL Open Font License 1.1: [Kalam](src/app/fonts/Kalam-OFL.txt) by Indian Type Foundry · [Mukta](src/app/fonts/Mukta-OFL.txt) · [Courier Prime](src/app/fonts/CourierPrime-OFL.txt) · [Noto Sans Kannada](src/app/fonts/NotoSansKannada-OFL.txt).
