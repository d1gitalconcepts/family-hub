import { useRef } from 'react';
import { sectionVisibleIds, sectionEventsForDay } from '../../../utils/sectionEvents';
import { stripLeadingEmoji, eventEmoji } from '../../../utils/eventIcon';
import TvTile from '../TvTile';
import { calendarsById } from '../tvData';
import { useFitCount } from '../useFitCount';

// Tonight's dinner up top, then the next few nights, from the meals section
// (picked in Settings → TV, or guessed from section names).
export default function DinnersTile({ data, days, mealsSection, fitKey }) {
  const listRef = useRef(null);
  const cals = calendarsById(data.calendars);

  const nights = mealsSection
    ? days.map((day) => ({
        day,
        meals: sectionEventsForDay(mealsSection, sectionVisibleIds(mealsSection, data.calendars), day, data.events, data.filterRules),
      }))
    : [];
  const [tonight, ...later] = nights;
  const upcoming = later.filter((n) => n.meals.length > 0);
  const shown    = useFitCount(listRef, `${fitKey}|${upcoming.map((n) => n.meals.map((m) => m.google_id).join('+')).join(',')}`);
  const visible  = shown === null ? upcoming : upcoming.slice(0, shown);

  if (!mealsSection) {
    return (
      <TvTile title="Dinners">
        <div className="tv-tile-empty">Pick your meals row in Settings → TV</div>
      </TvTile>
    );
  }

  function mealLine(e) {
    const title = stripLeadingEmoji(e.summary || '');
    const emoji = eventEmoji(title, data.iconRules, data.iconRulesOverride, cals[e.calendar_id]?.emoji || null);
    return { title, emoji };
  }

  const tonightMeals = tonight?.meals.map(mealLine) || [];

  return (
    <TvTile title="Dinners" className="tv-dinners">
      <div className="tv-dinner-tonight">
        <span className="tv-muted tv-dinner-label">Tonight</span>
        {tonightMeals.length > 0
          ? tonightMeals.map((m, i) => (
              <div key={i} className="tv-dinner-tonight-title">
                {m.emoji && <span className="tv-dinner-emoji">{m.emoji}</span>}{m.title}
              </div>
            ))
          : <div className="tv-dinner-tonight-title tv-muted">Not planned yet</div>}
      </div>
      <ul className="tv-events tv-dinner-list" ref={listRef}>
        {visible.map(({ day, meals }) => (
          <li key={day.toDateString()} className="tv-dinner-row">
            <span className="tv-dinner-day">{day.toLocaleDateString([], { weekday: 'short' })}</span>
            <span className="tv-dinner-meal">{meals.map((m) => mealLine(m).title).join(', ')}</span>
          </li>
        ))}
        {upcoming.length > visible.length && (
          <li className="tv-events-more">+{upcoming.length - visible.length} more</li>
        )}
      </ul>
    </TvTile>
  );
}
