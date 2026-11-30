"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Parrot } from "./Parrot";
import { PhoneDownIcon, PhoneIcon } from "./icons";

interface RingingScreenProps {
  declined: boolean;
  onAnswer: () => void;
  onDecline: () => void;
}

export function RingingScreen({ declined, onAnswer, onDecline }: RingingScreenProps) {
  return (
    <div className="relative flex h-full flex-col items-center bg-gradient-to-b from-[#1f7a43] via-[#2a9156] to-[#1d6b47] px-[6cqw] pb-[9cqh] pt-[13cqh] text-white">
      {/* Soft light blobs */}
      <div className="pointer-events-none absolute -left-[20cqw] top-[10cqh] size-[70cqw] rounded-full bg-[#7EDB9C]/25 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -right-[25cqw] bottom-[18cqh] size-[70cqw] rounded-full bg-mango/20 blur-3xl" aria-hidden />

      <div className="relative text-center">
        <p className="text-[9cqw] font-black leading-none tracking-tight">Mithu 🦜</p>
        <p className="mt-[1.6cqh] text-[4.4cqw] font-semibold text-white/80">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={declined ? "declined" : "ringing"}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="inline-block"
            >
              {declined ? "Call declined" : "Homework call…"}
            </motion.span>
          </AnimatePresence>
        </p>
      </div>

      <div className="relative mt-[5cqh] flex flex-1 items-center justify-center">
        {!declined && (
          <>
            <span className="ring-pulse absolute size-[52cqw] rounded-full border-2 border-white/40" aria-hidden />
            <span className="ring-pulse absolute size-[52cqw] rounded-full border-2 border-white/30 [animation-delay:0.9s]" aria-hidden />
          </>
        )}
        <div className="relative size-[60cqw] rounded-full bg-white/12 p-[3cqw] ring-1 ring-white/25 backdrop-blur-sm">
          <div className="size-full overflow-hidden rounded-full bg-gradient-to-b from-cream to-mango-soft shadow-inner">
            <Parrot mood={declined ? "confused" : "idle"} bounce={!declined} className="size-full scale-[1.3]" />
          </div>
        </div>
      </div>

      <div className="relative flex w-full items-start justify-around">
        <div className="flex flex-col items-center gap-[1.4cqh]">
          <motion.button
            type="button"
            onClick={onDecline}
            disabled={declined}
            whileTap={{ scale: 0.9 }}
            className="flex size-[18cqw] min-h-12 min-w-12 items-center justify-center rounded-full bg-berry shadow-lg shadow-black/25 transition-opacity disabled:opacity-50"
            aria-label="Decline call"
          >
            <PhoneDownIcon className="size-[8.5cqw]" />
          </motion.button>
          <span className="text-[3.8cqw] font-semibold text-white/85">Decline</span>
        </div>

        <div className="flex flex-col items-center gap-[1.4cqh]">
          <div className="relative">
            {!declined && <span className="ring-pulse absolute inset-0 rounded-full bg-[#34D27B]" aria-hidden />}
            <motion.button
              type="button"
              onClick={onAnswer}
              disabled={declined}
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.06 }}
              className="relative flex size-[18cqw] min-h-12 min-w-12 items-center justify-center rounded-full bg-[#34D27B] shadow-lg shadow-black/25 transition-opacity disabled:opacity-50"
              aria-label="Answer call"
            >
              <PhoneIcon className={`size-[8.5cqw] ${declined ? "" : "wiggle"}`} />
            </motion.button>
          </div>
          <span className="text-[3.8cqw] font-semibold text-white/85">Answer</span>
        </div>
      </div>
    </div>
  );
}
