import { useRef } from 'react';
import { useWeekData } from '../../hooks/useWeekData';
import { forecastForDay } from '../../utils/sectionEvents';
import { stripLeadingEmoji } from '../../utils/eventIcon';
import { wmo } from '../../utils/wmo';
import TvEventList from './TvEventList';
import { useFitCount } from './useFitCount';
import { startOfDay, calendarsById, eventsForDay, formatTime, planWeekAhead } from './tvData';

function LaterList({ data, days, fitKey }) {
  const listRef = useRef(null);
  const rows = days.flatMap((day) => {
    const events = eventsForDay(data, day);
    if (events.length === 0) return [];
    return [
      { key: `d-${day.toDateString()}`, header: day.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) },
      ...events.map((e) => ({
        key: `${day.toDateString()}-${e.google_id}`,
        color: data.calendars.find((c) => c.id === e.calendar_id)?.color || e.cal_color || '#4285f4',
        time: e.is_all_day || !e.start_at ? null : formatTime(e.start_at),
        title: stripLeadingEmoji(e.summary || '') || '(untitled)',
      })),
    ];
  });
  const shown   = useFitCount(listRef, `${fitKey}|${rows.map((r) => r.key).join(',')}`);
  const visible = shown === null ? rows : rows.slice(0, shown);
  const hiddenEvents = rows.slice(visible.length).filter((r) => !r.header).length;

  if (rows.length === 0) return <div className="tv-day-free">Nothing planned yet</div>;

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

// The week ahead: a column per day through Sunday, then a condensed column
// for the following week (see planWeekAhead).
export default function TvWeekScreen({ profile, now, fitKey, settings }) {
  const today = startOfDay(now);
  const plan  = planWeekAhead(today, settings.maxDayColumns);
  const data  = useWeekData(profile, plan.all);
  const cals  = calendarsById(data.calendars);

  const template = [
    ...plan.columns.map(() => 'minmax(0, 1fr)'),
    ...(plan.later.length ? ['minmax(0, 1.3fr)'] : []),
  ].join(' ');

  return (
    <div className="tv-screen">
      <div className="tv-days" style={{ gridTemplateColumns: template }}>
        {plan.columns.map((day, i) => {
          const forecast = forecastForDay(data.forecast, day);
          const rotation = data.rotationByDay[i] || [];
          const events   = eventsForDay(data, day);
          return (
            <section key={day.toDateString()} className="tv-panel tv-day">
              <div className="tv-day-head">
                <div className="tv-day-name">
                  {i === 0 ? 'Tomorrow' : day.toLocaleDateString([], { weekday: 'long' })}
                </div>
                <div className="tv-day-meta">
                  <span>{day.toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                  {forecast && (
                    <span>{wmo(forecast.code).emoji} {forecast.high}°<span className="tv-muted">/{forecast.low}°</span></span>
                  )}
                </div>
                {rotation.length > 0 && (
                  <div className="tv-pills">
                    {rotation.map((r) => <span key={r.id} className="tv-pill">{r.label}</span>)}
                  </div>
                )}
              </div>
              {events.length === 0
                ? <div className="tv-day-free">Nothing planned</div>
                : (
                  <TvEventList
                    events={events}
                    calendarsById={cals}
                    iconRules={data.iconRules}
                    iconRulesOverride={data.iconRulesOverride}
                    now={now}
                    fitKey={`${fitKey}|${template}`}
                    compact
                  />
                )}
            </section>
          );
        })}
        {plan.later.length > 0 && (
          <section className="tv-panel tv-day tv-day--later">
            <div className="tv-day-head">
              <div className="tv-day-name">{plan.laterTitle}</div>
              <div className="tv-day-meta">
                <span>
                  {[plan.later[0], plan.later[plan.later.length - 1]]
                    .slice(0, plan.later.length > 1 ? 2 : 1)
                    .map((d) => d.toLocaleDateString([], { month: 'short', day: 'numeric' }))
                    .join(' – ')}
                </span>
              </div>
            </div>
            <LaterList data={data} days={plan.later} fitKey={`${fitKey}|${template}`} />
          </section>
        )}
      </div>
    </div>
  );
}
