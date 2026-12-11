import { useWeekData } from '../../hooks/useWeekData';
import { forecastForDay } from '../../utils/sectionEvents';
import { wmo } from '../../utils/wmo';
import TvEventList from './TvEventList';
import DayGroupedList from './DayGroupedList';
import { startOfDay, calendarsById, eventsForDay, planWeekAhead } from './tvData';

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
            <DayGroupedList
              days={plan.later}
              eventsFor={(day) => eventsForDay(data, day)}
              calendars={data.calendars}
              fitKey={`${fitKey}|${template}`}
            />
          </section>
        )}
      </div>
    </div>
  );
}
