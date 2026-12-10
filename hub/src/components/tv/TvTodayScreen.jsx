import { useWeekData } from '../../hooks/useWeekData';
import { forecastForDay } from '../../utils/sectionEvents';
import { wmo } from '../../utils/wmo';
import TvEventList from './TvEventList';
import { startOfDay, calendarsById, sectionsForDay, sectionLabel } from './tvData';

// Today: one panel per section (person / group, as in the week grid) with
// that section's events for today. Sections with nothing on are left out.
export default function TvTodayScreen({ profile, now, fitKey }) {
  const day  = startOfDay(now);
  const data = useWeekData(profile, [day]);
  const panels   = sectionsForDay(data, day);
  const forecast = forecastForDay(data.forecast, day);
  const rotation = data.rotationByDay[0] || [];
  const cals     = calendarsById(data.calendars);

  // Up to 3 panels across; more wrap to a second row.
  const cols = Math.min(Math.max(panels.length, 1), 3);

  return (
    <div className="tv-screen">
      <div className="tv-screen-head">
        <h2 className="tv-screen-title">Today</h2>
        {rotation.length > 0 && (
          <div className="tv-pills">
            {rotation.map((r) => <span key={r.id} className="tv-pill">{r.label}</span>)}
          </div>
        )}
        {forecast && (
          <div className="tv-forecast">
            <span className="tv-forecast-emoji">{wmo(forecast.code).emoji}</span>
            <span className="tv-forecast-temps">{forecast.high}° <span className="tv-muted">/ {forecast.low}°</span></span>
            {forecast.precip > 0 && <span className="tv-muted">💧{forecast.precip}%</span>}
          </div>
        )}
      </div>

      {panels.length === 0 ? (
        <div className="tv-empty">Nothing on the calendar today</div>
      ) : (
        <div className="tv-panels" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {panels.map(({ section, events }) => (
            <section key={section.id} className="tv-panel">
              <h3 className="tv-panel-title">{sectionLabel(section)}</h3>
              <TvEventList
                events={events}
                calendarsById={cals}
                iconRules={data.iconRules}
                iconRulesOverride={data.iconRulesOverride}
                now={now}
                fitKey={`${fitKey}|${panels.length}`}
              />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
