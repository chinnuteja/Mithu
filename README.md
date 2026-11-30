<img src="assets/icon.svg" width="64" height="64" alt="">

# Mithu 🦜

**Your child teaches. Mithu learns.**

A 5-minute voice homework call for Indian kids. Mithu is a parrot who memorised the textbook but understands nothing, so the child has to teach him in their own words. If the child only recites the textbook, Mithu parrots it back and asks *"par iska matlab kya hai?"*. Each idea the child truly explains turns one of Mithu's grey feathers colourful.

## Run it (judges)

```bash
docker compose up --build
```

Open <http://localhost:3000>. The phone is already ringing: press **Answer** to watch a real 90-second homework session.

- No `.env` and no API keys needed. Works offline once loaded.
- Sound is generated in the browser (WebAudio) and starts after your first click.
- During the call: **Space** pauses, **1.5x** speeds up, **Skip to the clever bit** jumps to the rote-answer moment.

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # timeline engine tests (vitest)
npm run lint
npm run typecheck
npm run build
```

## How it is built

- Next.js (App Router, standalone output), TypeScript, Tailwind CSS v4, framer-motion. No UI kits, no image or audio files: Mithu, the feathers and the phone are drawn in SVG/CSS, every sound is synthesised.
- `src/data/demoCall.json` is the scripted call. Each turn has `durationMs`, and an optional `audioSrc`: drop recorded audio in `public/` and point a turn at it; the engine uses the real audio length with no code changes.
- `src/lib/timeline.ts` is a pure function from *elapsed time* to everything on screen (current line, Mithu's mood, feathers, judge notes), so seek, restart and hang-up are always consistent. `src/lib/useCallTimeline.ts` wraps it with a pure reducer and a `requestAnimationFrame` clock.
- `.env.example` lists the keys for the upcoming live-voice build (`SARVAM_API_KEY`, `LLM_PROVIDER`, `LLM_API_KEY`). Nothing uses them yet except the "Live voice" chip.

Visual patterns inspired by the Gond art tradition of central India.

Yatra One and Mukta are self-hosted under the SIL Open Font License 1.1. See [Yatra One’s license](src/app/fonts/YatraOne-OFL.txt) and [Mukta’s license](src/app/fonts/Mukta-OFL.txt).
