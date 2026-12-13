# Mithu finale handoff

## Release

Work is on `today`. `phase1-ok` remains the voice and evidence baseline. `phase2-ok` is the notebook opening and second try. `phase3-ok` adds the reports, Studio readiness and class sharing controls. The Phase 3 branch is prepared for review. Deployment and Phase 4 are separate work.

## Show the product

1. Open the notebook and play **Guava Shop**. Return ₹7 for a ₹13 guava paid with ₹20.
2. Open **Teach Mithu**, explain aloud, and choose **Let Mithu try**. Return ₹5 for the new ₹15 deal. Finish with **Bow Time**.
3. Open **Grown-ups → Parent voice note**. The receipt shows the two completed deals, their assistance levels, whether a spoken assessment was recorded and a different dinner question. It uses the local notebook on the current device.
4. Open the teacher register in a second browser. Create a test class and join it from the family browser. Choose **Include earlier visits** if the demonstration visit already happened. Use real adult test visits and identify them as such. Refresh the register and show **What to revisit tomorrow**, participation and the separate action and explanation counts.
5. Use the internal Studio on a local instance with `STUDIO_ENABLED=1`. Choose **Talking Toys**, draft without AI, then run **Validate** and **Simulate**. Two mechanical checks can pass while curriculum alignment, language review, teacher approval and child testing still need people.

## Data and evidence decisions

- Local receipts store completed transactions and the cup prediction and observation. The school receives dated per-idea results without the receipt’s worked examples.
- A skipped or ungraded explanation stays unassessed. A submitted explanation that fails assessment may be marked **couldn’t judge**. The teacher’s suggestion uses the latest known evidence for each idea in the selected chapter.
- New class joins share future visits by default. Earlier visits are shared only when the family selects them. An existing connection keeps its prior sharing behaviour until the family leaves and rejoins.
- **Leave class** pauses this device’s uploads immediately and removes the register copy when online. The teacher can also revoke a class connection from the register. Deleting a local notebook removes its device keys. The action warns if a school copy could remain.
- Studio’s human review marks are session notes and reset after draft edits. Mechanical checks cover references, authored moves and simulated paths. They do not establish educational suitability.
- Keep Studio disabled on public deployments. For the adult venue demonstration, STT-only can run directions without a model. See `docs/deploy.md` for HTTPS, credential and SQLite setup. Its release commands are pinned to Phase 1. Phase 3 has not been deployed.

## Verification commands

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
npm.cmd run eval:voice -- --local --no-write
npm.cmd run packs:validate
npm.cmd run packs:simulate
```

The Phase 2 browser smoke script uses a local production build with speech configured and grading off. The Phase 3 browser script uses a local production build with `STUDIO_ENABLED=1`, an isolated SQLite file, and the locally installed browser. Set `PLAYWRIGHT_PATH` if Playwright is installed outside the repo and `CHANNEL=chrome` to use installed Chrome.

```powershell
node scripts/screenshots-phase2-finale.mjs http://localhost:3168 docs/screens/finale
node scripts/screenshots-phase3.mjs http://localhost:3173 docs/screens/phase3
```

The Phase 3 gate includes 174 automated tests, 345 local routing fixtures, 23 off-script probes, all six chapter packs and 4,800 simulations. The browser checks cover the Phase 2 hero scenes, local receipts, the SQLite class flow and Studio. The public configuration returns 404 for both the Studio page and its API.

The review screenshots were captured in Chrome at 390 × 844 from real output produced by test notebooks and an isolated class. Voice recognition, provider quotas on venue Wi-Fi, physical phones, fluent translation review and child testing still require direct verification.
