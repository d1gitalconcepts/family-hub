import { useState, useLayoutEffect } from 'react';

// For a TV list whose text must not shrink: how many of its rows fit in its
// box with one row's height left for a "+N more" line. Returns null when
// everything fits (or before measuring), else the count to show.
//
// `listRef` is the list element (position: relative, so rows' offsetTop is
// measured against it). `sig` must change whenever the rows, the box size or
// the text size may have changed, which triggers a fresh measurement.
export function useFitCount(listRef, sig) {
  // Reset during render when sig changes (React's recommended alternative to
  // a syncing effect); the layout effect then measures the full list.
  const [fit, setFit] = useState({ sig, shown: null });
  if (fit.sig !== sig) setFit({ sig, shown: null });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || fit.sig !== sig || fit.shown !== null) return;
    if (list.clientHeight === 0 || list.scrollHeight <= list.clientHeight + 1) return;
    const rows = Array.from(list.children);
    const moreLine = rows[rows.length - 1].offsetHeight;
    let shown = 0;
    for (const row of rows) {
      if (row.offsetTop + row.offsetHeight > list.clientHeight - moreLine) break;
      shown += 1;
    }
    // Measuring layout and then re-rendering is what layout effects are for;
    // it runs before paint, so the overflowing version is never seen.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFit({ sig, shown: Math.max(shown, 1) });
  }, [listRef, fit, sig]);

  return fit.sig === sig ? fit.shown : null;
}
