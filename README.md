<img src="assets/icon.svg" width="64" height="64" alt="">

# Mithu

**Your child teaches. Mithu learns.**

A 5-minute voice homework call for Indian kids. Mithu is a parrot who memorised the textbook but understands nothing, so the child has to teach him in their own words. If the child only recites the textbook, Mithu parrots it back and asks *"par iska matlab kya hai?"*. Mithu lives in the child's notebook: each idea the child truly explains gets drawn on the page as a water-cycle diagram, labelled in the child's own words. Ideas not yet explained stay dotted.

## Run it (judges)

```bash
docker compose up --build
```

Open <http://localhost:3000>. The phone on the desk is already ringing. Press **Answer** to hear Meena teach Mithu, then follow the notebook to Papa's voice note and the teacher's register.

- No `.env` and no API keys needed. Works offline once loaded.
- AI-generated demo voices are bundled in `public/demo/`. The ringtone and notebook effects use WebAudio and start after your first click. Captions work with or without the MP3s.
- During the call: **Space** pauses, **1.5x** speeds up, **Skip to the clever bit** jumps to the rote-answer moment, and the wooden ruler is the seek bar (click it, or use the arrow keys).

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # timeline, notebook-scene and journey tests (Vitest)
npm run lint
npm run typecheck
npm run build
```

## How it is built

- Next.js (App Router, standalone output), TypeScript, Tailwind CSS v4 and Framer Motion. The desk and notebook illustrations are SVG and CSS.
- `src/data/demoCall.json` carries the script, reviewable `ttsText` and audio paths. The player uses MP3 metadata where available, with the scripted durations as a caption fallback.
- `src/lib/timeline.ts` is a pure function from *elapsed time* to everything on screen (current line, Mithu's mood, feathers, judge notes), so seek, restart and hang-up are always consistent. `src/lib/useCallTimeline.ts` wraps it with a pure reducer and a `requestAnimationFrame` clock.
- `src/lib/scene.ts` does the same for the notebook: the taped textbook strip, the रट्टा! stamp, the ink blot, the what-if scribble, the chai glass and how far each idea has been drawn are all derived from elapsed time and the `sceneEffects` / `ideas[].childLabel` fields in `demoCall.json`.
- `node scripts/screenshots.mjs [baseUrl] [outDir]` saves review screenshots with Playwright (see the comment at the top of the script).
- The demo saves Meena's result and the visited journey steps in browser storage. Direct visits to `/parent` and `/teacher` use the completed demo. A shorter call gets a matching transcript and register row.

## Regenerate the demo voices

Run `npm run voices` locally with `SARVAM_API_KEY` in the environment. Node 24 runs the script directly and the `ffmpeg-static` development dependency supplies the encoder. Generation is separate from Docker and builds. Commit the MP3s with the generated script data so playback works offline.

The generator uses Sarvam's [transliteration](https://docs.sarvam.ai/api-reference/text/transliterate-text), [translation](https://docs.sarvam.ai/api-reference/text/translate-text) and [Bulbul REST](https://docs.sarvam.ai/api-reference/text-to-speech/convert) APIs. It keeps science words in Latin script, applies tempo-preserving pitch lifts, and normalises the final mix. To tune one clip, use `npm run voices -- --only=t3` with a turn ID, `hindi`, or `kannada`.

## Credits

All illustrations (Mithu, the notebook, the diagram, the desk objects, stamps and stickers) are hand-built in SVG and CSS for this project. No stock art, no copied artwork.

Fonts, self-hosted under the SIL Open Font License 1.1:

- [Kalam](src/app/fonts/Kalam-OFL.txt) by the Indian Type Foundry: all handwriting (Latin and Devanagari)
- [Mukta](src/app/fonts/Mukta-OFL.txt): small UI text and English translations
- [Courier Prime](src/app/fonts/CourierPrime-OFL.txt): the printed textbook strip
- [Noto Sans Kannada](src/app/fonts/NotoSansKannada-OFL.txt) for Kannada voice-note text
