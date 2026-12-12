# Theatre engine and chapter packs

## How a show runs

A recipe is a pure TypeScript state machine in `src/engine`. It starts from validated configuration, accepts a typed action, and returns either the new state and evidence events or the same state with a reason the action was blocked. A recipe also supplies a success check, invariants, a deterministic variant selector and a reference solution. The Shop recipe owns the till arithmetic. The Experiment recipe gives the two setups independent air and elapsed-time values. The Builder, Sorter, Clock, Journey, Story and Judge recipes run without art.

A pack in `content/packs/<id>/pack.json` supplies chapter identity, original idea statements, concrete proof sequences, authored mistakes, Watch moves and effects, references to recorded speech, approved facts, help, explanation prompts, report templates and visual dependencies. Alignment to a particular week belongs to teacher or parent settings. Keep it out of the chapter file.

The app maps the two existing show slots to their packs in `src/lib/theatre.ts`. Watch replays the pack’s moves through the same recipe as directed play. The remaining conditional stage rendering selects the Shop or Experiment presentation. The other six recipes are available for authoring and tests. They need stage presentations and assets before they can ship. The shared timeline, stop controls, and mic cleanup still run through the existing session code.

## Add a chapter

1. Check the edition, title and official link against the syllabus map. Write the smallest action that would visibly change the scene if a child applied the idea correctly.
2. Pick a recipe and create the pack. Set three to five ideas and provide a proof for each that produces its exact evidence ID. Define the specific misconception action, its starting moves and whether the engine should accept it or demonstrate the rule by blocking it.
3. Add the Watch and Help beats, reviewed translations, cast audio and art. For an absent translation, list its code in the line’s `missing` array. A caption can exist without a recording. List the voice hints and the facts a future AI explanation is allowed to use.
4. Run the commands below. When the pack is ready to ship, register it in the show catalogue and use its recipe's stage presentation. New mechanics need a reusable presentation and a tested voice or touch adapter.

```sh
npm run packs:validate
npm run packs:simulate
npm test
```

The validator parses every pack directory, checks language coverage and references, and replays the witness for each idea, each misconception and the Watch or Help sequence. Simulation runs 200 seeds per pack and four player strategies for each seed. It checks recovery from blocked moves and repeated states, then tries to reach the goal through the recipe’s reference route. The run fails on a dead end or an invariant violation. Repeated-state counts include deliberately confused players repeating rejected actions in the simulation.

## Variants and audio

The ordinary route keeps the original scripted shows. Use `/?variant=7` to preview deterministic directed examples. Later visits in the same preview advance the seed. Watch always uses the authored timeline. Guava Shop reuses the existing ₹1/₹2/₹5 coins, ₹10/₹20/₹50 note art and dynamic price label. Magic Spoon varies the same-air waiting interval using the existing rail and droplets. The ₹50 Prop Box note still selects its canonical case.

A richer shop would need denomination-specific art beyond the existing coins and notes, plus product props for multiple items. A richer experiment would need matched containers, cover states and a visible humidity or airflow control. The headless recipes need their own assets before launch.

The pack’s bundled speech is the source of truth for Watch duration. `npm run voices -- --only=five,leak` updates the recordings and their durations. Run `node scripts/make-mouth-cues.mjs` after replacing shipped voice clips. Authored English captions and recordings retain their existing language coverage. The validator reports missing Kannada cast lines, and parent notes keep their existing Hindi and Kannada versions.
