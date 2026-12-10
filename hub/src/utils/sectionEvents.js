// Which events (and forecast) belong in a given section on a given day —
// shared by the week grid's SectionRow and the TV screens.

export const FORECAST_ID = '__weather_forecast';

function ruleMatches(rule, title) {
  const keywords = rule.keyword.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
  return keywords.some((k) => title.includes(k));
}

export function isEventHidden(event, filterRules) {
  if (!filterRules?.length) return false;
  const title = (event.summary || '').toLowerCase();
  const active = filterRules.filter((rule) => rule.keyword && rule.enabled !== false
    && (!rule.calendarId || rule.calendarId === event.calendar_id));

  // "show only" rules act as an allow-list for their calendar: anything that
  // doesn't match at least one of them is hidden, regardless of hide rules.
  const showRules = active.filter((rule) => rule.mode === 'show' && rule.calendarId);
  if (showRules.length > 0 && !showRules.some((rule) => ruleMatches(rule, title))) return true;

  const hideRules = active.filter((rule) => rule.mode !== 'show');
  return hideRules.some((rule) => ruleMatches(rule, title));
}

// Ids of the section's calendars that are currently visible.
export function sectionVisibleIds(section, calendars) {
  const calIds = new Set(section.calendarIds || []);
  return new Set((calendars || [])
    .filter((c) => calIds.has(c.id) && c.visible !== false)
    .map((c) => c.id));
}

// The section's events on `day`, all-day first, then by start time.
// `visibleIds` comes from sectionVisibleIds; the explicit '__all' fallback
// section shows every event unfiltered by calendar.
export function sectionEventsForDay(section, visibleIds, day, events, filterRules) {
  const unfiltered = section.id === '__all';
  const y = day.getFullYear(), m = String(day.getMonth() + 1).padStart(2, '0'), d = String(day.getDate()).padStart(2, '0');
  const dateStr = `${y}-${m}-${d}`;
  return events
    .filter((e) => {
      if (!unfiltered && !visibleIds.has(e.calendar_id)) return false;
      if (isEventHidden(e, filterRules)) return false;
      if (e.is_all_day) {
        // Multi-day all-day events: end_date is exclusive (Google Calendar spec)
        // Show the event on every day in [start_date, end_date)
        if (e.end_date && e.end_date > e.start_date) {
          return dateStr >= e.start_date && dateStr < e.end_date;
        }
        return e.start_date === dateStr;
      }
      if (!e.start_at) return false;
      // Compare local dates: UTC timestamps for evening events can roll into the next UTC day
      const ed = new Date(e.start_at);
      const ey = ed.getFullYear(), em = String(ed.getMonth() + 1).padStart(2, '0'), eday = String(ed.getDate()).padStart(2, '0');
      return `${ey}-${em}-${eday}` === dateStr;
    })
    .sort((a, b) => {
      if (a.is_all_day !== b.is_all_day) return a.is_all_day ? -1 : 1;
      if (a.start_at && b.start_at) return new Date(a.start_at) - new Date(b.start_at);
      return 0;
    });
}

export function sectionShowsForecast(section) {
  return (section.calendarIds || []).includes(FORECAST_ID);
}

export function forecastForDay(forecast, day) {
  if (!forecast?.length) return null;
  const dateStr = day.toISOString().split('T')[0];
  return forecast.find((f) => f.date === dateStr) ?? null;
}
