import Link from "next/link";
import { ArrowLeftIcon } from "./icons";
import { Logo } from "./TopBar";

interface ComingSoonProps {
  emoji: string;
  eyebrow: string;
  title: string;
  description: string;
  points: string[];
}

/** Placeholder for the parent and teacher views, styled like the real product. */
export function ComingSoon({ emoji, eyebrow, title, description, points }: ComingSoonProps) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="mx-auto flex h-14 w-full max-w-[1320px] items-center px-4 md:px-8">
        <Link href="/" aria-label="Mithu home">
          <Logo />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-10">
        <div className="w-full max-w-xl rounded-[2rem] bg-white/85 p-8 text-center shadow-lift ring-1 ring-ink/5 md:p-10">
          <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-leaf-soft text-5xl" aria-hidden>
            {emoji}
          </div>
          <p className="mt-6 text-xs font-extrabold uppercase tracking-wider text-leaf-deep">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight md:text-4xl">{title}</h1>
          <p className="mt-3 text-base font-semibold leading-relaxed text-ink-soft">{description}</p>
          <ul className="mx-auto mt-6 flex max-w-md flex-col gap-2 text-left">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-2.5 rounded-2xl bg-cream px-4 py-3 text-[0.95rem] font-bold">
                <span className="mt-0.5 text-leaf" aria-hidden>
                  ✦
                </span>
                {p}
              </li>
            ))}
          </ul>
          <span className="mt-6 inline-block rounded-full bg-mango-soft px-4 py-1.5 text-sm font-extrabold text-[#9a5b00] ring-1 ring-mango/40">
            Coming in the next build
          </span>
          <div className="mt-8">
            <Link
              href="/"
              className="inline-flex h-12 items-center gap-2 rounded-2xl bg-leaf px-6 text-base font-extrabold text-white shadow-lg shadow-leaf/25 transition hover:bg-leaf-deep"
            >
              <ArrowLeftIcon className="size-5" /> Back to Mithu&apos;s call
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
