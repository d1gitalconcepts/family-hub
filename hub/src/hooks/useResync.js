import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

// Every data hook fetches once and then relies on a realtime subscription for
// changes. If the connection drops (Wi-Fi blip, device asleep), changes made
// while it was down are never delivered, and a page left open for days — like
// the TV — quietly goes stale.
//
// useResyncTick() returns a counter that bumps whenever the data may have been
// missed. Add it to a data effect's dependency list and the effect re-runs:
// it refetches and opens a fresh subscription.

const MIN_HIDDEN_MS = 60_000;          // ignore brief tab switches
const SAFETY_NET_MS = 30 * 60_000;     // re-sync now and then regardless
const DEBOUNCE_MS   = 2_000;           // coalesce triggers that fire together
const SLEEP_GAP_MS  = 2 * 60_000;      // a 15s timer late by this much = device slept

let tick = 0;
const listeners = new Set();
let debounceId = null;

function requestResync() {
  clearTimeout(debounceId);
  debounceId = setTimeout(() => {
    tick += 1;
    listeners.forEach((fn) => fn(tick));
  }, DEBOUNCE_MS);
}

let started = false;
function startWatching() {
  if (started) return;
  started = true;

  // Back online after the network dropped.
  window.addEventListener('online', requestResync);

  // Page shown again after being hidden for a while (device woke, tab refocused).
  let hiddenAt = null;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now();
    } else if (hiddenAt && Date.now() - hiddenAt > MIN_HIDDEN_MS) {
      hiddenAt = null;
      requestResync();
    }
  });

  // Realtime socket recovered after missing heartbeats.
  let unhealthy = false;
  supabase.realtime.onHeartbeat((status) => {
    if (status === 'timeout' || status === 'disconnected' || status === 'error') {
      unhealthy = true;
    } else if (status === 'ok' && unhealthy) {
      unhealthy = false;
      requestResync();
    }
  });

  // Page restored from the back/forward cache.
  window.addEventListener('pageshow', (e) => { if (e.persisted) requestResync(); });

  // Device woke from sleep. A tab left in front when the PC sleeps or locks
  // is never "hidden", so the visibility check above misses it — but a timer
  // that ticks every 15s and suddenly sees minutes go by knows it was frozen.
  let lastTick = Date.now();
  setInterval(() => {
    const now = Date.now();
    if (now - lastTick > SLEEP_GAP_MS && document.visibilityState === 'visible') requestResync();
    lastTick = now;
  }, 15_000);

  // Safety net for failures none of the above notice.
  setInterval(() => {
    if (document.visibilityState === 'visible') requestResync();
  }, SAFETY_NET_MS);
}

export function useResyncTick() {
  const [value, setValue] = useState(tick);
  useEffect(() => {
    startWatching();
    listeners.add(setValue);
    return () => listeners.delete(setValue);
  }, []);
  return value;
}
