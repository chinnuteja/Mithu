import Link from "next/link";
import { DuskScene } from "./DuskScene";
import { FolkIcon } from "./FolkArt";
import { Rangoli } from "./Rangoli";
import { ArrowLeftIcon } from "./icons";
import { Logo } from "./TopBar";

export function ComingSoon({ art, eyebrow, title, description, points }: {
  art: "voice" | "teacher";
  eyebrow: string;
  title: string;
  description: string;
  points: string[];
}) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="site-header">
        <Link href="/" aria-label="Mithu home"><Logo /></Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <article className="next-page">
          <div className="next-page-art">
            <DuskScene />
            <Rangoli className="next-rangoli" />
            <div className="next-icon"><FolkIcon kind={art} className="size-[65%]" /></div>
          </div>
          <div className="next-page-copy">
            <p className="eyebrow text-coral-deep">{eyebrow}</p>
            <h1 className="mt-2 font-display text-[clamp(2rem,5vw,3.75rem)] leading-none">{title}</h1>
            <p className="mt-4 text-lg leading-snug text-ink-soft">{description}</p>
            <ul className="mt-5 grid gap-2 text-[1.02rem] font-semibold">
              {points.map((point) => (
                <li key={point} className="flex items-baseline gap-3 border-b border-ink/12 pb-2">
                  <span className="size-1.5 shrink-0 rotate-45 bg-coral" aria-hidden="true" />{point}
                </li>
              ))}
            </ul>
            <p className="mt-5 font-bold text-teal">Coming in the next build</p>
            <Link href="/" className="mt-3 inline-flex min-h-11 items-center gap-2 bg-coral-deep px-4 font-bold text-cream hover:bg-ink">
              <ArrowLeftIcon className="size-5" /> Back to Mithu&apos;s call
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
