import { useConfig } from '../../hooks/useConfig';
import { useWeekData } from '../../hooks/useWeekData';
import { findMealsSection } from '../../utils/tvSettings';
import { startOfDay, addDays } from './tvData';
import WeatherTile from './tiles/WeatherTile';
import ForecastTile from './tiles/ForecastTile';
import DayEventsTile from './tiles/DayEventsTile';
import ListTile from './tiles/ListTile';

// Today: a 2x2 grid of tiles chosen in Settings → TV (weather, forecast,
// today, tomorrow, or a Keep list).
export default function TvTodayScreen({ profile, now, fitKey, settings }) {
  const [keepNotesCfg] = useConfig('keep_notes');
  const today = startOfDay(now);
  const days  = [today, addDays(today, 1)];
  const data  = useWeekData(profile, days);
  const mealsSection = findMealsSection(data.sections, settings.mealsSectionId);

  function renderTile(id, i) {
    const key = `${id}-${i}`;
    const tileFit = `${fitKey}|${i}`;
    if (id === 'weather') {
      return <WeatherTile key={key} forecast={data.forecast} today={today} now={now} style={settings.weatherStyle} />;
    }
    if (id === 'forecast') return <ForecastTile key={key} forecast={data.forecast} today={today} fitKey={tileFit} />;
    if (id === 'today' || id === 'tomorrow') {
      const idx = id === 'today' ? 0 : 1;
      return (
        <DayEventsTile
          key={key}
          title={id === 'today' ? 'Today' : 'Tomorrow'}
          data={data}
          day={days[idx]}
          dayIndex={idx}
          mealsSection={mealsSection}
          now={now}
          fitKey={tileFit}
        />
      );
    }
    if (id.startsWith('list:')) {
      const noteKey = id.slice(5);
      const note = (keepNotesCfg || []).find((n) => n.key === noteKey);
      return <ListTile key={key} noteKey={noteKey} label={note?.label || note?.title || 'List'} fitKey={tileFit} />;
    }
    return <div key={key} className="tv-panel" />;
  }

  return (
    <div className="tv-screen">
      <div className="tv-tiles">{settings.todayTiles.map(renderTile)}</div>
    </div>
  );
}
