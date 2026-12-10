import { sectionVisibleIds, sectionEventsForDay } from '../../utils/sectionEvents';

export function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

// { [calendarId]: calendar } for colors, emoji and abbreviations.
export function calendarsById(calendars) {
  return Object.fromEntries((calendars || []).map((c) => [c.id, c]));
}

// The day's events per section (from useWeekData), skipping sections with
// nothing on — including forecast-only sections, which have no events — and
// any section whose id is in `excludeIds`.
export function sectionsForDay(data, day, excludeIds = []) {
  return data.sections
    .filter((section) => !excludeIds.includes(section.id))
    .map((section) => ({
      section,
      events: sectionEventsForDay(section, sectionVisibleIds(section, data.calendars), day, data.events, data.filterRules),
    }))
    .filter((s) => s.events.length > 0);
}

function byAllDayThenTime(a, b) {
  if (a.is_all_day !== b.is_all_day) return a.is_all_day ? -1 : 1;
  if (a.start_at && b.start_at) return new Date(a.start_at) - new Date(b.start_at);
  return 0;
}

// All of the day's events across sections (minus `excludeIds`), all-day
// first, then by time. Each comes back with `_section`, its section's label.
export function eventsForDay(data, day, excludeIds = []) {
  const seen = new Set();
  return sectionsForDay(data, day, excludeIds)
    .flatMap(({ section, events }) => events.map((e) => ({ ...e, _section: sectionLabel(section) })))
    .filter((e) => !seen.has(e.google_id) && seen.add(e.google_id))
    .sort(byAllDayThenTime);
}

export function sectionLabel(section) {
  if (section.id === '__all') return 'Calendar';
  return section.name || 'Other';
}

// Which days get their own column and which go in the condensed column.
// Weeks run Monday–Sunday: columns go from tomorrow through the coming
// Sunday, and the condensed column covers the week after. On Saturday only
// Sunday would be left, so the columns run through the following week
// instead. Columns are capped at `maxColumns`; days past that move into the
// condensed column.
export function planWeekAhead(today, maxColumns) {
  const dow = today.getDay(); // 0 = Sunday … 6 = Saturday
  const isSaturday = dow === 6;
  const untilSunday = dow === 0 ? 7 : 7 - dow;
  const lastColumnDay = isSaturday ? untilSunday + 7 : untilSunday; // days from today
  const lastLaterDay  = isSaturday ? lastColumnDay : lastColumnDay + 7;

  const all = Array.from({ length: lastLaterDay }, (_, i) => addDays(today, i + 1));
  const columnCount = Math.min(lastColumnDay, maxColumns);
  const columns = all.slice(0, columnCount);
  const later   = all.slice(columnCount);
  const onlyNextWeek = columnCount === lastColumnDay && !isSaturday;
  return { all, columns, later, laterTitle: onlyNextWeek ? 'Next week' : 'Later' };
}
