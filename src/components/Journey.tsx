import { FolkIcon, type FolkKind } from "./FolkArt";

const STEPS: { icon: FolkKind; text: string }[] = [
  { icon: "book", text: "Teacher picks the chapter once" },
  { icon: "call", text: "Child teaches Mithu on a call" },
  { icon: "voice", text: "Parent gets a voice note in their language" },
  { icon: "teacher", text: "Teacher sees who really understood" },
];

export function Journey() {
  return (
    <ol className="journey grid grid-cols-4" aria-label="How Mithu works">
      {STEPS.map(({ icon, text }, i) => (
        <li key={icon} className="journey-step" aria-current={i === 1 ? "step" : undefined}>
          <span className="journey-icon"><FolkIcon kind={icon} className="size-6" /></span>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}
