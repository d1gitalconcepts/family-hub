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

// { [calendarId]: calendar } for colors, emoji and abbreviations.
export function calendarsById(calendars) {
  return Object.fromEntries((calendars || []).map((c) => [c.id, c]));
}

// The day's events per section (from useWeekData), skipping sections with
// nothing on — including forecast-only sections, which have no events.
export function sectionsForDay(data, day) {
  return data.sections
    .map((section) => ({
      section,
      events: sectionEventsForDay(section, sectionVisibleIds(section, data.calendars), day, data.events, data.filterRules),
    }))
    .filter((s) => s.events.length > 0);
}

// All of the day's events across sections, all-day first, then by time.
export function eventsForDay(data, day) {
  const seen = new Set();
  return sectionsForDay(data, day)
    .flatMap((s) => s.events)
    .filter((e) => !seen.has(e.google_id) && seen.add(e.google_id))
    .sort((a, b) => {
      if (a.is_all_day !== b.is_all_day) return a.is_all_day ? -1 : 1;
      if (a.start_at && b.start_at) return new Date(a.start_at) - new Date(b.start_at);
      return 0;
    });
}

export function sectionLabel(section) {
  if (section.id === '__all') return 'Calendar';
  return section.name || 'Other';
}
