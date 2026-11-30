import Link from "next/link";
import { DoodleDefs, DoodleIcon, Stamp, Tape } from "./Doodles";
import { LogoSticker } from "./Stickers";

interface ComingSoonProps {
  art: "voice" | "teacher";
  eyebrow: string;
  title: string;
  description: string;
  points: string[];
}

/** Placeholder for the parent and teacher views: a notebook page on the same desk. */
export function ComingSoon({ art, eyebrow, title, description, points }: ComingSoonProps) {
  return (
    <div className="flex min-h-svh flex-col">
      <DoodleDefs boil={false} />
      <header className="px-5 pt-4">
        <Link href="/" aria-label="Mithu home" className="inline-block">
          <LogoSticker />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <article className="nb-shadow relative w-full max-w-[640px] -rotate-1">
          <div className="nb-sheet px-6 pb-10 pt-16 sm:pl-[104px] sm:pr-10">
            <DoodleIcon kind={art} className="absolute right-8 top-12 h-24 w-24 rotate-6 sm:h-28 sm:w-28" />
            <p className="ui text-[13px] font-semibold uppercase tracking-[0.2em] text-[#8aa6d6]">{eyebrow}</p>
            <h1 className="hand mt-1 max-w-[16ch] text-[42px] font-bold leading-[1.05] text-ink sm:text-[52px]">{title}</h1>
            <p className="hand mt-4 max-w-[46ch] text-[20px] leading-[1.4] text-[#2a3a78]">{description}</p>
            <ul className="mt-5 flex flex-col gap-1">
              {points.map((p) => (
                <li key={p} className="hand flex gap-3 text-[20px] leading-[1.4] text-ink">
                  <span className="font-bold text-redpen" aria-hidden>
                    ✓
                  </span>
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap items-center gap-8">
              <Stamp rotate={-7} size={26}>
                Coming in the next build
              </Stamp>
              <Link href="/" className="drop relative inline-block rotate-2 transition hover:-translate-y-0.5">
                <span className="chit hand block px-6 py-3 text-[22px] font-bold text-ink">← Back to Mithu&apos;s call</span>
              </Link>
            </div>
          </div>
          <Tape style={{ left: "44%", top: -12, transform: "rotate(-3deg)" }} />
        </article>
      </main>
    </div>
  );
}
