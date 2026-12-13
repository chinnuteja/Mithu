# Deploy the finale build

The `phase4-ok` tag identifies the release: six shows (two polished, four drafts), the second try, parent receipts and the teacher register. Run these PowerShell commands from the main checkout on `today`.

## 1. Confirm the release and prepare the environment

```powershell
Set-Location -LiteralPath 'C:\Users\Profile 1\.t3\projects\mithu'
if ((git rev-parse HEAD) -ne (git rev-parse 'phase4-ok^{commit}')) { throw 'The checkout is not at phase4-ok.' }
if (git status --porcelain --untracked-files=no) { throw 'The checkout has tracked changes.' }
if (-not (Test-Path -LiteralPath '.env')) { Copy-Item -LiteralPath '.env.example' -Destination '.env' }
notepad.exe .env
```

For the adult finale demonstration, use **speech-to-text only**:

| Setting | Value | Why |
| --- | --- | --- |
| `SARVAM_API_KEY` | the reviewed key | The only key needed. Directions go through Sarvam STT and the local router. |
| `LLM_API_KEY`, `LLM_PROVIDER` | empty | No model is needed. The theatre never calls the Gemini Developer API, even if it is configured. |
| `MITHU_ENABLE_MODEL_ROUTING`, `MITHU_ENABLE_MODEL_GRADING` | `0` | Both are off by default. |
| `STUDIO_ENABLED` | `0` | `/studio` and `/api/studio` return 404 in production unless this is `1`. |
| `MOCK_LIVE` | `0` | Ignored in production builds in any case. |
| `MAX_SESSIONS_PER_DAY` | see section 5 | Scene starts per UTC day across the server. |

Keys stay in host secrets or the ignored `.env` file. `.dockerignore` keeps `.env` out of the image. Existing environment files may hold old values, so read the effective settings in `/api/status` after starting.

## 2. Build and smoke-test locally

Start Docker Desktop's Linux engine first. Use one Compose project name for this deployment and reuse it when restarting or updating, so the SQLite volume stays attached.

```powershell
docker version
docker compose -p mithu-finale config --quiet
docker compose -p mithu-finale up --build -d
docker compose -p mithu-finale ps
Invoke-RestMethod 'http://localhost:3000/api/health'
Invoke-RestMethod 'http://localhost:3000/api/status'
Start-Process 'http://localhost:3000/?mode=live'
```

With speech-to-text only, `/api/status` reports `transcription: true`, `modelRouting: false`, `grading: false`, `mock: false`. `http://localhost:3000/studio` returns 404. Do a separate `/?mode=offline` run and check touch play, captions and bundled audio. In STT-only mode, Teach asks the child to explain out loud with the mic off and stores no explanation result.

## 3. Use an HTTPS host for phones

Build the same tagged source on your host. Expose port `3000` through its HTTPS ingress and pass the settings from step 1. Run **one instance** (rate limits are kept in memory) with a persistent writable volume at `/data`, and keep `MITHU_CLASS_DB=/data/classes.sqlite`. The image runs as the `node` user, which needs write access to that directory. Use `/api/health` for the host health check. Behind a reverse proxy on the same host, keep the default localhost port binding and point the proxy to `http://127.0.0.1:3000`. Preserve the browser's Host and HTTPS origin. The trusted ingress should overwrite inbound `X-Forwarded-For`; the app uses the last hop for admission.

A phone needs a real HTTPS URL for the mic. Substitute the actual hostname:

```powershell
$MithuOrigin = 'https://mithu.example.com'
Invoke-RestMethod "$MithuOrigin/api/health"
Invoke-RestMethod "$MithuOrigin/api/status"
(Invoke-WebRequest "$MithuOrigin/studio" -SkipHttpErrorCheck).StatusCode   # expect 404
```

On two phones, use fresh adult notebooks, open `/?mode=live`, allow the mic, speak a real command and check the visual outcome matches. Test on venue Wi-Fi and on mobile data. Try a touch fallback. In Grown-ups → How Mithu heard you, inspect the recognition path and latest result. Keep any child pilot separate from this adult check.

## 4. Verify class persistence

Create an adult test class, join it from another browser and sync a real test visit. Then restart and reopen the register in the browser that created it.

```powershell
docker compose -p mithu-finale restart mithu
Invoke-RestMethod 'http://localhost:3000/api/health'
docker compose -p mithu-finale exec mithu node -e "console.log(require('node:fs').existsSync('/data/classes.sqlite'))"
docker compose -p mithu-finale logs --tail 50 mithu
```

The class volume is named `class_data` within the Compose project. Removing it removes the class database. Keep the creating browser's teacher credential through the test.

## 5. Capacity for 20–30 people on one Wi-Fi

Everyone on venue Wi-Fi usually shares one public IP, so the per-IP limits apply to the whole room. Limits live in `src/lib/live/server.ts` and reset per minute, except the daily cap.

| Limit | Value | 30 people on one IP |
| --- | ---: | --- |
| Scene starts per IP per minute | 80 | All 30 opening a mic in the same minute use about 30–60 starts. Fits. |
| Admitted requests per IP per minute (starts + spoken turns) | 360 | One spoken direction every 10 s each is about 180 a minute (half the cap). At one every 5 s each, 30 people reach the cap and some turns get “Voice busy”; touch keeps working. |
| Scene starts server-wide per minute | 120 | Fits. |
| Requests server-wide per minute | 600 | Fits. |
| Spoken turns per scene per minute | 24 | One every 2.5 s, faster than a child speaks and waits for the stage. |
| `MAX_SESSIONS_PER_DAY` (scene starts per UTC day) | 240 default | **Size this.** See below. |

A *start* is the first mic opening in a scene. The Show Cards mic, a show's mic and the Bow Time mic are separate scenes; Mithu's second try stays in the same show. One play-through uses about 2–4 starts, so 30 people playing twice use roughly 120–240. Set `MAX_SESSIONS_PER_DAY=600` for a 30-person event if the Sarvam budget allows it, and keep it as the guard on provider spend. The day resets at 00:00 UTC (05:30 IST). When any limit is reached the mic shows “Voice busy”, releases, and touch play continues. Sarvam's own account limits are separate and were not measured.

## 6. Local fallback on a laptop

If the deployed link or venue network fails, run the production build on a laptop:

```powershell
npm.cmd ci                           # first time only
npm.cmd run fallback                 # build, then serve http://localhost:3000
npm.cmd run fallback -- --no-build   # reuse the last build
```

It builds the standalone server the Dockerfile uses and starts it with speech-to-text only: `SARVAM_API_KEY` is read from `.env`; model features, Studio and mock replies are forced off; class data goes to `.data/fallback-classes.sqlite` and survives restarts; `MAX_SESSIONS_PER_DAY` defaults to 240 unless set in the shell. `localhost` counts as a secure origin, so the laptop's own mic works without HTTPS. Phones cannot use the mic over plain `http://` on the LAN, so present from the laptop.

With the network off, Watch, touch play, bundled voices, notebooks and parent receipts keep working. Spoken directions need Sarvam: without a connection the mic reports that it could not hear, and touch continues.

## 7. What was verified for `phase4-ok`

Verified on the standalone production build (the same server the Dockerfile runs), Windows laptop, Node 24:

- `/api/status` with this repo's `.env`: STT on, model routing off, grading off, mock off. `/studio` and `/api/studio` return 404; with `STUDIO_ENABLED=1` the page returns 200. `MOCK_LIVE=1` stays off in production. `LLM_PROVIDER=gemini` with both model flags on still reports model routing and grading off; the same flags with a non-Gemini provider turn them on, so the gate is real. With no Sarvam key, voice is off and `/api/theatre` returns 503.
- Two synthetic adult clips (Windows text-to-speech) through real Sarvam STT with no model key: “give her five” became `give ₹5` (STT 477 ms) and “bas” became `stop` (183 ms).
- Persistence: a class and a synced Guava Shop visit survived a hard kill and restart of the server with the same SQLite file.
- `npm run demo:check`: see the README.

Not verified here: the Docker image itself (Docker Desktop was not running and the build machine was short of disk space), an HTTPS host, physical phones, venue Wi-Fi and Sarvam account limits.
