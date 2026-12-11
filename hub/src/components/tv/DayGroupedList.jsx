import { useRef } from 'react';
import { stripLeadingEmoji } from '../../utils/eventIcon';
import { useFitCount } from './useFitCount';
import { formatTime } from './tvData';

// A condensed list of several days: a header per day that has anything on,
// then one line per event (color dot, time, title). Shows "+N more" rather
// than shrinking when it doesn't fit. Used by the week view's "Next week"
// column and multi-day Calendar tiles.
export default function DayGroupedList({ days, eventsFor, calendars, dayLabel, fitKey, emptyText = 'Nothing planned yet' }) {
  const listRef = useRef(null);
  const rows = days.flatMap((day, i) => {
    const events = eventsFor(day);
    if (events.length === 0) return [];
    return [
      { key: `d-${day.toDateString()}`, header: dayLabel ? dayLabel(day, i) : day.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) },
      ...events.map((e) => ({
        key: `${day.toDateString()}-${e.google_id}`,
        color: calendars.find((c) => c.id === e.calendar_id)?.color || e.cal_color || '#4285f4',
        time: e.is_all_day || !e.start_at ? null : formatTime(e.start_at),
        title: stripLeadingEmoji(e.summary || '') || '(untitled)',
      })),
    ];
  });
  const shown   = useFitCount(listRef, `${fitKey}|${rows.map((r) => r.key).join(',')}`);
  const visible = shown === null ? rows : rows.slice(0, shown);
  const hiddenEvents = rows.slice(visible.length).filter((r) => !r.header).length;

  if (rows.length === 0) return <div className="tv-day-free">{emptyText}</div>;

  return (
    <ul className="tv-events tv-later" ref={listRef}>
      {visible.map((r) => (r.header
        ? <li key={r.key} className="tv-later-day">{r.header}</li>
        : (
          <li key={r.key} className="tv-later-event" style={{ '--cal-color': r.color }}>
            <span className="tv-later-dot" />
            <span>{r.time && <span className="tv-muted">{r.time} </span>}{r.title}</span>
          </li>
        )))}
      {hiddenEvents > 0 && <li className="tv-events-more">+{hiddenEvents} more</li>}
    </ul>
  );
}
