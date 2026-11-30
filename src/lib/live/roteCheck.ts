import { TEXTBOOK_LINES } from "./mithuPrompt";

export function words(text: string): string[] {
  return text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) ?? [];
}

export function overlap(transcript: string, reference: string): number {
  const expected = words(reference);
  if (!expected.length) return 0;
  const counts = new Map<string, number>();
  for (const word of words(transcript)) counts.set(word, (counts.get(word) ?? 0) + 1);
  let shared = 0;
  for (const word of expected) {
    const remaining = counts.get(word) ?? 0;
    if (!remaining) continue;
    counts.set(word, remaining - 1);
    shared++;
  }
  return shared / expected.length;
}

export function isTextbookRote(transcript: string): boolean {
  return TEXTBOOK_LINES.some((line) => overlap(transcript, line) >= 0.6);
}

/** How close the transcript comes to any textbook line (0..1). */
export function textbookOverlap(transcript: string): number {
  return Math.max(0, ...TEXTBOOK_LINES.map((line) => overlap(transcript, line)));
}

export function literalChildLabel(label: string, transcript: string): string | null {
  const phrase = words(label);
  if (phrase.length < 2 || phrase.length > 5 || label.length > 65) return null;
  const original = transcript.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) ?? [];
  const normalized = original.map((word) => words(word)[0]);
  const start = normalized.findIndex((_, i) => phrase.every((word, j) => word === normalized[i + j]));
  return start < 0 ? null : original.slice(start, start + phrase.length).join(" ");
}
