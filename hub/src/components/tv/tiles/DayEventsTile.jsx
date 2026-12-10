import { sectionVisibleIds, sectionEventsForDay } from '../../../utils/sectionEvents';
import { stripLeadingEmoji, eventEmoji } from '../../../utils/eventIcon';
import TvTile from '../TvTile';
import TvEventList from '../TvEventList';
import { calendarsById, eventsForDay } from '../tvData';

// One day on the Today screen: that day's dinner pinned at the top (from the
// meals row), then everyone else's events in one time-ordered list, each
// tagged with whose row it's from.
export default function DayEventsTile({ title, data, day, dayIndex, mealsSection, now, fitKey }) {
  const cals     = calendarsById(data.calendars);
  const meals    = mealsSection
    ? sectionEventsForDay(mealsSection, sectionVisibleIds(mealsSection, data.calendars), day, data.events, data.filterRules)
    : [];
  const events   = eventsForDay(data, day, mealsSection ? [mealsSection.id] : []);
  const rotation = data.rotationByDay[dayIndex] || [];
  const tagged   = new Set(events.map((e) => e._section)).size > 1;

  return (
    <TvTile
      title={title}
      extra={rotation.length > 0 && (
        <div className="tv-pills">
          {rotation.map((r) => <span key={r.id} className="tv-pill">{r.label}</span>)}
        </div>
      )}
    >
      {meals.length > 0 && (
        <div className="tv-dinner-pin">
          <span className="tv-dinner-pin-label">Dinner</span>
          <span className="tv-dinner-pin-meal">
            {meals.map((m) => {
              const mealTitle = stripLeadingEmoji(m.summary || '');
              const emoji = eventEmoji(mealTitle, data.iconRules, data.iconRulesOverride, cals[m.calendar_id]?.emoji || null);
              return <span key={m.google_id}>{emoji && <span className="tv-dinner-emoji">{emoji}</span>}{mealTitle}</span>;
            })}
          </span>
        </div>
      )}
      {events.length === 0
        ? <div className="tv-tile-empty">{meals.length ? 'Nothing else planned' : 'Nothing planned'}</div>
        : (
          <TvEventList
            events={events}
            calendarsById={cals}
            iconRules={data.iconRules}
            iconRulesOverride={data.iconRulesOverride}
            now={now}
            fitKey={`${fitKey}|${meals.length}`}
            tagFor={tagged ? (e) => e._section : undefined}
          />
        )}
    </TvTile>
  );
}
