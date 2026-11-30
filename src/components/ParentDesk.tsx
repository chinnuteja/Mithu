"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { demoCall } from "@/lib/content";
import { parentNoteFor } from "@/lib/journey";
import { markJourneySeen, useCallResult } from "@/lib/journeyStore";
import type { LiveReport } from "@/lib/live/protocol";
import { DRAW_TOTAL_MS, sceneAt } from "@/lib/scene";
import { formatClock, buildTimeline } from "@/lib/timeline";
import type { IdeaId } from "@/lib/types";
import { ScaleBox } from "./Bits";
import { PencilShavings, Tiffin } from "./DeskObjects";
import { DiagramPage } from "./DiagramPage";
import { DoodleDefs, DoodleIcon, Tape } from "./Doodles";
import { MithuFace } from "./MithuDoodle";
import { JourneyChits } from "./Pitch";
import { LogoSticker } from "./Stickers";

type Language = "hi" | "kn";
const LABELS = Object.fromEntries(demoCall.ideas.map(({ id, childLabel }) => [id, childLabel])) as Record<IdeaId, string>;
const TIMELINE = buildTimeline(demoCall.turns, demoCall.gapMs);
const FINAL_SCENE = sceneAt(TIMELINE, TIMELINE.total);
const BARS = [7, 13, 19, 12, 24, 16, 9, 21, 29, 18, 12, 25, 21, 14, 9, 20, 28, 14, 20, 11, 17, 7, 13, 9];

function VoiceNote({ src, lang, transcript }: { src?: string; lang: Language | "en"; transcript: string }) {
  const player = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [failed, setFailed] = useState(false);
  const playable = Boolean(src && !failed);

  useEffect(() => {
    const audio = player.current;
    return () => audio?.pause();
  }, []);

  function toggle() {
    const audio = player.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => setFailed(true));
    else audio.pause();
  }

  return (
    <div className="voice-note-block">
      {src && <audio ref={player} src={src} preload="metadata" className="hidden"
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setPosition(0); }}
        onError={() => { setPlaying(false); setFailed(true); }}
      />}
      <div className="voice-note-player">
        <button type="button" disabled={!playable} aria-label={playing ? "Pause voice note" : "Play voice note"} onClick={toggle}>
          {playing ? <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4h3v12H6zm5 0h3v12h-3z" fill="currentColor" /></svg> : <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 3v14l10-7z" fill="currentColor" /></svg>}
        </button>
        <div className="voice-wave" aria-hidden="true">
          {BARS.map((height, i) => <span key={i} style={{ "--bar-height": `${height}px` } as CSSProperties} data-passed={duration > 0 && i / BARS.length < position / duration} />)}
        </div>
        <span className="ui w-[54px] shrink-0 text-right text-xs font-bold tabular-nums">{duration ? formatClock((playing ? position : duration) * 1000) : "Voice note"}</span>
      </div>
      {!playable && <p className="ui mt-1 text-sm text-[#625950]">Audio unavailable · transcript below</p>}
      <p className={`voice-transcript ${lang === "kn" ? "kannada" : "ui"}`} lang={lang}>{transcript}</p>
    </div>
  );
}

export function ParentDesk({ audio }: { audio: { hi?: string; kn?: string } }) {
  const result = useCallResult();
  const [language, setLanguage] = useState<Language>("hi");
  const [english, setEnglish] = useState(false);
  const [enlarged, setEnlarged] = useState(false);
  const [delivery, setDelivery] = useState<{ id: string; report: LiveReport | null } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const fallback = useMemo(() => parentNoteFor(result), [result]);
  const liveReport = delivery?.id === result.reportId ? delivery?.report : undefined;
  const note = liveReport ?? fallback;
  const waiting = Boolean(result.reportId && delivery?.id !== result.reportId);
  const labels = result.live ? { sun: "", vapour: "", clouds: "", rain: "", ...result.labels } : LABELS;
  const subject = result.live ? "Your" : "Meena's";
  const scene = useMemo(() => {
    const drawnSince = { ...FINAL_SCENE.drawnSince };
    for (const id of Object.keys(drawnSince) as IdeaId[]) {
      drawnSince[id] = result.explained.includes(id) ? DRAW_TOTAL_MS + 1000 : null;
    }
    const since = { ...FINAL_SCENE.since };
    // Finish the marks that were on the real notebook when this call ended.
    if (result.illustrations) {
      for (const [effect, shown] of Object.entries(result.illustrations)) {
        since[effect as keyof typeof result.illustrations] = shown ? 2000 : null;
      }
    } else if (result.explained.length < 4) {
      since.shabash = since.goldStarSun = since.chaiGlass = since.chaiSteam = null;
    }
    return { ...FINAL_SCENE, since, drawnSince };
  }, [result]);

  useEffect(() => { markJourneySeen(3); }, []);

  const reportId = result.reportId;
  useEffect(() => {
    if (!reportId) return;
    const stop = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const due = Date.now() + 17000;
    async function check() {
      try {
        const response = await fetch("/api/turn", { headers: { Authorization: `Bearer ${reportId}` }, signal: stop.signal, cache: "no-store" });
        if (response.status === 202 && Date.now() < due) {
          timer = setTimeout(() => void check(), 850);
          return;
        }
        if (response.ok && response.status !== 202) {
          const data: { report: LiveReport } = await response.json();
          if (!stop.signal.aborted) setDelivery({ id: reportId!, report: data.report });
          return;
        }
      } catch { /* The local summary is still available. */ }
      if (!stop.signal.aborted) setDelivery({ id: reportId!, report: null });
    }
    void check();
    return () => { stop.abort(); clearTimeout(timer); };
  }, [reportId]);

  function openNotebook() {
    dialog.current?.showModal();
    setEnlarged(true);
  }

  function diagram() {
    return <ScaleBox w={470} h={520}><DiagramPage scene={scene} labels={labels} results={null} notes={[]} now={TIMELINE.total} /></ScaleBox>;
  }

  return (
    <main className="follow-desk parent-desk">
      <DoodleDefs boil={false} />
      <header className="follow-header">
        <Link href="/" aria-label="Mithu home"><LogoSticker /></Link>
        <JourneyChits current={3} compact />
      </header>
      <div className="parent-spread">
        <aside className="parent-side">
          <div className="parent-heading drop">
            <Tape style={{ top: -10, left: "35%", transform: "rotate(-4deg)" }} />
            <div className="chit px-5 py-5">
              <DoodleIcon kind="voice" className="mb-1 size-11" />
              <h1 className="hand text-[clamp(2rem,3.5vw,3.2rem)] font-bold leading-none text-ink">Papa&apos;s voice note</h1>
            </div>
          </div>
          <p className="parent-margin hand font-bold text-redpen">No app, no reading needed. Just listen.</p>
        </aside>

        <article className="parent-handset" aria-label="Papa's phone">
          <div className="parent-phone-screen">
            <header className="parent-chat-header">
              <MithuFace className="size-11" />
              <div><h2 className="hand text-2xl font-bold leading-none text-ink">Mithu</h2><p className="ui leading-none text-[#625950]">To Papa</p></div>
            </header>
            <div className="parent-messages">
              <button type="button" className="notebook-message" onClick={openNotebook} aria-label={result.live ? "Open your notebook page" : "Open Meena's notebook page"}>
                <span className="message-thumbnail" aria-hidden="true">{diagram()}</span>
                <span className="hand text-left text-[19px] font-bold leading-snug text-ink">{subject} notebook <span className="block text-[14px] text-redpen">Open page ↗</span></span>
              </button>

              <div className="language-tabs" role="group" aria-label="Voice note language">
                <button type="button" aria-pressed={language === "hi"} lang="hi" onClick={() => setLanguage("hi")}>हिंदी</button>
                <button type="button" aria-pressed={language === "kn"} lang="kn" className="kannada" onClick={() => setLanguage("kn")}>ಕನ್ನಡ</button>
                <button type="button" aria-disabled="true" className="future-tab" title="Tamil, Telugu, Bengali, Marathi... (live mode)">+ 9 more</button>
              </div>
              {waiting ? <p role="status" className="chit hand py-4 text-center text-lg text-ink">Mithu is writing to Papa…</p> : (
                <VoiceNote key={`${language}-${reportId ?? "demo"}`} lang={english ? "en" : language}
                  src={liveReport
                    ? (language === "hi" ? liveReport.hiAudio : liveReport.knAudio) && `data:audio/mpeg;base64,${language === "hi" ? liveReport.hiAudio : liveReport.knAudio}`
                    : fallback.recorded ? audio[language] : undefined}
                  transcript={english ? note.english : language === "hi" ? note.hindi : note.kannada} />
              )}
              <button type="button" className="translation-tab" aria-pressed={english} onClick={() => setEnglish(!english)}>English translation</button>
            </div>
          </div>
        </article>

        <aside className="parent-next">
          <Link href="/teacher" className="follow-chit hand">Next: the teacher&apos;s morning →</Link>
          <div className="parent-tiffin" aria-hidden="true"><Tiffin /></div>
          <div className="parent-pencil" aria-hidden="true"><PencilShavings /></div>
        </aside>
      </div>

      <dialog ref={dialog} className="notebook-dialog" onClose={() => setEnlarged(false)} aria-label={result.live ? "Your full notebook page" : "Meena's full notebook page"}>
        <form method="dialog" className="flex justify-end pb-2"><button className="follow-chit hand">Close page ×</button></form>
        {enlarged && diagram()}
      </dialog>
    </main>
  );
}
