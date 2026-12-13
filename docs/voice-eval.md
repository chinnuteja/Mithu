# Voice routing evaluation

345 authored transcript cases. The score requires the expected typed action, amount, order or repair result. All audio fixtures are synthetic.

## Local transcript router · 345/345

### By language

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| en | 85/85 | 100.0% | 78 | 0 | 7 | 0.03 | 0.45 |
| hi | 68/68 | 100.0% | 64 | 0 | 4 | 0.03 | 0.10 |
| hi-roman | 59/59 | 100.0% | 55 | 0 | 4 | 0.02 | 0.04 |
| hinglish | 64/64 | 100.0% | 60 | 0 | 4 | 0.02 | 0.04 |
| kn | 69/69 | 100.0% | 65 | 0 | 4 | 0.03 | 0.05 |

### By category

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| ambiguous | 12/12 | 100.0% | 0 | 0 | 12 | 0.04 | 0.09 |
| coin | 15/15 | 100.0% | 15 | 0 | 0 | 0.04 | 1.19 |
| compound | 10/10 | 100.0% | 10 | 0 | 0 | 0.04 | 0.15 |
| experiment | 15/15 | 100.0% | 15 | 0 | 0 | 0.02 | 0.07 |
| goal | 10/10 | 100.0% | 10 | 0 | 0 | 0.03 | 0.04 |
| journey | 7/7 | 100.0% | 7 | 0 | 0 | 0.03 | 0.04 |
| judge | 7/7 | 100.0% | 7 | 0 | 0 | 0.02 | 0.05 |
| mode | 25/25 | 100.0% | 25 | 0 | 0 | 0.01 | 0.29 |
| navigation | 67/67 | 100.0% | 67 | 0 | 0 | 0.02 | 0.09 |
| number | 100/100 | 100.0% | 100 | 0 | 0 | 0.02 | 0.04 |
| off-topic | 11/11 | 100.0% | 11 | 0 | 0 | 0.00 | 0.04 |
| question | 11/11 | 100.0% | 11 | 0 | 0 | 0.01 | 0.08 |
| redirect | 10/10 | 100.0% | 10 | 0 | 0 | 0.00 | 0.00 |
| sorter | 7/7 | 100.0% | 7 | 0 | 0 | 0.03 | 0.17 |
| stop | 20/20 | 100.0% | 20 | 0 | 0 | 0.00 | 0.00 |
| story | 7/7 | 100.0% | 7 | 0 | 0 | 0.03 | 0.23 |
| unclear | 11/11 | 100.0% | 0 | 0 | 11 | 0.02 | 0.07 |

### By pack or shared scope

| Group | Exact | Accuracy | Local | AI | Repair | p50 ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bow | 40/40 | 100.0% | 40 | 0 | 0 | 0.01 | 0.05 |
| cards | 27/27 | 100.0% | 25 | 0 | 2 | 0.02 | 0.54 |
| decision-of-the-panchayat | 10/10 | 100.0% | 10 | 0 | 0 | 0.03 | 0.05 |
| maps-and-locations | 10/10 | 100.0% | 10 | 0 | 0 | 0.03 | 0.04 |
| stall | 177/177 | 100.0% | 166 | 0 | 11 | 0.03 | 0.09 |
| taking-charge-of-waste | 10/10 | 100.0% | 10 | 0 | 0 | 0.02 | 0.17 |
| talking-toys | 10/10 | 100.0% | 10 | 0 | 0 | 0.03 | 0.23 |
| water | 61/61 | 100.0% | 51 | 0 | 10 | 0.01 | 0.07 |

Audio evaluation needs a Sarvam API key and the `--audio` flag.

## Misses

### Local

None.
