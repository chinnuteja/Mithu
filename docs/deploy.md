# Deploy the Phase 1 finale build

The `phase1-ok` tag identifies the six-show release. Run these PowerShell commands from the existing main checkout on `today` after the tag is in place. The final build uses the two polished shows and four draft shows.

## 1. Confirm the release and prepare the environment

```powershell
Set-Location -LiteralPath 'C:\Users\Profile 1\.t3\projects\mithu'
if ((git rev-parse HEAD) -ne (git rev-parse 'phase1-ok^{commit}')) { throw 'The checkout is not at phase1-ok.' }
if (git status --porcelain --untracked-files=no) { throw 'The checkout has tracked changes.' }
if (-not (Test-Path -LiteralPath '.env')) { Copy-Item -LiteralPath '.env.example' -Destination '.env' }
notepad.exe .env
```

For an adult finale demonstration, fill in the reviewed Sarvam key and set both `MITHU_ENABLE_MODEL_*` flags to `0`. Set `MOCK_LIVE=0` and `STUDIO_ENABLED=0`. Existing environment files may still contain old settings. Read the effective settings before starting. Keep keys in host secrets or the ignored `.env` file. Keep `MAX_SESSIONS_PER_DAY=240` unless your planned number of scene opens and provider budget call for a different value.

The phase permits 80 scene starts and 360 admitted requests per minute from one apparent IP. It also caps the server at 120 starts and 600 admitted requests per minute and each active token at 24 turns per minute. Selecting a show by voice and opening its mic can use two starts. The provider has its own limits. The default explanation pace is one new request per five seconds per model, with an eight-second interactive deadline. Grading should stay off for a 30-person event unless its capacity has been checked separately.

## 2. Build and smoke-test locally

Start Docker Desktop's Linux engine before running this block. Use a unique Compose project name for this deployment. Use the same name when restarting or updating it so the SQLite volume remains attached.

```powershell
docker version
docker compose -p mithu-finale config --quiet
docker compose -p mithu-finale up --build -d
docker compose -p mithu-finale ps
Invoke-RestMethod 'http://localhost:3000/api/health'
Invoke-RestMethod 'http://localhost:3000/api/status'
Start-Process 'http://localhost:3000/?mode=live'
```

Wait until the health request succeeds. `/api/status` reports configuration. Confirm an actual adult command before trusting the key. Do a separate `/?mode=offline` run and verify touch, captions and local media. In STT-only mode, Teach offers an oral explanation with the mic off and stores no explanation result unless one was actually submitted for assessment.

## 3. Use an HTTPS host for phones

Build that same tagged source on your host. Expose port `3000` through its HTTPS ingress and pass the environment settings from step 1. Use one instance with a persistent writable volume at `/data` and keep `MITHU_CLASS_DB=/data/classes.sqlite`. The Docker image runs as the `node` user, so that user needs write access to the directory. Use `/api/health` for the host health check. If you run Compose behind a reverse proxy on the same host, keep the default localhost port binding and point the proxy to `http://127.0.0.1:3000`. Preserve the browser's Host and HTTPS origin. The trusted ingress should overwrite inbound `X-Forwarded-For`; the application uses its last hop for admission.

A phone needs a real HTTPS URL for the mic. Substitute the actual deployment hostname below.

```powershell
$MithuOrigin = 'https://mithu.example.com'
Invoke-RestMethod "$MithuOrigin/api/health"
Invoke-RestMethod "$MithuOrigin/api/status"
```

On two phones, use fresh adult notebooks, open `/?mode=live`, allow the mic, speak an actual command and verify that its visual outcome matches. Test from venue Wi-Fi and mobile data. Exercise an unavailable voice feature and a touch fallback. In Grown-ups, inspect the stated recognition path and latest result. Verify that public Studio returns 404. Keep any child pilot separate from this adult release verification.

## 4. Verify class persistence

Create an adult test class in the browser and sync a real test visit. Then restart the same Compose project and reopen the register in the browser that created it.

```powershell
docker compose -p mithu-finale restart mithu
Invoke-RestMethod 'http://localhost:3000/api/health'
docker compose -p mithu-finale exec mithu node -e "console.log(require('node:fs').existsSync('/data/classes.sqlite'))"
docker compose -p mithu-finale logs --tail 50 mithu
```

Compare the original register and visit after the restart. The class volume is named `class_data` within the Compose project. Keep it attached during updates. Removing that volume removes the class database. Preserve the creating browser's teacher credential through the smoke test.
