<div align="center">

<img src="src/app/icon.svg" width="88" height="88" alt="Mithu the parrot">

# Mithu’s Paper Theatre

**Homework is done. Did the lesson stick?**

Mithu turns this week’s school lesson into a short paper play.<br>
The child directs it by voice or touch, then teaches a parrot who keeps getting it wrong.

**[▶ Play it live: mithu.up.railway.app](https://mithu.up.railway.app)**

English · Hindi + English · Kannada + English · plays in a phone browser

</div>

<p align="center">
  <img src="docs/readme/1-pick-a-show.png" width="23%" alt="Picking a show from two picture tickets">
  <img src="docs/readme/2-your-turn.png" width="23%" alt="Mithu asks: How much should I give back? Your turn.">
  <img src="docs/readme/3-mithu-tries-again.png" width="23%" alt="The price changes to ₹15 and Mithu asks for help again">
  <img src="docs/readme/4-magic-spoon.png" width="23%" alt="Magic Spoon: which cup will get drops outside?">
</p>

---

## The problem

Every evening, parents check homework. A finished notebook is easy to check. Whether the child actually *understood* the lesson is not. Finding where a child got stuck usually means going through the whole chapter again.

That is a lot of evenings. **10.4 crore children** were in Classes 1–5 in India in 2024–25, and **nearly 1 in 4** primary students took private tuition.<sup>[1]</sup>

Worksheets ask a child to write `₹20 − ₹13 = ₹7`. Real life asks something harder: put the child behind a shop counter. Can they give the right change, and say why?

## The idea: the child teaches the parrot

Most learning apps explain the lesson *to* the child. Mithu flips it.

**Mithu** is a friendly, very confident parrot who runs a guava shop, and he keeps making mistakes. A guava costs ₹13. Chikki pays with a ₹20 note. Mithu tries to hand back the whole note.

The child steps in and directs the scene:

> “Give her five.” … “Now two.”

The coins move. Chikki has ₹7. The sale balances. Then the child **teaches Mithu** how they checked. Then the price changes to ₹15, and Mithu tries again: *“My turn! A new customer. What change should I give back?”* Did the idea stick, on a problem the child has not seen?

A child can do all of this **before they can read or type**. They talk, or tap.

## How a show plays

1. **Pick a show.** Two picture tickets: *Play shop* or *Test two spoons*.
2. **Watch the mistake.** The characters act out the scene from this week’s chapter, and Mithu gets it wrong.
3. **Your turn.** The stage always shows who is talking and when it is the child’s turn. The child fixes it by speaking (“give five”, “take back two”) or tapping coins.
4. **Teach Mithu.** The child explains how they checked, out loud, to Mithu or to someone beside them.
5. **Mithu tries again.** New numbers, same idea. Now the child directs him.
6. **Bow time.** Parents get a short note: what the child did alone, where they needed help, and one question to ask at dinner.

Two flagship shows are ready today:

| Show | Lesson | What the child does |
| --- | --- | --- |
| **Guava Shop** | Class 3 Maths: giving change | Runs the shop counter with ₹1, ₹2 and ₹5 coins |
| **Magic Spoon** | Class 5 EVS: water from the air | Tests a warm and a cold spoon, then predicts which cup gets drops |

Four more NCERT chapter shows are drafts waiting for teacher review.

## Why it’s different

- **The child is the director, not the audience.** They make the decisions, and every move is checked against the real rules of the lesson.
- **Voice first, in the child’s language.** English, Hindi + English and Kannada + English, the way children actually speak at home.
- **It never guesses.** If Mithu isn’t sure what he heard, nothing moves. He asks “this one, or this one?” “Don’t give five” never gives five. Touch and Undo always work.
- **Honest credit.** Getting the right answer by accident doesn’t count. Saying “give nine” moves ₹9; the sale only balances when the child takes ₹2 back. Help that was used is shown, not hidden.
- **Safe by design.** The mic is on only when the child can see it’s on. We don’t save audio or transcripts, only what the child did. No account needed.
- **Cheap to run.** The characters’ lines are pre-recorded and our own rules understand the child’s directions, so most turns need no AI call. If voice is unavailable, the whole show still works by touch.

## Where we’re going

A school lesson is the same for every child using that book. So one good play can serve every class that teaches that chapter.

**Today:** two playable shows, three languages, a parent note and an optional class view for teachers.

**Next 8 weeks: a pilot.** Two Bengaluru schools, one Class 3 chapter. We start at parent–teacher meetings, where children show their parents the shop, then bring the same play to nearby apartment communities.

| Invited | Finish a show | Come back within a week |
| :---: | :---: | :---: |
| 240 children | 120 | 60 |

The pilot answers three questions:

1. Can a teacher pick the chapter they actually taught in under a minute?
2. Will a child come back and solve a *different* example without help?
3. Will the teacher use the class report to decide what to revisit tomorrow?

**After that: a library of lessons teachers trust.** Every chapter from preschool to Class 5, each play checked by teachers and reused across schools. Most of a show is data (the scene, the lines and the rules), so a new chapter is new content, not new software.

**Then: Mithu Studio.** Teachers adapt a play for homework, and parents turn the one idea their child is stuck on into a short scene. More Indian languages follow the same way.

The goal: every evening, a parent can see in five minutes whether today’s lesson stuck, and the child had fun showing them.

## What we don’t know yet

We would rather say this plainly:

- **No children have tested Mithu yet.** How well it hears young children in noisy homes is still unmeasured.
- We don’t know yet whether children come back on their own, without a reminder, or whether a school will pay to continue.
- The Hindi and Kannada lines need review by fluent speakers, and four of the six shows await teacher review.

Before any pilot with children: parental consent, and only speech services that allow use by children.

## What we checked

| | |
| --- | --- |
| Spoken directions | 345 / 345 test phrases understood correctly, across five language styles |
| Tricky phrases | 23 / 23 (“don’t give five”, “give five, no, two”, “₹2.5”) handled safely |
| Every show, played automatically | 4,800 runs, zero dead ends, zero rule breaks |
| Phone checks | 7 / 7 end-to-end checks at phone size, including voice failures and no network |

## Try it

**[mithu.up.railway.app](https://mithu.up.railway.app)** on a phone. Open the book, pick **Guava Shop**, and tap **Talk** (or just tap the coins). Under **Grown-ups**, see the parent note after the show.

To run it yourself (no keys needed; touch and recorded voices work offline):

```sh
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000). For Docker, live voice, environment variables and the full set of checks, see the **[developer guide](docs/DEVELOPMENT.md)**. For how it works inside, see **[architecture](docs/ARCHITECTURE.md)**, or open `/inside` in the app.

## Built with

Next.js and TypeScript · hand-drawn SVG paper art · [Sarvam AI](https://www.sarvam.ai/) speech-to-text and voices · our own rules engine and voice router. Fonts: Kalam (Indian Type Foundry), Mukta, Courier Prime and Noto Sans Kannada, all under the SIL Open Font License.

---

<sub>[1] Ministry of Education, Lok Sabha Question 114 · MoSPI, Comprehensive Modular Survey: Education 2025, p. 3.</sub>
