import { useConfig } from '../../hooks/useConfig';
import { useWeekData } from '../../hooks/useWeekData';
import { findMealsSection, TV_MAX_RANGE_DAYS } from '../../utils/tvSettings';
import { startOfDay, addDays } from './tvData';
import WeatherTile from './tiles/WeatherTile';
import ForecastTile from './tiles/ForecastTile';
import DayEventsTile from './tiles/DayEventsTile';
import CalendarTile from './tiles/CalendarTile';
import ListTile from './tiles/ListTile';

// A tile page built in Settings → TV: its tiles laid out in the page's
// layout (grid, side by side, feature or full screen).
export default function TvPageScreen({ profile, now, fitKey, settings, page }) {
  const [keepNotesCfg] = useConfig('keep_notes');
  const today = startOfDay(now);
  // Enough days for the longest Calendar tile range; days[0] is today.
  const days  = Array.from({ length: TV_MAX_RANGE_DAYS }, (_, i) => addDays(today, i));
  const data  = useWeekData(profile, days);
  const mealsSection = findMealsSection(data.sections, settings.mealsSectionId);

  function renderTile(tile, i) {
    const key = `${i}-${tile.type}`;
    const tileFit = `${fitKey}|${page.layout}|${i}`;
    switch (tile.type) {
      case 'weather':
        return <WeatherTile key={key} forecast={data.forecast} today={today} now={now} style={settings.weatherStyle} />;
      case 'forecast':
        return <ForecastTile key={key} forecast={data.forecast} today={today} fitKey={tileFit} />;
      case 'today':
      case 'tomorrow': {
        const idx = tile.type === 'today' ? 0 : 1;
        return (
          <DayEventsTile
            key={key}
            title={tile.type === 'today' ? 'Today' : 'Tomorrow'}
            data={data}
            day={days[idx]}
            dayIndex={idx}
            mealsSection={mealsSection}
            now={now}
            fitKey={tileFit}
          />
        );
      }
      case 'calendar':
        return <CalendarTile key={key} tile={tile} data={data} today={today} now={now} fitKey={tileFit} />;
      case 'list': {
        const note = (keepNotesCfg || []).find((n) => n.key === tile.noteKey);
        return <ListTile key={key} noteKey={tile.noteKey} label={note?.label || note?.title || 'List'} fitKey={tileFit} />;
      }
      default:
        return <div key={key} className="tv-panel" />;
    }
  }

  return (
    <div className="tv-screen">
      <div className={`tv-tiles tv-tiles--${page.layout}`}>{page.tiles.map(renderTile)}</div>
    </div>
  );
}
