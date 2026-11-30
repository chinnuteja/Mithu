"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { MithuDoodle } from "./MithuDoodle";

export type BookState = "closed" | "opening" | "open";

/** Where the book sits on the 1440×800 desk: the right page's top-left corner. */
export const BOOK = { x: 755, y: 72, w: 470, h: 520 };
const CLOSED = { x: -165, y: 66, rotate: 2.5, scale: 0.86 };

/** The brown-paper cover with a handwritten name label and a Mithu sticker. */
export function NotebookCover() {
  return (
    <div className="kraft relative h-full w-full overflow-hidden" style={{ borderRadius: "3px 8px 8px 3px" }}>
      <div className="absolute inset-y-0 left-0 w-[14px] bg-gradient-to-r from-black/25 to-transparent" aria-hidden />
      <div className="drop absolute left-[86px] top-[150px] w-[300px] -rotate-2">
        <div className="rounded-[10px] border-[3px] border-[#3a6fd0] bg-white px-6 pb-4 pt-3" style={{ boxShadow: "inset 0 0 0 3px #fff, inset 0 0 0 4.5px #3a6fd0" }}>
          {[
            ["Name", "Meena"],
            ["Class", "4"],
            ["Subject", "EVS"],
          ].map(([k, v]) => (
            <p key={k} className="flex items-end gap-2 border-b border-[#9db8e3] py-1">
              <span className="ui w-[68px] text-[13px] font-semibold uppercase tracking-wider text-[#3a6fd0]">{k}:</span>
              <span className="hand text-[27px] font-bold leading-none text-ink">{v}</span>
            </p>
          ))}
        </div>
      </div>
      <div className="absolute left-[250px] top-[330px] rotate-[8deg]">
        <div className="drop rounded-[22px] bg-white p-1.5">
          <div className="paper rounded-[18px] px-2 pt-1">
            <MithuDoodle mood="idle" perch={false} className="h-[120px] w-[104px]" />
          </div>
        </div>
      </div>
      <p className="hand absolute bottom-6 left-10 -rotate-3 text-[22px] text-[#f3e1c4]/80">Homework ✓</p>
    </div>
  );
}

interface Props {
  state: BookState;
  left: ReactNode;
  right: ReactNode;
  className?: string;
}

/** The notebook on the desk: closed in the ringing state, cover flips open on Answer. */
export function Notebook({ state, left, right, className }: Props) {
  const closed = state === "closed";
  return (
    <motion.div
      className={`flip-scene absolute ${className ?? ""}`}
      style={{ left: BOOK.x, top: BOOK.y, width: BOOK.w, height: BOOK.h, transformOrigin: "0 0" }}
      initial={false}
      animate={closed ? CLOSED : { x: 0, y: 0, rotate: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.3, 0.7, 0.3, 1] }}
    >
      {/* Right page (under the cover until it opens) */}
      <div className="nb-shadow absolute inset-0">{closed ? <div className="nb-page" /> : right}</div>

      {/* Left page appears once the cover has landed */}
      {state === "open" && <div className="nb-shadow absolute top-0 h-full w-full" style={{ left: -BOOK.w }}>{left}</div>}

      {state !== "open" && (
        <motion.div
          className="flip-card absolute inset-0"
          initial={false}
          animate={{ rotateY: state === "opening" ? -180 : 0 }}
          transition={{ duration: 0.7, delay: 0.45, ease: [0.45, 0.05, 0.35, 1] }}
        >
          <div className="flip-face nb-shadow">
            <NotebookCover />
          </div>
          <div className="flip-face flip-back">
            <div className="nb-page" />
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
