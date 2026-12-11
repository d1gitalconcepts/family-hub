import { sectionVisibleIds, sectionEventsForDay } from '../../../utils/sectionEvents';
import { TV_CALENDAR_RANGES } from '../../../utils/tvSettings';
import TvTile from '../TvTile';
import TvEventList from '../TvEventList';
import DayGroupedList from '../DayGroupedList';
import { addDays, calendarsById } from '../tvData';

// Resolves a tile's `source` ('section:<id>' for a row of the week grid,
// 'cal:<id>' for one calendar) to a title and an events-for-a-day function.
function resolveSource(source, data) {
  const [kind, ...rest] = (source || '').split(':');
  const id = rest.join(':');
  if (kind === 'section') {
    const section = data.sections.find((s) => s.id === id);
    if (!section) return null;
    const visible = sectionVisibleIds(section, data.calendars);
    return {
      title: section.name || 'Calendar',
      eventsFor: (day) => sectionEventsForDay(section, visible, day, data.events, data.filterRules),
    };
  }
  if (kind === 'cal') {
    const cal = data.calendars.find((c) => c.id === id);
    if (!cal) return null;
    // Picked on purpose, so shown even if it's hidden from the week grid.
    const only = { id: `cal-${id}`, calendarIds: [id] };
    return {
      title: cal.name || 'Calendar',
      eventsFor: (day) => sectionEventsForDay(only, new Set([id]), day, data.events, data.filterRules),
    };
  }
  return null;
}

// One calendar (or one row of the week grid) for today, the next 3 days or
// the week: today alone is a full event list; longer ranges are a condensed
// list grouped by day.
export default function CalendarTile({ tile, data, today, now, fitKey }) {
  const range = TV_CALENDAR_RANGES.find((r) => r.id === tile.range) || TV_CALENDAR_RANGES[0];
  const src = resolveSource(tile.source, data);

  if (!src) {
    return (
      <TvTile title="Calendar">
        <div className="tv-tile-empty">Pick a calendar for this tile in Settings → TV</div>
      </TvTile>
    );
  }

  const extra = <span className="tv-muted tv-tile-range">{range.label}</span>;

  if (range.days === 1) {
    const events = src.eventsFor(today);
    return (
      <TvTile title={src.title} extra={extra}>
        {events.length === 0
          ? <div className="tv-tile-empty">Nothing planned</div>
          : (
            <TvEventList
              events={events}
              calendarsById={calendarsById(data.calendars)}
              iconRules={data.iconRules}
              iconRulesOverride={data.iconRulesOverride}
              now={now}
              fitKey={fitKey}
            />
          )}
      </TvTile>
    );
  }

  const days = Array.from({ length: range.days }, (_, i) => addDays(today, i));
  return (
    <TvTile title={src.title} extra={extra}>
      <DayGroupedList
        days={days}
        eventsFor={src.eventsFor}
        calendars={data.calendars}
        fitKey={fitKey}
        emptyText="Nothing planned"
        dayLabel={(day, i) => (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : day.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }))}
      />
    </TvTile>
  );
}
