import { useState, useLayoutEffect, useRef } from 'react';
import BadgeCircle from '../BadgeCircle';
import { stripLeadingEmoji, eventEmoji } from '../../utils/eventIcon';

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function hasEnded(event, now) {
  if (event.end_at) return new Date(event.end_at) < now;
  return false;
}

// A vertical list of events at TV size. Text never shrinks: if the list is
// taller than its box, it shows as many events as fit plus a "+N more" line.
//
// `fitKey` should change whenever the box or text size may have changed
// (e.g. the screen became visible), so the list re-measures.
export default function TvEventList({ events, calendarsById, iconRules, iconRulesOverride, now, fitKey, compact = false }) {
  const listRef = useRef(null);
  const sig = `${fitKey}|${events.map((e) => e.google_id).join(',')}`;
  // How many events to show; null = all, until measured. Reset whenever the
  // events or the box change (state adjusted during render, React's
  // recommended alternative to a syncing effect).
  const [fit, setFit] = useState({ sig, shown: null });
  if (fit.sig !== sig) setFit({ sig, shown: null });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || fit.shown !== null) return;
    if (list.clientHeight === 0 || list.scrollHeight <= list.clientHeight + 1) return;
    // Keep one line free for "+N more": the last item is about that tall.
    const items = Array.from(list.children);
    const moreLine = items[items.length - 1].offsetHeight;
    let shown = 0;
    for (const item of items) {
      if (item.offsetTop + item.offsetHeight > list.clientHeight - moreLine) break;
      shown += 1;
    }
    // Measuring layout and then re-rendering is what layout effects are for;
    // it runs before paint, so the overflowing version is never seen.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFit({ sig, shown: Math.max(shown, 1) });
  }, [fit, sig]);

  const visible = fit.shown === null ? events : events.slice(0, fit.shown);
  const hidden  = events.length - visible.length;

  return (
    <ul className={`tv-events${compact ? ' tv-events--compact' : ''}`} ref={listRef}>
      {visible.map((e) => {
        const cal   = calendarsById[e.calendar_id] || {};
        const title = stripLeadingEmoji(e.summary || '') || '(untitled)';
        const emoji = eventEmoji(title, iconRules, iconRulesOverride, cal.emoji || null);
        const time  = e.is_all_day || !e.start_at ? null : formatTime(e.start_at);
        return (
          <li
            key={e.google_id}
            className={`tv-event${hasEnded(e, now) ? ' tv-event--past' : ''}`}
            style={{ '--cal-color': cal.color || e.cal_color || '#4285f4' }}
          >
            <BadgeCircle color="var(--cal-color)" emoji={emoji} abbrev={cal.abbrev || null} />
            <div className="tv-event-text">
              <div className="tv-event-title">{title}</div>
              {time && <div className="tv-event-time">{time}</div>}
            </div>
          </li>
        );
      })}
      {hidden > 0 && <li className="tv-events-more">+{hidden} more</li>}
    </ul>
  );
}
