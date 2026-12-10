import { useConfig } from '../../../hooks/useConfig';
import { forecastForDay } from '../../../utils/sectionEvents';
import { wmo } from '../../../utils/wmo';
import TvTile from '../TvTile';
import { addDays } from '../tvData';
import TvHourlyChart from './TvHourlyChart';

function formatHour(hhmm) {
  const h = parseInt(hhmm.split(':')[0], 10);
  return `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
}

function formatSunTime(iso) {
  const t = iso?.split('T')[1];
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

// The next `count` hourly slots, `step` hours apart, starting at the current
// hour and running into tomorrow's forecast when today's runs out.
function upcomingHours(forecast, today, now, count = 6, step = 2) {
  const slots = [today, addDays(today, 1)].flatMap((d) => {
    const day = forecastForDay(forecast, d);
    return (day?.hourly || []).map((h) => ({ ...h, at: new Date(`${day.date}T${h.hour}`) }));
  });
  const from = new Date(now); from.setMinutes(0, 0, 0);
  const out = [];
  for (const s of slots) {
    if (s.at < from) continue;
    if (out.length && (s.at - out[out.length - 1].at) < step * 3600_000) continue;
    out.push(s);
    if (out.length === count) break;
  }
  return out;
}

function todayStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Chart style: the forecast popout, TV-sized — condition and current temp,
// high/low/wind/precip, sunrise/sunset, then the hourly chart.
function WeatherChartTile({ current, day, now }) {
  const cond = wmo(day.code);
  return (
    <TvTile
      title="Weather"
      className="tv-weather tv-weather--chart"
      extra={(
        <span className="tv-weather-head">
          {cond.emoji} {cond.label}
          {current?.temp != null && <strong> · {Math.round(current.temp)}° now</strong>}
        </span>
      )}
    >
      <div className="tv-weather-stats">
        <div><span className="tv-stat-label">High</span>{day.high}°</div>
        <div><span className="tv-stat-label">Low</span>{day.low}°</div>
        <div><span className="tv-stat-label">Wind</span>{day.wind} mph</div>
        <div><span className="tv-stat-label">Precip</span>{day.precip}%</div>
      </div>
      {(day.sunrise || day.sunset) && (
        <div className="tv-weather-sun tv-muted">
          {day.sunrise && <span>🌅 {formatSunTime(day.sunrise)}</span>}
          {day.sunset && <span>🌇 {formatSunTime(day.sunset)}</span>}
        </div>
      )}
      <TvHourlyChart hourly={day.hourly} isToday={day.date === todayStr(now)} now={now} />
    </TvTile>
  );
}

// Today's weather, in the style picked in Settings → TV: 'chart' (like the
// forecast popout) or 'summary' (big current temp and the next few hours).
export default function WeatherTile({ forecast, today, now, style = 'chart' }) {
  const [current] = useConfig('weather_current');
  const day   = forecastForDay(forecast, today);
  const code  = current?.code ?? day?.code;
  const cond  = code != null ? wmo(code) : null;
  const hours = upcomingHours(forecast, today, now);

  if (!current && !day) {
    return <TvTile title="Weather"><div className="tv-tile-empty">No weather data yet</div></TvTile>;
  }
  if (style === 'chart' && day) return <WeatherChartTile current={current} day={day} now={now} />;

  return (
    <TvTile title="Weather" className="tv-weather">
      <div className="tv-weather-now">
        {cond && <span className="tv-weather-emoji">{cond.emoji}</span>}
        {current?.temp != null && <span className="tv-weather-temp">{Math.round(current.temp)}°</span>}
        <div className="tv-weather-cond">
          {cond && <div>{cond.label}</div>}
          {current?.feelsLike != null && <div className="tv-muted">Feels like {Math.round(current.feelsLike)}°</div>}
        </div>
      </div>

      {day && (
        <div className="tv-weather-stats">
          <div><span className="tv-stat-label">High</span>{day.high}°</div>
          <div><span className="tv-stat-label">Low</span>{day.low}°</div>
          <div><span className="tv-stat-label">Wind</span>{day.wind} mph</div>
          <div><span className="tv-stat-label">Rain</span>{day.precip}%</div>
        </div>
      )}

      {(day?.sunrise || day?.sunset) && (
        <div className="tv-weather-sun tv-muted">
          {day.sunrise && <span>🌅 {formatSunTime(day.sunrise)}</span>}
          {day.sunset && <span>🌇 {formatSunTime(day.sunset)}</span>}
        </div>
      )}

      {hours.length > 0 && (
        <div className="tv-weather-hours">
          {hours.map((h) => (
            <div key={h.at.toISOString()} className="tv-weather-hour">
              <span className="tv-muted">{formatHour(h.hour)}</span>
              <span className="tv-weather-hour-emoji">{wmo(h.code).emoji}</span>
              <span className="tv-weather-hour-temp">{Math.round(h.temp)}°</span>
              <span className="tv-weather-hour-rain">{h.precip > 0 ? `💧${h.precip}%` : '\u00a0'}</span>
            </div>
          ))}
        </div>
      )}
    </TvTile>
  );
}
