# Explanation grading evaluation

156 authored transcript fixtures, including 50 unseen fixtures. Requests start at least 5 seconds apart per provider and model, including retries.

Provider and model `gemini/gemini-3.5-flash-lite`.

Core scores come from the full benchmark run. That run's held-out split had one HTTP 503. The table below uses a complete rerun of all 50 held-out fixtures with the same prompt, rubric, and five-second pacing. Both reported splits had zero HTTP 429s. The fixtures were written for the evaluation.

## Core · 104/106

Coverage 106/106. Recovered 0 cases after 0 HTTP 429 retries. Unavailable 0. Unattempted 0.

### By pack

| Group | Agreement on scored cases | Coverage |
| --- | ---: | ---: |
| decision-of-the-panchayat | 10/10 | 10/10 |
| maps-and-locations | 10/10 | 10/10 |
| stall | 31/33 | 33/33 |
| taking-charge-of-waste | 10/10 | 10/10 |
| talking-toys | 10/10 | 10/10 |
| water | 33/33 | 33/33 |

### By language

| Group | Agreement on scored cases | Coverage |
| --- | ---: | ---: |
| en | 38/38 | 38/38 |
| hi | 33/34 | 34/34 |
| kn | 33/34 | 34/34 |

### By expected label

| Group | Agreement on scored cases | Coverage |
| --- | ---: | ---: |
| couldn't judge | 33/33 | 33/33 |
| not yet | 41/43 | 43/43 |
| said | 30/30 | 30/30 |

### Disagreements

- hi-10 · expected not yet → couldn't judge
- kn-10 · expected not yet → couldn't judge

## Unseen · 47/50

Coverage 50/50. Recovered 0 cases after 0 HTTP 429 retries. Transient provider retries 0. Unavailable 0. Unattempted 0.

### By pack

| Group | Agreement on scored cases | Coverage |
| --- | ---: | ---: |
| decision-of-the-panchayat | 5/5 | 5/5 |
| maps-and-locations | 4/5 | 5/5 |
| stall | 14/15 | 15/15 |
| taking-charge-of-waste | 5/5 | 5/5 |
| talking-toys | 4/5 | 5/5 |
| water | 15/15 | 15/15 |

### By language

| Group | Agreement on scored cases | Coverage |
| --- | ---: | ---: |
| en | 17/18 | 18/18 |
| hi | 16/18 | 18/18 |
| kn | 14/14 | 14/14 |

### By expected label

| Group | Agreement on scored cases | Coverage |
| --- | ---: | ---: |
| couldn't judge | 16/16 | 16/16 |
| not yet | 14/17 | 17/17 |
| said | 17/17 | 17/17 |

### Disagreements

- en-unseen-3 · expected not yet → couldn't judge
- talking-toys-12 · expected not yet → couldn't judge
- maps-and-locations-12 · expected not yet → said
