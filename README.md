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
npm test           # timeline, shared notebook, journey and live session tests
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

## Live mode

Copy `.env.example` to `.env`, set `SARVAM_API_KEY`, `LLM_API_KEY` and `LLM_PROVIDER`, then restart Next or run `docker compose up --build`. Open the **Try it yourself** sticky note. The home phone still plays Meena's demo. Live mic access requires HTTPS or localhost. You can speak Hindi, English, or both, and switch to **Hold to talk** in a noisy room.

- Sarvam [Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) transcribes short 16 kHz mono turns in code-mix mode. [Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert) voices Mithu and the parent notes. [Sarvam Translate v1](https://docs.sarvam.ai/api-reference/text/translate-text) creates the Kannada note.
- The LLM defaults are Gemini 3.5 Flash-Lite, Claude Haiku 5.5, or GPT-5.6 Luna. Set `LLM_MODEL` to override the selected provider's model. The server validates each reply as JSON and retries an invalid response once.
- The same notebook renders timeline events in the demo and session events in live calls. Live calls end after five minutes or 25 turns. The server limits starts and turn requests per IP, and `MAX_SESSIONS_PER_DAY` caps starts across the server process (default 50). Configure the hosting proxy to replace incoming forwarded IP headers before forwarding requests. Restarting the process resets its in-memory limits and available reports.
- Each mic turn goes to Sarvam for transcription. Its text is used for the reply. Mithu echoes recitations from the recording in browser memory. The app writes no raw audio or transcripts to disk or logs. The browser saves the awarded ideas, short diagram labels and a temporary report identifier for the parent and teacher routes.
- To test the flow without keys, set `MOCK_LIVE=1` and restart. Use **Run mock call without mic** and **Mock a spoken turn** to try the rote echo UI, noise recovery, what-if questions and both handoffs. Mock replies and reports use captions and local effects. `GET /api/status` always reports whether both real keys are configured.

## Regenerate the demo voices

Run `npm run voices` locally with `SARVAM_API_KEY` in the environment. Node 24 runs the script directly and the `ffmpeg-static` development dependency supplies the encoder. Generation is separate from Docker and builds. Commit the MP3s with the generated script data so playback works offline.

The generator uses Sarvam's [transliteration](https://docs.sarvam.ai/api-reference/text/transliterate-text), [translation](https://docs.sarvam.ai/api-reference/text/translate-text) and [Bulbul REST](https://docs.sarvam.ai/api-reference/text-to-speech/convert) APIs. It keeps science words in Latin script, applies tempo-preserving pitch lifts, and normalises the final mix. To tune one clip, use `npm run voices -- --only=t3` with a turn ID, `hindi`, `kannada`, or `busy`.

## Credits

All illustrations (Mithu, the notebook, the diagram, the desk objects, stamps and stickers) are hand-built in SVG and CSS for this project. No stock art, no copied artwork.

Fonts, self-hosted under the SIL Open Font License 1.1:

- [Kalam](src/app/fonts/Kalam-OFL.txt) by the Indian Type Foundry: all handwriting (Latin and Devanagari)
- [Mukta](src/app/fonts/Mukta-OFL.txt): small UI text and English translations
- [Courier Prime](src/app/fonts/CourierPrime-OFL.txt): the printed textbook strip
- [Noto Sans Kannada](src/app/fonts/NotoSansKannada-OFL.txt) for Kannada voice-note text
