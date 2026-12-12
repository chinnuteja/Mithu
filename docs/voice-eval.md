# Phase 4 voice evaluation

305 authored transcript cases. The score requires the expected typed action, amount, order or repair result. All audio fixtures are synthetic.

## Local transcript router · 305/305

### By language

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| en | 67/67 | 100.0% | 60 | 0 | 7 | 0.15 | 3.10 |
| hi | 60/60 | 100.0% | 56 | 0 | 4 | 0.12 | 1.03 |
| hi-roman | 59/59 | 100.0% | 55 | 0 | 4 | 0.09 | 0.41 |
| hinglish | 60/60 | 100.0% | 56 | 0 | 4 | 0.05 | 0.27 |
| kn | 59/59 | 100.0% | 55 | 0 | 4 | 0.07 | 0.27 |

### By category

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| ambiguous | 12/12 | 100.0% | 0 | 0 | 12 | 0.20 | 0.72 |
| coin | 15/15 | 100.0% | 15 | 0 | 0 | 0.13 | 5.66 |
| compound | 10/10 | 100.0% | 10 | 0 | 0 | 0.19 | 1.03 |
| experiment | 15/15 | 100.0% | 15 | 0 | 0 | 0.06 | 0.80 |
| goal | 10/10 | 100.0% | 10 | 0 | 0 | 0.20 | 0.32 |
| mode | 25/25 | 100.0% | 25 | 0 | 0 | 0.02 | 1.11 |
| navigation | 55/55 | 100.0% | 55 | 0 | 0 | 0.04 | 1.11 |
| number | 100/100 | 100.0% | 100 | 0 | 0 | 0.12 | 0.41 |
| off-topic | 11/11 | 100.0% | 11 | 0 | 0 | 0.01 | 0.16 |
| question | 11/11 | 100.0% | 11 | 0 | 0 | 0.12 | 0.43 |
| redirect | 10/10 | 100.0% | 10 | 0 | 0 | 0.00 | 0.17 |
| stop | 20/20 | 100.0% | 20 | 0 | 0 | 0.00 | 0.01 |
| unclear | 11/11 | 100.0% | 0 | 0 | 11 | 0.10 | 0.69 |

## Local and AI routing · 304/305

### By language

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| en | 66/67 | 98.5% | 60 | 1 | 6 | 0.26 | 96.36 |
| hi | 60/60 | 100.0% | 56 | 0 | 4 | 0.07 | 0.26 |
| hi-roman | 59/59 | 100.0% | 55 | 0 | 4 | 0.09 | 2.73 |
| hinglish | 60/60 | 100.0% | 56 | 0 | 4 | 0.06 | 0.21 |
| kn | 59/59 | 100.0% | 55 | 0 | 4 | 0.07 | 0.26 |

### By category

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| ambiguous | 12/12 | 100.0% | 0 | 0 | 12 | 0.15 | 0.78 |
| coin | 15/15 | 100.0% | 15 | 0 | 0 | 0.13 | 6.57 |
| compound | 10/10 | 100.0% | 10 | 0 | 0 | 0.14 | 1.01 |
| experiment | 15/15 | 100.0% | 15 | 0 | 0 | 0.06 | 0.42 |
| goal | 10/10 | 100.0% | 10 | 0 | 0 | 0.11 | 0.53 |
| mode | 25/25 | 100.0% | 25 | 0 | 0 | 0.03 | 0.88 |
| navigation | 55/55 | 100.0% | 55 | 0 | 0 | 0.04 | 0.80 |
| number | 100/100 | 100.0% | 100 | 0 | 0 | 0.12 | 0.34 |
| off-topic | 11/11 | 100.0% | 11 | 0 | 0 | 0.02 | 0.18 |
| question | 11/11 | 100.0% | 11 | 0 | 0 | 0.03 | 0.30 |
| redirect | 10/10 | 100.0% | 10 | 0 | 0 | 0.01 | 0.12 |
| stop | 20/20 | 100.0% | 20 | 0 | 0 | 0.02 | 0.28 |
| unclear | 10/11 | 90.9% | 0 | 1 | 10 | 560.58 | 1270.31 |

## Synthetic speech through Sarvam STT · 29/30

### By language

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| en | 10/10 | 100.0% | 10 | 0 | 0 | 0.13 | 0.46 |
| hinglish | 9/10 | 90.0% | 8 | 0 | 2 | 0.17 | 707.21 |
| kn | 10/10 | 100.0% | 10 | 0 | 0 | 0.14 | 0.34 |

### By category

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| coin | 3/3 | 100.0% | 3 | 0 | 0 | 0.34 | 0.47 |
| compound | 3/3 | 100.0% | 3 | 0 | 0 | 0.28 | 0.36 |
| experiment | 3/3 | 100.0% | 3 | 0 | 0 | 0.17 | 0.26 |
| goal | 2/3 | 66.7% | 2 | 0 | 1 | 0.32 | 0.46 |
| mode | 3/3 | 100.0% | 3 | 0 | 0 | 0.12 | 0.17 |
| navigation | 6/6 | 100.0% | 6 | 0 | 0 | 0.14 | 0.17 |
| off-topic | 1/1 | 100.0% | 1 | 0 | 0 | 0.12 | 0.12 |
| question | 3/3 | 100.0% | 3 | 0 | 0 | 0.12 | 0.12 |
| redirect | 1/1 | 100.0% | 1 | 0 | 0 | 0.06 | 0.06 |
| stop | 3/3 | 100.0% | 3 | 0 | 0 | 0.06 | 0.10 |
| unclear | 1/1 | 100.0% | 0 | 0 | 1 | 707.21 | 707.21 |

STT p50 214.99 ms and p95 707.65 ms. Routing times exclude STT. The acoustic stop detector caught 0/3 synthetic stops and fired on 0/27 other clips.

This CLI measures provider and routing times. The in-app journal measures the estimated speech tail and stage dispatch separately.

## Misses

### Local

None.

### Local and AI

- en-42 · blue zebra taco → chat (expected unclear)

### Synthetic speech

- hinglish-26 · Nau back lo → repair (expected goal:take:9) · STT/service: Now back lo.
