import TvTile from '../TvTile';
import TvEventList from '../TvEventList';
import { calendarsById, eventsForDay } from '../tvData';

// Everyone's events for one day, in one time-ordered list, each tagged with
// whose row (section) it's from. `excludeIds` drops sections shown in their
// own tile, e.g. meals when the Dinners tile is up.
export default function DayEventsTile({ title, data, day, dayIndex, excludeIds, now, fitKey }) {
  const events   = eventsForDay(data, day, excludeIds);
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
            tagFor={tagged ? (e) => e._section : undefined}
          />
        )}
    </TvTile>
  );
}
