// The forecast popout's hourly chart (precip bars + temperature line), drawn
// for the TV. Only shapes are SVG; every number and label is HTML laid over
// it, because the TV's cast receiver renders SVG <text> blank once the page
// is scaled. The SVG stretches to fill the box (preserveAspectRatio="none"),
// so dots are HTML too, to stay round.

function hourLabel(hhmm) {
  const h = parseInt(hhmm.split(':')[0], 10);
  if (h === 0)  return '12a';
  if (h === 12) return '12p';
  return h < 12 ? `${h}a` : `${h - 12}p`;
}

export default function TvHourlyChart({ hourly, isToday, now }) {
  if (!hourly?.length) return <div className="tv-tile-empty">Hourly data not available yet</div>;

  const n = hourly.length;
  const slot = 100 / n;
  const barW = Math.max(slot * 0.72, 0.8);
  const x = (i) => (i + 0.5) * slot;                         // % across
  const temps = hourly.map((h) => h.temp);
  const minT = Math.min(...temps);
  const range = Math.max(...temps) - minT || 1;
  // Keep the line in the upper part of the plot so labels above it have room
  // and it stays clear of tall precip bars.
  const y = (t) => 18 + (1 - (t - minT) / range) * 52;      // % down

  const currentIdx = isToday
    ? hourly.findIndex((h) => parseInt(h.hour, 10) === now.getHours())
    : -1;
  const labelIdxs = hourly.map((h, i) => (parseInt(h.hour, 10) % 6 === 0 ? i : -1)).filter((i) => i >= 0);
  const points = hourly.map((h, i) => `${x(i)},${y(h.temp)}`).join(' ');

  return (
    <div className="tv-chart">
      <div className="tv-chart-legend">
        <span className="tv-chart-precip-key">■ Precip chance</span>
        <span className="tv-chart-temp-key">— Temperature</span>
      </div>
      <div className="tv-chart-plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {currentIdx >= 0 && (
            <rect x={currentIdx * slot} y="0" width={slot} height="100" fill="var(--text)" opacity="0.08" />
          )}
          {[25, 50, 75].map((p) => (
            <line key={p} x1="0" x2="100" y1={100 - p} y2={100 - p}
              stroke="var(--border)" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          ))}
          {hourly.map((h, i) => (
            <rect
              key={i}
              x={i * slot + (slot - barW) / 2}
              y={100 - h.precip}
              width={barW}
              height={Math.max(h.precip, 0)}
              fill="#4fc3f7"
              opacity={h.precip > 0 ? 0.25 + (h.precip / 100) * 0.65 : 0.08}
            />
          ))}
          <polyline points={points} fill="none" stroke="#ff8c42" strokeWidth="3"
            strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {labelIdxs.map((i) => (
          <span key={i}>
            <span className="tv-chart-dot" style={{ left: `${x(i)}%`, top: `${y(hourly[i].temp)}%` }} />
            <span className="tv-chart-temp" style={{ left: `${x(i)}%`, top: `${y(hourly[i].temp)}%` }}>
              {Math.round(hourly[i].temp)}°
            </span>
          </span>
        ))}
        <span className="tv-chart-pct" style={{ top: '0%' }}>100%</span>
        <span className="tv-chart-pct" style={{ top: '50%' }}>50%</span>
      </div>
      <div className="tv-chart-axis">
        {labelIdxs.map((i) => (
          <span key={i} style={{ left: `${x(i)}%` }}>{hourLabel(hourly[i].hour)}</span>
        ))}
      </div>
    </div>
  );
}
