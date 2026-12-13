# Risks and evaluation

Status at `phase4-ok`. **No children have used Mithu yet.** Everything below comes from adults, authored fixtures, synthetic audio or simulation.

## What is measured, and how

| Evidence type | What | Result | Source |
| --- | --- | --- | --- |
| Authored test fixtures | 345 transcripts of spoken directions (English, Hindi, Roman Hindi, Hinglish, Kannada) through the local router | 345/345 | `npm run eval:voice -- --local`, [voice-eval.md](voice-eval.md) |
| Authored test fixtures | 23 adversarial off-script probes (negation, corrections, decimals, negatives, permission questions) | 23/23 hold or act as expected | `mithu-probes.mjs` (kept outside the repo) |
| Authored test fixtures | 156 explanations with a label from a person, graded by a model | Core 104/106, unseen 47/50 | [explain-eval.md](explain-eval.md); one model (Gemini 3.5 Flash-Lite) on adult-written text only |
| Synthetic speech clips | 30 text-to-speech clips through Sarvam STT, then the router | 29/30 | Phase 5 run, before this week's router changes; not re-run |
| Synthetic speech clips | 2 Windows TTS clips (“give her five”, “bas”) through the STT-only server | 2/2 | Phase 4 deployment check |
| Simulations | 6 packs × 200 seeds × 4 player types | 4,800 runs, 0 dead ends, 0 invariant violations | `npm run packs:simulate` |
| Automated tests | Unit and route tests (engines, router, evidence, providers, class store) | 174 pass | `npm test` |
| Automated tests | Phone-sized browser checks: demo path, off-script speech, provider failure and network off | 7/7 | `npm run demo:check` |

## Not proven

- Whether children learn anything, or enjoy it a second time.
- Speech recognition on real children's voices, accents and noisy homes or classrooms. The on-device “bas” detector caught 0/3 synthetic stops, so the Stop button stays on screen.
- Whether explanation grades match a teacher's judgement for children's answers. Grading is off in this build.
- 116 Hindi and Kannada show lines flagged “needs fluent review”. Four of six shows are drafts awaiting teacher review.
- Physical phones, venue Wi-Fi, Sarvam account limits and the Docker image for this tag.

## Top risks and how we handle them

| Risk | Handling now | Still needed |
| --- | --- | --- |
| **Child data and India's DPDP Act, 2023.** Section 9 needs verifiable parental consent before processing a child's personal data and bars tracking or behavioural monitoring of children. The DPDP Rules were notified in November 2025, with most duties phased in later. | No accounts. Notebooks stay on the device. No raw audio or transcripts are kept. Joining a class is the family's choice; earlier visits are shared only if ticked; Leave class and Delete notebook work; the teacher can remove a notebook. Secrets are stored hashed. | Legal review before any child pilot. A verifiable parental consent step before class sharing or live voice. A published notice naming Sarvam as a processor. Decide whether per-idea results count as monitoring. |
| **Provider terms.** The Gemini Developer API terms exclude services likely to be used by under-18s. | Gemini is blocked in the child runtime even if configured (tested). Model routing and grading are off by default. The finale runs on speech-to-text only. | Review Sarvam's terms, retention and data location for children's audio. Review any model provider before switching grading on. The explanation evaluation used Gemini on adult-written text only. Studio (adult-only, off in production) drafts with whichever provider is configured. |
| **Grading validity.** An “alone” or “said” label could overstate what a child knows. | Credit only for a completed instruction; help or a shown answer marks it assisted; a failed check is “couldn't judge”, never “not yet”; skipped explanations stay empty; reports name the evidence type. | Teacher agreement study on real children's work. Grading stays off until then. |
| **Real child speech.** STT errors could move props a child didn't ask for. | Stop wins first. Negations, corrections and odd numbers are held or offered as two choices. Failures never move anything. Touch works everywhere (`demo:check` covers this). | Consented adult and child recordings on two real phones, reporting pass counts and failure types only. |
| **NCERT copyright and provenance.** The shows follow NCERT chapters. | Dialogue and scenarios are written for Mithu; for example the ₹20/₹13 deal and the Panchayat dispute are original. Packs can link only to `ncert.nic.in`. Chapter alignment is cited in [chapter-shortlist.md](chapter-shortlist.md). | That shortlist also links a third-party PDF mirror; replace it with official links. The four draft packs were drafted with AI help in Studio and hand-edited; a person must check them for copied text before release. Ask NCERT before using its name in marketing. |
| **Retention.** Data could outlive its purpose. | Local data stays until the family deletes it. Admission counters live in memory and reset. | Set a retention period for the class register and an automatic purge; the SQLite store has none today. Document backups. |
| **School economics.** Voice costs money per turn and schools have little budget. | Touch, Watch and receipts run with no keys and almost no server cost. `MAX_SESSIONS_PER_DAY` caps voice spend. One shared phone per family is enough. | Measure turns and STT cost per child per week. Test who pays (parents, schools, CSR) before scaling. |
