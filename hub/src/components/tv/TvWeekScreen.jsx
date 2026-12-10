import { useWeekData } from '../../hooks/useWeekData';
import { forecastForDay } from '../../utils/sectionEvents';
import { wmo } from '../../utils/wmo';
import TvEventList from './TvEventList';
import { startOfDay, addDays, calendarsById, eventsForDay } from './tvData';

// The week ahead: the next few days (starting tomorrow) side by side, each
// with its weather and everyone's events merged into one list.
export default function TvWeekScreen({ profile, now, fitKey, dayCount }) {
  const tomorrow = addDays(startOfDay(now), 1);
  const days = Array.from({ length: dayCount }, (_, i) => addDays(tomorrow, i));
  const data = useWeekData(profile, days);
  const cals = calendarsById(data.calendars);

  return (
    <div className="tv-screen">
      <div className="tv-screen-head">
        <h2 className="tv-screen-title">The week ahead</h2>
      </div>
      <div className="tv-days" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}>
        {days.map((day, i) => {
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
                    fitKey={`${fitKey}|${dayCount}`}
                    compact
                  />
                )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
