# Explanation grading evaluation

96 synthetic transcript fixtures, including 30 written after the grader prompt was fixed. This measures agreement with authored labels.

## Core · 21/66

### By language

| Group | Agreement |
| --- | ---: |
| en | 7/22 |
| hi | 7/22 |
| kn | 7/22 |

### By expected label

| Group | Agreement |
| --- | ---: |
| couldn't judge | 21/21 |
| not yet | 0/27 |
| said | 0/18 |

Provider or schema fallback: 54 HTTP 429. These rows returned couldn’t judge and are included in the totals.

### Disagreements

- en-1 · expected said → couldn't judge (HTTP 429)
- en-2 · expected said → couldn't judge (HTTP 429)
- en-3 · expected not yet → couldn't judge (HTTP 429)
- en-4 · expected not yet → couldn't judge (HTTP 429)
- en-5 · expected not yet → couldn't judge (HTTP 429)
- en-6 · expected not yet → couldn't judge (HTTP 429)
- en-10 · expected not yet → couldn't judge (HTTP 429)
- en-11 · expected said → couldn't judge (HTTP 429)
- en-12 · expected said → couldn't judge (HTTP 429)
- en-13 · expected not yet → couldn't judge (HTTP 429)
- en-14 · expected not yet → couldn't judge (HTTP 429)
- en-15 · expected not yet → couldn't judge (HTTP 429)
- en-19 · expected said → couldn't judge (HTTP 429)
- en-20 · expected not yet → couldn't judge (HTTP 429)
- en-21 · expected said → couldn't judge (HTTP 429)
- hi-1 · expected said → couldn't judge (HTTP 429)
- hi-2 · expected said → couldn't judge (HTTP 429)
- hi-3 · expected not yet → couldn't judge (HTTP 429)
- hi-4 · expected not yet → couldn't judge (HTTP 429)
- hi-5 · expected not yet → couldn't judge (HTTP 429)
- hi-6 · expected not yet → couldn't judge (HTTP 429)
- hi-10 · expected not yet → couldn't judge (HTTP 429)
- hi-11 · expected said → couldn't judge (HTTP 429)
- hi-12 · expected said → couldn't judge (HTTP 429)
- hi-13 · expected not yet → couldn't judge (HTTP 429)
- hi-14 · expected not yet → couldn't judge (HTTP 429)
- hi-15 · expected not yet → couldn't judge (HTTP 429)
- hi-19 · expected said → couldn't judge (HTTP 429)
- hi-20 · expected not yet → couldn't judge (HTTP 429)
- hi-21 · expected said → couldn't judge (HTTP 429)
- kn-1 · expected said → couldn't judge (HTTP 429)
- kn-2 · expected said → couldn't judge (HTTP 429)
- kn-3 · expected not yet → couldn't judge (HTTP 429)
- kn-4 · expected not yet → couldn't judge (HTTP 429)
- kn-5 · expected not yet → couldn't judge (HTTP 429)
- kn-6 · expected not yet → couldn't judge (HTTP 429)
- kn-10 · expected not yet → couldn't judge (HTTP 429)
- kn-11 · expected said → couldn't judge (HTTP 429)
- kn-12 · expected said → couldn't judge (HTTP 429)
- kn-13 · expected not yet → couldn't judge (HTTP 429)
- kn-14 · expected not yet → couldn't judge (HTTP 429)
- kn-15 · expected not yet → couldn't judge (HTTP 429)
- kn-19 · expected said → couldn't judge (HTTP 429)
- kn-20 · expected not yet → couldn't judge (HTTP 429)
- kn-21 · expected said → couldn't judge (HTTP 429)

## Unseen · 12/30

### By language

| Group | Agreement |
| --- | ---: |
| en | 4/10 |
| hi | 4/10 |
| kn | 4/10 |

### By expected label

| Group | Agreement |
| --- | ---: |
| couldn't judge | 12/12 |
| not yet | 0/12 |
| said | 0/6 |

Provider or schema fallback: 24 HTTP 429. These rows returned couldn’t judge and are included in the totals.

### Disagreements

- en-unseen-1 · expected said → couldn't judge (HTTP 429)
- en-unseen-2 · expected not yet → couldn't judge (HTTP 429)
- en-unseen-3 · expected not yet → couldn't judge (HTTP 429)
- en-unseen-6 · expected said → couldn't judge (HTTP 429)
- en-unseen-7 · expected not yet → couldn't judge (HTTP 429)
- en-unseen-8 · expected not yet → couldn't judge (HTTP 429)
- hi-unseen-1 · expected said → couldn't judge (HTTP 429)
- hi-unseen-2 · expected not yet → couldn't judge (HTTP 429)
- hi-unseen-3 · expected not yet → couldn't judge (HTTP 429)
- hi-unseen-6 · expected said → couldn't judge (HTTP 429)
- hi-unseen-7 · expected not yet → couldn't judge (HTTP 429)
- hi-unseen-8 · expected not yet → couldn't judge (HTTP 429)
- kn-unseen-1 · expected said → couldn't judge (HTTP 429)
- kn-unseen-2 · expected not yet → couldn't judge (HTTP 429)
- kn-unseen-3 · expected not yet → couldn't judge (HTTP 429)
- kn-unseen-6 · expected said → couldn't judge (HTTP 429)
- kn-unseen-7 · expected not yet → couldn't judge (HTTP 429)
- kn-unseen-8 · expected not yet → couldn't judge (HTTP 429)

The first run returned 38/66 core and 12/30 unseen before service failure reporting was added. The second run hit quota limits on every model-bound row. These runs cannot estimate the model’s grading accuracy.
