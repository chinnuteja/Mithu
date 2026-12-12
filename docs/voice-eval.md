# Phase 4 voice evaluation

305 authored transcript cases. The score requires the expected typed action, amount, order or repair result. All audio fixtures are synthetic.

## Local transcript router · 305/305

### By language

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| en | 67/67 | 100.0% | 60 | 0 | 7 | 0.09 | 1.55 |
| hi | 60/60 | 100.0% | 56 | 0 | 4 | 0.06 | 0.32 |
| hi-roman | 59/59 | 100.0% | 55 | 0 | 4 | 0.05 | 0.20 |
| hinglish | 60/60 | 100.0% | 56 | 0 | 4 | 0.04 | 0.07 |
| kn | 59/59 | 100.0% | 55 | 0 | 4 | 0.05 | 0.15 |

### By category

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| ambiguous | 12/12 | 100.0% | 0 | 0 | 12 | 0.07 | 0.24 |
| coin | 15/15 | 100.0% | 15 | 0 | 0 | 0.09 | 3.78 |
| compound | 10/10 | 100.0% | 10 | 0 | 0 | 0.11 | 0.31 |
| experiment | 15/15 | 100.0% | 15 | 0 | 0 | 0.04 | 0.16 |
| goal | 10/10 | 100.0% | 10 | 0 | 0 | 0.05 | 0.13 |
| mode | 25/25 | 100.0% | 25 | 0 | 0 | 0.01 | 0.63 |
| navigation | 55/55 | 100.0% | 55 | 0 | 0 | 0.02 | 0.69 |
| number | 100/100 | 100.0% | 100 | 0 | 0 | 0.07 | 0.18 |
| off-topic | 11/11 | 100.0% | 11 | 0 | 0 | 0.01 | 0.11 |
| question | 11/11 | 100.0% | 11 | 0 | 0 | 0.03 | 0.18 |
| redirect | 10/10 | 100.0% | 10 | 0 | 0 | 0.00 | 0.01 |
| stop | 20/20 | 100.0% | 20 | 0 | 0 | 0.00 | 0.00 |
| unclear | 11/11 | 100.0% | 0 | 0 | 11 | 0.07 | 0.15 |

## Local and AI routing · 305/305

### By language

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| en | 67/67 | 100.0% | 60 | 0 | 7 | 0.10 | 37.45 |
| hi | 60/60 | 100.0% | 56 | 0 | 4 | 0.03 | 0.19 |
| hi-roman | 59/59 | 100.0% | 55 | 0 | 4 | 0.03 | 3.08 |
| hinglish | 60/60 | 100.0% | 56 | 0 | 4 | 0.06 | 0.25 |
| kn | 59/59 | 100.0% | 55 | 0 | 4 | 0.04 | 0.12 |

### By category

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| ambiguous | 12/12 | 100.0% | 0 | 0 | 12 | 0.09 | 0.48 |
| coin | 15/15 | 100.0% | 15 | 0 | 0 | 0.07 | 0.20 |
| compound | 10/10 | 100.0% | 10 | 0 | 0 | 0.10 | 3.13 |
| experiment | 15/15 | 100.0% | 15 | 0 | 0 | 0.03 | 0.11 |
| goal | 10/10 | 100.0% | 10 | 0 | 0 | 0.10 | 0.42 |
| mode | 25/25 | 100.0% | 25 | 0 | 0 | 0.02 | 0.16 |
| navigation | 55/55 | 100.0% | 55 | 0 | 0 | 0.02 | 0.43 |
| number | 100/100 | 100.0% | 100 | 0 | 0 | 0.06 | 0.19 |
| off-topic | 11/11 | 100.0% | 11 | 0 | 0 | 0.02 | 0.10 |
| question | 11/11 | 100.0% | 11 | 0 | 0 | 0.03 | 0.10 |
| redirect | 10/10 | 100.0% | 10 | 0 | 0 | 0.01 | 0.02 |
| stop | 20/20 | 100.0% | 20 | 0 | 0 | 0.01 | 0.15 |
| unclear | 11/11 | 100.0% | 0 | 0 | 11 | 627.12 | 884.38 |

## Synthetic speech through Sarvam STT · 29/30

### By language

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| en | 10/10 | 100.0% | 10 | 0 | 0 | 0.08 | 0.48 |
| hinglish | 9/10 | 90.0% | 8 | 0 | 2 | 0.13 | 1132.71 |
| kn | 10/10 | 100.0% | 10 | 0 | 0 | 0.09 | 0.22 |

### By category

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| coin | 3/3 | 100.0% | 3 | 0 | 0 | 0.25 | 0.48 |
| compound | 3/3 | 100.0% | 3 | 0 | 0 | 0.18 | 0.43 |
| experiment | 3/3 | 100.0% | 3 | 0 | 0 | 0.16 | 0.19 |
| goal | 2/3 | 66.7% | 2 | 0 | 1 | 0.14 | 0.29 |
| mode | 3/3 | 100.0% | 3 | 0 | 0 | 0.06 | 0.10 |
| navigation | 6/6 | 100.0% | 6 | 0 | 0 | 0.08 | 0.21 |
| off-topic | 1/1 | 100.0% | 1 | 0 | 0 | 0.10 | 0.10 |
| question | 3/3 | 100.0% | 3 | 0 | 0 | 0.06 | 0.08 |
| redirect | 1/1 | 100.0% | 1 | 0 | 0 | 0.08 | 0.08 |
| stop | 3/3 | 100.0% | 3 | 0 | 0 | 0.04 | 0.06 |
| unclear | 1/1 | 100.0% | 0 | 0 | 1 | 1132.71 | 1132.71 |

STT p50 189.96 ms and p95 395.77 ms. Routing times exclude STT. The acoustic stop detector caught 0/3 synthetic stops and fired on 0/27 other clips.

This CLI measures provider and routing times. The in-app journal measures the estimated speech tail and stage dispatch separately.

## Misses

### Local

None.

### Local and AI

None.

### Synthetic speech

- hinglish-26 · Nau back lo → repair (expected goal:take:9) · STT/service: No, back lo.

## Browser verification

The 390 × 844 Chrome run used a controlled audio signal and a stubbed speech endpoint for stable UI timing and screenshots. The thinking cue appeared 631 ms after the end of the signal. With the server withheld, the tap recovery appeared after 4.21 seconds. A separate browser test played a Bas clip into Chrome’s fake microphone and verified that the live endpoint closed the book and ended the track. The synthetic speech table above uses actual Sarvam responses. There has been no evaluation with children, physical Android hardware or noisy homes.