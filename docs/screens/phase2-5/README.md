# Phase 2.5 cast review

The three puppets share filled pencil edges, inset paper stock and a single lower-right shade and upper-left highlight on the major cut parts. The split pins identify the articulated joints. Shadows are drawn into the set and puppet artwork. The cast sheet shows the same SVG components the scenes use.

| Puppet | Neutral SVG markup |
| --- | ---: |
| Mithu | 7,216 bytes |
| Chikki | 9,127 bytes |
| Tinku | 3,689 bytes |

These are uncompressed sizes of the individual rendered figures on the cast sheet. The puppets share code in `src/components/theatre/Cast.tsx`. They do not require separate image files.

## Three review rounds

| Round | Mithu | Chikki | Tinku |
| --- | --- | --- | --- |
| [1 · Construction](rounds/01-construction.png) | The round head, hooked beak and long twin feathers establish the parrot from its outline. The pointing wing still looks folded at small scale. The tail extends noticeably below the feet. | The sitting silhouette reads through the round ears and curled tail. Both chest paws are visible, but they meet over the apron and conceal some of its pattern. | The handle and left dent make the cylinder readable in black. With the label’s leaf centered below the eyes, the two shapes together look like a smile. |
| [2 · Gestures](rounds/02-gestures.png) | The more visible rose strip makes the species-specific neck ring read at a glance. The raised wing rotates farther, but from the front it still falls mostly inside the body silhouette. | The widened paws leave a gap for an upright coin. The folded ear has a separate paper flap, though the fold is subtle at stage size. | Tilting the lid and moving the leaf to the lower-right separated the face from the printed label. The lid now communicates surprise without adding a mouth. |
| [3 · Stage scale](rounds/03-stage-scale.png) | A separate cut of the pointing wing extends from the same shoulder pin. The tail runs back alongside the feet, which makes the standing pose read on the same floor line as the others. | The delighted pose raises the ears and changes the smile. The silhouette still reads as an upright mouse even when its face and apron details are lost. | The dent and handle remain visible beside the larger puppets. The more muted tin stock keeps the focus on Mithu or Chikki when they speak. |

The large portraits were useful for checking the eyes, pins, variable edge thickness and lamp direction. The black silhouettes were useful for checking how much each puppet relies on facial details. The shared lineup exposed when a puppet read as the wrong size or stood on a different ground line. These were visual reviews in Chromium.

The phone previews exposed two additional compositing issues. The wings of the frame partly covered the cast on Show Cards, and the Guava Shop counter could mask Chikki’s face. The final layout gives Tinku his own small shelf, puts the shop customer and receiving tray in front of the counter, and keeps Chikki on screen through the handoff before her existing exit completes. Mithu stands at the floor line in Magic Spoon. The yellow sign became the small damp scrap needed for the leak setup.

## Motion

The notebook folds as an opaque plane. The same two tail feathers appear under the book, through the curtain, and on Mithu. The existing stage cues now pose the new pivots. When speech ends, the beak and mouth return to closed. Reduced motion uses the corresponding static poses.

Mouth cues are sampled every 40 ms from the bundled outgoing voice clips and read at the actual media playback position. After replacing a bundled theatre voice clip, run `node scripts/make-mouth-cues.mjs` to refresh the envelope data.

## Phone screens

- [Closed book](01-closed-book.png), [mid-fold](03-opening-mid.png), [opening gag](03b-opening-gag.png), [Show Cards](05-show-cards.png)
- [Guava Shop](06-guava-shop-start.png), [₹7 handoff](07-guava-change-paid.png), [Magic Spoon cold test](08-magic-spoon-cold-spoon.png)
- [Bow Time](09-bow-time.png), [Prop Box](10-prop-box.png), [full cast sheet](12-cast-sheet.png)

Phone captures use a 390 × 844 CSS-pixel viewport at 2× device scale. The developer sheet is available at `/dev/cast` in development. A production preview returned HTTP 404 for the sheet and HTTP 200 for the home page.

## Verification

The Vitest suite, lint, typecheck and the production build passed. Playwright exercised the existing phone flow with a simulated mic. The checks covered Stop, Bow Time, returning to Show Cards, the family timer, tab hiding, adult navigation and browser Back. The page stayed within 360 CSS pixels with zero console errors. Supplemental browser checks measured the character bounds at 360, 390 and 430 pixels, sampled cover and wall opacity through the fold, and observed mouth movement during playback and its reset at the end.

A synthetic “Bas” fixture closed the mic through live speech recognition. The optional keyless test timed out on that same clip. The existing keyword detector was outside the cast changes. Recognition with children’s voices, performance on a physical Android handset and children’s reactions to the cast were not evaluated.
