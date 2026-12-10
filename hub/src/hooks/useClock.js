import { useState, useEffect } from 'react';

// Re-renders the caller once a minute (on the minute) with the current time.
// The hub can sit open for days on a wall display, so anything derived from
// "now" (today's column, past-event dimming, the current forecast hour) has to
// be recomputed on a timer rather than only when the page loads.
//
// Timers can be throttled or paused while a device sleeps, so the clock also
// re-reads the time as soon as the page becomes visible again.
export function useClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timeoutId;
    function schedule() {
      const msToNextMinute = 60_000 - (Date.now() % 60_000) + 50;
      timeoutId = setTimeout(() => {
        setNow(new Date());
        schedule();
      }, msToNextMinute);
    }
    function onVisible() {
      if (document.visibilityState !== 'visible') return;
      clearTimeout(timeoutId);
      setNow(new Date());
      schedule();
    }
    schedule();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return now;
}
