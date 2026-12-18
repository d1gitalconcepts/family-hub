import { useRef } from 'react';
import BadgeCircle from '../BadgeCircle';
import { stripLeadingEmoji, eventEmoji } from '../../utils/eventIcon';
import { useFitCount } from './useFitCount';
import { formatTime } from './tvData';
import { useConfig } from '../../hooks/useConfig';
import { FlightTvLine } from '../FlightStatus';

function hasEnded(event, now) {
  if (event.end_at) return new Date(event.end_at) < now;
  return false;
}

// A vertical list of events at TV size. Text never shrinks: if the list is
// taller than its box, it shows as many events as fit plus a "+N more" line.
//
// `tagFor(event)` may return a short label (e.g. whose event it is) shown
// beside the time. `fitKey` should change whenever the box or text size may
// have changed (e.g. the screen became visible), so the list re-measures.
export default function TvEventList({ events, calendarsById, iconRules, iconRulesOverride, now, fitKey, tagFor, compact = false }) {
  const listRef = useRef(null);
  const [flights] = useConfig('flight_status');
  const shown   = useFitCount(listRef, `${fitKey}|${events.map((e) => e.google_id).join(',')}`);
  const visible = shown === null ? events : events.slice(0, shown);
  const hidden  = events.length - visible.length;

  return (
    <ul className={`tv-events${compact ? ' tv-events--compact' : ''}`} ref={listRef}>
      {visible.map((e) => {
        const cal   = calendarsById[e.calendar_id] || {};
        const title = stripLeadingEmoji(e.summary || '') || '(untitled)';
        const emoji = eventEmoji(title, iconRules, iconRulesOverride, cal.emoji || null);
        const time  = e.is_all_day || !e.start_at ? null : formatTime(e.start_at);
        const tag   = tagFor?.(e);
        const meta  = [time, tag].filter(Boolean).join(' · ');
        return (
          <li
            key={e.google_id}
            className={`tv-event${hasEnded(e, now) ? ' tv-event--past' : ''}`}
            style={{ '--cal-color': cal.color || e.cal_color || '#4285f4' }}
          >
            <BadgeCircle color="var(--cal-color)" emoji={emoji} abbrev={cal.abbrev || null} />
            <div className="tv-event-text">
              <div className="tv-event-title">{title}</div>
              {meta && <div className="tv-event-time">{meta}</div>}
              {flights?.[e.google_id] && <FlightTvLine flight={flights[e.google_id]} now={now} />}
            </div>
          </li>
        );
      })}
      {hidden > 0 && <li className="tv-events-more">+{hidden} more</li>}
    </ul>
  );
}
