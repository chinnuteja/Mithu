import type { IdeaId } from "@/lib/types";

export type FolkKind = IdeaId | "book" | "call" | "voice" | "teacher" | "rote" | "feather" | "tv" | "question" | "chai" | "watch" | "child";

export const IDEA_INK: Record<IdeaId, string> = {
  sun: "#F2B705",
  vapour: "#0F7C7A",
  clouds: "#8E80C3",
  rain: "#578BCD",
};

export function FolkMark({ kind }: { kind: FolkKind }) {
  switch (kind) {
    case "sun":
      return <><circle cx="16" cy="16" r="5.1" fill="currentColor" stroke="none" /><path d="M13 16q3-3 6 0M14 18q2-1 4 0" stroke="#FBF3E4" strokeWidth=".8" /><circle cx="16" cy="16" r="9" fill="none" strokeDasharray=".1 4.6" strokeWidth="2.1" /></>;
    case "vapour":
      return <><path d="M5 23c6-4 21 0 21-7 0-4-7-6-11-3-3 2-1 5 3 4M8 16c1-5 6-8 11-8M6 26h11" /><path d="M11 11l3-2M23 6h.1M22 25h.1" strokeWidth="2.5" /></>;
    case "clouds":
      return <><path d="M5 20a4 4 0 0 1 4-5c.4-4 6-6 9.2-2.3 4-1.7 8 1 8.2 4.3 2 1 1.8 4.3 0 5H6.5L5 20Z" /><path d="M8 19c4 2 6-2 10-1 2 .5 3 2 6 1M13 8h.1M17 7h.1M21 8h.1" /></>;
    case "rain":
      return <><path d="M11 7c-1.3 2.7-5 6-5 8.8a5 5 0 0 0 10 0c0-2.8-3.7-6.1-5-8.8ZM23 13c-1.4 2.6-4 5.2-4 7.5a4 4 0 1 0 8 0c0-2.3-2.6-4.9-4-7.5Z" /><path d="M9 16q.3 2 2 2.6M22 21l1 1M13 26h.1M18 7h.1M24 8h.1" /></>;
    case "book":
      return <><path d="M16 9C12 6 8 6 4 8v15c4-2 8-2 12 1 4-3 8-3 12-1V8c-4-2-8-2-12 1Z M16 9v15M8 12l4 .5m-4 4 4 .5m8-4.5 4-.5m-4 5 4-.5" /><path d="M16 4h.1M8 26h.1M24 26h.1" strokeWidth="2.4" /></>;
    case "call":
      return <><rect x="9" y="5" width="14" height="22" rx="2" /><path d="M14 9h4m-3 14h2M14 13c1 3 2 4 5 5M4 12v7m24-7v7" /><path d="M6 8h.1M26 23h.1M6 23h.1M26 8h.1" strokeWidth="2" /></>;
    case "voice":
      return <><path d="M5 8h22l1 13H13l-6 5 1-5H4L5 8Z" /><path d="M9 15h.1m3-2v4m4-6v8m4-6v4m4-2h.1" /></>;
    case "teacher":
      return <><path d="M5 7h22v15H5zM11 27l5-5 5 5M9 18l4-4 4 1 6-5" /><path d="M9 11h.1M12 11h.1M23 18h.1" strokeWidth="2" /></>;
    case "rote":
      return <><path d="M7 15a9 9 0 0 1 15-6l3 3m-5 0h5V7M25 17a9 9 0 0 1-15 6l-3-3m5 0H7v5" /><path d="M14 14h4m-4 4h4" /></>;
    case "feather":
      return <><path d="M6 27C8 15 15 7 27 5c-1 13-8 20-18 19m-3 3L22 10M12 19l-.2-4m4 1 5 .2m-3-3 .3-4m-8 14 5 .5" /></>;
    case "tv":
      return <><path d="M5 11h22v13H5zm7 13-2 3m10-3 2 3m-5-16 5-6m-5 6-6-5m-3 12 4-2 4 3 3-4 4 2" /></>;
    case "question":
      return <><path d="M10 11a6 6 0 1 1 8 6c-2 1-2 1.5-2 3" /><circle cx="16" cy="24" r="1.1" fill="currentColor" /><path d="M5 11h.1M26 10h.1M25 23h.1" /></>;
    case "chai":
      return <><path d="M7 15h15v5a5 5 0 0 1-5 5h-5a5 5 0 0 1-5-5v-5Zm15 2h3a2.5 2.5 0 0 1 0 5h-3M5 28h22M12 11c3-2-2-3 0-6m6 6c3-3-2-4 0-7" /></>;
    case "child":
      return <><path d="M7 26c1-6 5-8 9-8s8 2 9 8M10 12a6 6 0 1 1 12 0c0 5-3 7-6 7s-6-2-6-7Z" /><path d="M12 11c4 0 6-2 7-4m-5 8h.1m4 0h.1" /></>;
    case "watch":
      return <><path d="M4 16c7-10 17-10 24 0-7 10-17 10-24 0Z" /><circle cx="16" cy="16" r="4" /><path d="M16 5h.1M16 27h.1" /></>;
  }
}

export function FolkIcon({ kind, className }: { kind: FolkKind; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <FolkMark kind={kind} />
    </svg>
  );
}
