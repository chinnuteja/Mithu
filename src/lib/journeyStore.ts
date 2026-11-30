"use client";

import { useMemo, useSyncExternalStore } from "react";
import { DEFAULT_RESULT, parseCallResult, type CallResult } from "./journey";

const RESULT_KEY = "mithu.call-result.v1";
const SEEN_KEY = "mithu.journey-seen.v1";
const SYNC = "mithu-journey-change";
const DEFAULT_JSON = JSON.stringify(DEFAULT_RESULT);

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(SYNC, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(SYNC, listener);
  };
}

function read(key: string) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

function save(key: string, value: string) {
  try {
    if (read(key) === value) return;
    window.localStorage.setItem(key, value);
    window.dispatchEvent(new Event(SYNC));
  } catch {
    // The default demo is still available when storage is blocked.
  }
}

export function useCallResult() {
  const raw = useSyncExternalStore(subscribe, () => read(RESULT_KEY) ?? DEFAULT_JSON, () => DEFAULT_JSON);
  return useMemo(() => parseCallResult(raw), [raw]);
}

export function saveCallResult(result: CallResult) {
  save(RESULT_KEY, JSON.stringify(result));
}

export function useSeenJourney() {
  return useSyncExternalStore(subscribe, () => read(SEEN_KEY) ?? "", () => "");
}

export function markJourneySeen(step: number) {
  const old = read(SEEN_KEY) ?? "";
  if (!old.includes(String(step))) save(SEEN_KEY, old + step);
}
