"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Journey } from "./Journey";

/** Left half of the first screen: what Mithu is, in 10 seconds of reading. */
export function Hero() {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-col">
      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-leaf-deep ring-1 ring-leaf/15 md:text-[0.8rem]">
        <span className="size-1.5 rounded-full bg-mango" aria-hidden />
        India Runs on Voice · Education
      </span>

      <h1 className="mt-2.5 text-[2rem] font-black leading-[1.05] tracking-tight md:mt-4 md:text-[clamp(2.6rem,4.2vw+0.8rem,4rem)]">
        Your child teaches.
        <br />
        <span className="text-leaf">Mithu learns.</span>
      </h1>

      <p className="mt-3 hidden max-w-[34rem] text-base md:block font-semibold leading-relaxed text-ink-soft md:mt-4 md:text-[1.1rem]">
        A 5-minute voice homework call. Mithu memorised the textbook but understands nothing, so your child has to explain
        it in their own words.
      </p>

      <div className="mt-6 hidden md:block">
        <Journey current={1} />
      </div>

      {/* Call to action: points at the ringing phone */}
      <div className="mt-3 flex items-center gap-3 md:mt-7">
        <p className="rounded-2xl bg-mango-soft px-3.5 py-2 text-sm md:px-4 md:py-3 font-extrabold leading-snug text-ink ring-1 ring-mango/40 md:text-base">
          <span className="md:hidden">↓ Answer the call to see a real homework session (90 sec)</span>
          <span className="hidden md:inline">Answer the call to see a real homework session (90 sec)</span>
        </p>
        <motion.svg
          viewBox="0 0 90 48"
          className="hidden h-12 w-24 shrink-0 text-mango-deep md:block"
          animate={reduce ? undefined : { x: [0, 8, 0] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          aria-hidden
        >
          <path d="M4 30 C 24 4, 52 4, 78 22" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeDasharray="1 9" />
          <path d="M66 14 L 80 23 L 66 32" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        </motion.svg>
      </div>
    </div>
  );
}
