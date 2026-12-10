import { useConfig } from '../../hooks/useConfig';
import { useWeekData } from '../../hooks/useWeekData';
import { findMealsSection } from '../../utils/tvSettings';
import { startOfDay, addDays } from './tvData';
import WeatherTile from './tiles/WeatherTile';
import DayEventsTile from './tiles/DayEventsTile';
import DinnersTile from './tiles/DinnersTile';
import ListTile from './tiles/ListTile';

const DINNER_DAYS = 6;

// Today: a 2x2 grid of tiles chosen in Settings → TV (weather, today,
// tomorrow, dinners, or a Keep list).
export default function TvTodayScreen({ profile, now, fitKey, settings }) {
  const [keepNotesCfg] = useConfig('keep_notes');
  const today = startOfDay(now);
  const days  = Array.from({ length: DINNER_DAYS }, (_, i) => addDays(today, i));
  const data  = useWeekData(profile, days);

  const tiles        = settings.todayTiles;
  const mealsSection = findMealsSection(data.sections, settings.mealsSectionId);
  // With a Dinners tile up, meals stay out of the day lists.
  const excludeIds   = tiles.includes('dinners') && mealsSection ? [mealsSection.id] : [];

  function renderTile(id, i) {
    const key = `${id}-${i}`;
    const tileFit = `${fitKey}|${i}`;
    if (id === 'weather') return <WeatherTile key={key} forecast={data.forecast} today={today} now={now} />;
    if (id === 'today') {
      return <DayEventsTile key={key} title="Today" data={data} day={today} dayIndex={0} excludeIds={excludeIds} now={now} fitKey={tileFit} />;
    }
    if (id === 'tomorrow') {
      return <DayEventsTile key={key} title="Tomorrow" data={data} day={days[1]} dayIndex={1} excludeIds={excludeIds} now={now} fitKey={tileFit} />;
    }
    if (id === 'dinners') return <DinnersTile key={key} data={data} days={days} mealsSection={mealsSection} fitKey={tileFit} />;
    if (id.startsWith('list:')) {
      const noteKey = id.slice(5);
      const note = (keepNotesCfg || []).find((n) => n.key === noteKey);
      return <ListTile key={key} noteKey={noteKey} label={note?.label || note?.title || 'List'} fitKey={tileFit} />;
    }
    return <div key={key} className="tv-panel" />;
  }

  return (
    <div className="tv-screen">
      <div className="tv-tiles">{tiles.map(renderTile)}</div>
    </div>
  );
}
