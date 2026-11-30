import type { ReactNode } from "react";
import { DuskScene } from "./DuskScene";

interface PhoneFrameProps {
  children: ReactNode;
}

/** A modern phone drawn entirely in CSS: bezel, side buttons, island, status bar. */
export function PhoneFrame({ children }: PhoneFrameProps) {
  return (
    <div className="phone-size relative">
      {/* Side buttons */}
      <span className="absolute -left-[3px] top-[18%] h-[6%] w-[4px] rounded-l bg-[#2a2e33]" aria-hidden />
      <span className="absolute -left-[3px] top-[27%] h-[9%] w-[4px] rounded-l bg-[#2a2e33]" aria-hidden />
      <span className="absolute -right-[3px] top-[24%] h-[12%] w-[4px] rounded-r bg-[#2a2e33]" aria-hidden />

      <div className="phone-bezel absolute inset-0 rounded-[2.7rem] p-[9px] ring-1 ring-[#402940]/50">
        <div className="phone-screen relative h-full w-full overflow-hidden rounded-[2.22rem]">
          <DuskScene />
          {children}

          {/* Status bar + dynamic island float above the screen content */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-30 flex h-[6.5cqh] items-center justify-between px-[7cqw] text-[3.6cqw] font-bold text-[#FFF0CF]"
            aria-hidden
          >
            <span>9:41</span>
            <span className="flex items-center gap-[1.2cqw]">
              <svg viewBox="0 0 18 12" className="h-[2.8cqw] w-auto" fill="currentColor">
                <rect x="0" y="8" width="3" height="4" rx="1" />
                <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
                <rect x="10" y="3" width="3" height="9" rx="1" />
                <rect x="15" y="0" width="3" height="12" rx="1" />
              </svg>
              <svg viewBox="0 0 26 12" className="h-[2.8cqw] w-auto" fill="none" stroke="currentColor">
                <rect x="0.75" y="0.75" width="21.5" height="10.5" rx="3" strokeWidth="1.5" opacity="0.5" />
                <rect x="2.5" y="2.5" width="15" height="7" rx="1.6" fill="currentColor" stroke="none" />
                <rect x="23.5" y="4" width="1.8" height="4" rx="0.9" fill="currentColor" stroke="none" opacity="0.5" />
              </svg>
            </span>
          </div>
          <div className="pointer-events-none absolute left-1/2 top-[1.6cqh] z-30 h-[3.6cqh] w-[30cqw] -translate-x-1/2 rounded-full bg-black" aria-hidden />
        </div>
      </div>
    </div>
  );
}
