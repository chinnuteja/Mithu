/**
 * The mic trust rule: the mic is open only while a scene is on stage and the mic is visibly on.
 *
 * Everything a scene starts (mic tracks, clips, /api/theatre requests, timers) registers here.
 * `endStage()` is the one cleanup every exit calls: Stop, spoken stop, the family timer,
 * Bow Time, back to Show Cards, route changes, a hidden page and unmount.
 * After it runs, late callbacks and late server replies from that stage do nothing.
 */
export type StageEndReason = "stop" | "spoken-stop" | "timer" | "bow" | "show-cards" | "navigate" | "hidden" | "unmount" | "home-show";
type Cleanup = (reason: StageEndReason) => void;

export function createStage() {
  const cleanups = new Set<Cleanup>();
  let generation = 0;
  let lastReason: StageEndReason | undefined;

  /** Run `fn` (with the exit reason) when the stage ends. Returns a function that unregisters it. */
  function onEnd(fn: Cleanup) {
    cleanups.add(fn);
    return () => { cleanups.delete(fn); };
  }

  /** A token for the current stage. `live()` turns false for ever once the stage ends. */
  function claim() {
    const mine = generation;
    return { live: () => mine === generation };
  }

  /** setTimeout that is cancelled by `endStage()`. */
  function later(fn: () => void, ms: number) {
    const token = claim();
    const off = onEnd(() => clearTimeout(timer));
    const timer = setTimeout(() => { off(); if (token.live()) fn(); }, ms);
    return () => { clearTimeout(timer); off(); };
  }

  /** An audio clip that is paused and detached by `endStage()`. */
  function clip(audio: HTMLAudioElement) {
    const off = onEnd(() => { audio.onended = null; audio.pause(); audio.removeAttribute("src"); });
    audio.addEventListener("ended", off, { once: true });
    return audio;
  }

  /**
   * POST to the server for this stage. The request is aborted by `endStage()`, and its
   * result is dropped if the stage ended before it settled, even if the fetch ignored the abort.
   */
  async function request<T>(send: (signal: AbortSignal) => Promise<T>): Promise<{ ok: true; value: T } | { ok: false; stale: boolean }> {
    const token = claim();
    const controller = new AbortController();
    const off = onEnd(() => controller.abort());
    try {
      const value = await send(controller.signal);
      return token.live() && !controller.signal.aborted ? { ok: true, value } : { ok: false, stale: true };
    } catch {
      return { ok: false, stale: !token.live() || controller.signal.aborted };
    } finally {
      off();
    }
  }

  function endStage(reason: StageEndReason) {
    generation++;
    lastReason = reason;
    const pending = [...cleanups];
    cleanups.clear();
    for (const fn of pending) {
      try { fn(reason); } catch { /* One failing cleanup must not keep the mic open. */ }
    }
  }

  return {
    onEnd, claim, later, clip, request, endStage,
    get pending() { return cleanups.size; },
    get lastReason() { return lastReason; },
  };
}

export type Stage = ReturnType<typeof createStage>;
export const stage = createStage();
