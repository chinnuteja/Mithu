<img src="assets/icon.svg" width="64" height="64" alt="">

# Mithu

**Your child teaches. Mithu learns.**

A 5-minute voice homework call for Indian kids. Mithu is a parrot who memorised the textbook but understands nothing, so the child has to teach him in their own words. If the child only recites the textbook, Mithu parrots it back and asks *"par iska matlab kya hai?"*. Mithu lives in the child's notebook: each idea the child truly explains gets drawn on the page as a water-cycle diagram, labelled in the child's own words. Ideas not yet explained stay dotted.

## Run it (judges)

```bash
docker compose up --build
```

Open <http://localhost:3000>. The phone on the desk is already ringing: press **Answer** to watch a real 90-second homework session.

- No `.env` and no API keys needed. Works offline once loaded.
- Sound is generated in the browser (WebAudio) and starts after your first click.
- During the call: **Space** pauses, **1.5x** speeds up, **Skip to the clever bit** jumps to the rote-answer moment, and the wooden ruler is the seek bar (click it, or use the arrow keys).

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # timeline + notebook-scene tests (vitest)
npm run lint
npm run typecheck
npm run build
```

## How it is built

- Next.js (App Router, standalone output), TypeScript, Tailwind CSS v4, framer-motion. No UI kits, no image or audio files, no emoji: every sound is synthesised with WebAudio.
- `src/data/demoCall.json` is the scripted call. Each turn has `durationMs`, and an optional `audioSrc`: drop recorded audio in `public/` and point a turn at it; the engine uses the real audio length with no code changes.
- `src/lib/timeline.ts` is a pure function from *elapsed time* to everything on screen (current line, Mithu's mood, feathers, judge notes), so seek, restart and hang-up are always consistent. `src/lib/useCallTimeline.ts` wraps it with a pure reducer and a `requestAnimationFrame` clock.
- `src/lib/scene.ts` does the same for the notebook: the taped textbook strip, the रट्टा! stamp, the ink blot, the what-if scribble, the chai glass and how far each idea has been drawn are all derived from elapsed time and the `sceneEffects` / `ideas[].childLabel` fields in `demoCall.json`.
- `node scripts/screenshots.mjs [baseUrl] [outDir]` saves review screenshots with Playwright (see the comment at the top of the script).
- `.env.example` lists the keys for the upcoming live-voice build (`SARVAM_API_KEY`, `LLM_PROVIDER`, `LLM_API_KEY`). Nothing uses them yet except the "Live voice" chip.

## Credits

All illustrations (Mithu, the notebook, the diagram, the desk objects, stamps and stickers) are hand-built in SVG and CSS for this project. No stock art, no copied artwork.

Fonts, self-hosted under the SIL Open Font License 1.1:

- [Kalam](src/app/fonts/Kalam-OFL.txt) by the Indian Type Foundry: all handwriting (Latin and Devanagari)
- [Mukta](src/app/fonts/Mukta-OFL.txt): small UI text and English translations
- [Courier Prime](src/app/fonts/CourierPrime-OFL.txt): the printed textbook strip
