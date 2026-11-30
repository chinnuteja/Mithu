import type { ComponentType, SVGProps } from "react";
import { BookIcon, ChartIcon, PhoneIcon, VoiceNoteIcon } from "./icons";

const STEPS: { icon: ComponentType<SVGProps<SVGSVGElement>>; text: string }[] = [
  { icon: BookIcon, text: "Teacher picks the chapter once" },
  { icon: PhoneIcon, text: "Child teaches Mithu on a call" },
  { icon: VoiceNoteIcon, text: "Parent gets a voice note in their language" },
  { icon: ChartIcon, text: "Teacher sees who really understood" },
];

/** The 4-step product journey; `current` is the step the demo shows. */
export function Journey({ current = 1 }: { current?: number }) {
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="How Mithu works">
      {STEPS.map((s, i) => {
        const active = i === current;
        const Icon = s.icon;
        return (
          <li
            key={s.text}
            className={`relative flex flex-col gap-2 rounded-2xl p-3 transition ${
              active ? "bg-leaf text-white shadow-lift" : "bg-white/70 text-ink ring-1 ring-ink/5"
            }`}
            aria-current={active ? "step" : undefined}
          >
            <div className="flex items-center justify-between">
              <span
                className={`flex size-8 items-center justify-center rounded-xl ${active ? "bg-white/20" : "bg-leaf-soft text-leaf-deep"}`}
              >
                <Icon className="size-[1.1rem]" />
              </span>
              <span className={`text-xs font-black ${active ? "text-white/70" : "text-ink/30"}`}>{i + 1}</span>
            </div>
            <p className="text-[0.82rem] font-bold leading-snug">{s.text}</p>
            {active && (
              <span className="absolute -top-2.5 right-2 rounded-full bg-mango px-2 py-0.5 text-[0.65rem] font-black uppercase tracking-wider text-ink shadow-sm">
                Demo
              </span>
            )}
            {i < STEPS.length - 1 && (
              <span className="absolute -right-[0.55rem] top-1/2 z-10 -translate-y-1/2 text-xs font-black text-ink/25" aria-hidden>
                ›
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
