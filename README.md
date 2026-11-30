<img src="src/app/icon.svg" width="72" height="72" alt="Mithu the parrot doodle">

# Mithu

**The parrot your child teaches. If they only memorised it, Mithu catches it.**

![Mithu’s open notebook with a completed water-cycle diagram labelled in the child’s words](public/mithu-notebook.jpg)

## Run it in 1 command

```sh
docker compose up --build
```

Open [localhost:3000](http://localhost:3000) and click **Answer**. The voiced demo, Papa’s voice note, and the teacher’s register run without accounts, keys, or an `.env` file.

### What to watch for

- **0:23 · रट्टा!** Mithu parrots the textbook line and asks what it means.
- **0:33 · The words draw the page.** Meena explains sun and vapour. Her own words label the drawing.
- **0:43 · A noisy home gets a fair retry.** Mithu asks Meena to say it again.
- **1:19–1:29 · The what-if and the eraser.** Mithu crosses out the sun, then rubs out the scribble when Meena answers.
- **1:45 · Follow the notebook.** Rate the call, hear Papa’s note in Hindi or Kannada, then see what the teacher learns from the register.

### The problem

- A child can recite a textbook definition without understanding it.
- First-generation parents may struggle to check English-medium homework.
- A teacher with 40 students has little time to hear each child explain what they learned.

## How it works

```mermaid
flowchart LR
    Mic["Browser mic + voice activity detection"] --> STT["Sarvam Saaras STT · Hindi–English code-mix"]
    STT --> LLM["LLM · strict JSON"]
    LLM --> TTS["Sarvam Bulbul TTS"]
    TTS --> Playback["Browser playback"]
    LLM --> Events["Live session events"]
    Events --> Scene["Shared SceneState"]
    Demo["Scripted demo timeline + bundled MP3s"] --> Scene
    Scene --> Notebook["Notebook, captions, and drawings"]
```

### Built for India

Children can switch between Hindi and English in the same sentence. Mithu uses the familiar form of a phone call. A child can teach by speaking and a parent can hear the note in Hindi or Kannada without reading the screen.

### Privacy

The app sends each mic turn to Sarvam for transcription and uses the resulting text to form Mithu’s reply. Raw audio is never stored. Mithu’s parrot echo uses the recording in browser memory for that turn. The browser keeps the explained or not-yet result and short notebook labels for the handoff. Full transcripts stay out of storage and logs.

### Built by voice with Wispr Flow

This was a spec-driven build. The product brief, notebook interactions, and follow-up instructions were dictated to the coding agent with Wispr Flow, then tested one phase at a time.

### Limitations

The demo voices are AI-generated. The water cycle is the one available chapter. Recognition of real children’s speech, especially across accents and noisy rooms, is still being validated.

## Live mode

Copy `.env.example` to `.env` and set `SARVAM_API_KEY`, `LLM_API_KEY`, and `LLM_PROVIDER` (`gemini`, `anthropic`, or `openai`). Restart the app, then click **Try it yourself**. Real microphone access requires HTTPS or localhost. Use **Hold to talk** in noisy rooms.

- `LLM_MODEL` overrides the selected provider’s fast default. `MOCK_LIVE=1` enables a scripted local test with captions and sound effects.
- Live calls have a five-minute or 25-turn limit. Per-IP limits are automatic. `MAX_SESSIONS_PER_DAY` caps starts across the server process (default 50). For a public deployment, set it to 40 and run one replica so the in-memory limit applies to everyone. The reverse proxy should replace incoming forwarded IP headers.
- `/api/health` checks the app process. `/api/status` reports whether both live keys are set. The demo is still the default with keys configured.
- Live parent reports are held in server memory for up to 30 minutes. Restarting a process resets its limits and clears the reports it was holding.

## Development

```sh
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```

Run `npm run voices` with `SARVAM_API_KEY` to regenerate the bundled voices using Sarvam and FFmpeg. Use `npm run voices -- --only=t3` for a single turn, or specify `hindi`, `kannada`, or `busy`. Voice generation runs separately from Docker and production builds.

## Credits

All illustrations are hand-built in SVG for Mithu. The current art direction uses notebook doodles, crayon, and pen.

Fonts are self-hosted under the SIL Open Font License 1.1. [Kalam](src/app/fonts/Kalam-OFL.txt) by Indian Type Foundry · [Mukta](src/app/fonts/Mukta-OFL.txt) · [Courier Prime](src/app/fonts/CourierPrime-OFL.txt) · [Noto Sans Kannada](src/app/fonts/NotoSansKannada-OFL.txt).
