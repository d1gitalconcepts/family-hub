import { useRef } from 'react';
import { wmo } from '../../../utils/wmo';
import TvTile from '../TvTile';
import { useFitCount } from '../useFitCount';

const MAX_DAYS = 7;

function dateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dayName(iso, isTomorrow) {
  if (isTomorrow) return 'Tmrw';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString([], { weekday: 'short' });
}

// The next several days, one row each: condition, a low–high bar on a scale
// shared by all rows (so warm and cold days read at a glance), and rain.
export default function ForecastTile({ forecast, today, fitKey }) {
  const listRef = useRef(null);
  const todayIso = dateStr(today);
  const days = (forecast || []).filter((f) => f.date > todayIso).slice(0, MAX_DAYS);
  const shown = useFitCount(listRef, `${fitKey}|${days.map((d) => d.date).join(',')}`);
  const visible = shown === null ? days : days.slice(0, shown);

  if (days.length === 0) {
    return <TvTile title="Forecast"><div className="tv-tile-empty">No forecast yet</div></TvTile>;
  }

  const lo = Math.min(...days.map((d) => d.low));
  const hi = Math.max(...days.map((d) => d.high));
  const span = hi - lo || 1;

  return (
    <TvTile title="Forecast">
      <ul className="tv-events tv-forecast-list" ref={listRef}>
        {visible.map((d, i) => {
          const { emoji, label } = wmo(d.code);
          return (
            <li key={d.date} className="tv-forecast-row">
              <span className="tv-forecast-day">{dayName(d.date, i === 0)}</span>
              <span className="tv-forecast-emoji" title={label}>{emoji}</span>
              <span className="tv-forecast-low tv-muted">{d.low}°</span>
              <span className="tv-forecast-bar">
                <span
                  className="tv-forecast-bar-fill"
                  style={{ left: `${((d.low - lo) / span) * 100}%`, right: `${((hi - d.high) / span) * 100}%` }}
                />
              </span>
              <span className="tv-forecast-high">{d.high}°</span>
              <span className="tv-forecast-rain">{d.precip > 0 ? `💧${d.precip}%` : ''}</span>
            </li>
          );
        })}
      </ul>
    </TvTile>
  );
}
