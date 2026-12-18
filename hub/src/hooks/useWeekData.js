import { useConfig } from './useConfig';
import { useCalendarEvents } from './useCalendarEvents';
import { useSportsEnrichment } from './useSportsEnrichment';
import { useMyClassScheduleEvents } from './useMyClassScheduleEvents';
import { useRotationDayLabels } from './useRotationDayLabels';

// Everything needed to show a span of days the way the week grid does:
// this person's events (household calendars plus their own class schedule),
// their calendars with visibility applied, their section grouping, and the
// display config (icons, card style, filters, sports). Shared by the week
// grid and the TV screens so both agree on what each person sees.
//
// `days` is an array of midnight Dates; events cover the first through the
// last day inclusive.
export function useWeekData(profile, days) {
  const [calConfig]        = useConfig('visible_calendars');
  const [sections]         = useConfig('calendar_sections');
  const [forecast]         = useConfig('weather_forecast');
  const [eventIconsCfg]    = useConfig('event_icons');
  const [cardStyleCfg]     = useConfig('card_style');
  const [eventFiltersCfg]  = useConfig('event_filters');
  const [sportsDisplayCfg] = useConfig('sports_display');
  const enrichments = useSportsEnrichment();
  const [flightStatus] = useConfig('flight_status');

  const rangeStart = days[0];
  const rangeEnd   = new Date(days[days.length - 1]); rangeEnd.setHours(23, 59, 59, 999);
  const calEvents  = useCalendarEvents(rangeStart, rangeEnd);
  const myClassSchedule = useMyClassScheduleEvents(profile, days);
  const events     = myClassSchedule.calendar
    ? [...calEvents, ...myClassSchedule.events]
    : calEvents;
  const rotationByDay = useRotationDayLabels(profile, days);

  // profile.visible_calendar_ids (null = inherit everything globally visible) scopes
  // this person down to a subset — mark the rest as invisible so section structure
  // (grouping, unassigned bucket) stays intact, same as toggling visible off globally.
  const profileCalendarIds = profile?.visible_calendar_ids;
  const globalCalendars = (calConfig || []).map((c) =>
    (profileCalendarIds && !profileCalendarIds.includes(c.id)) ? { ...c, visible: false } : c
  );
  // The class-schedule virtual calendar is this person's own data, not an
  // admin-managed household calendar, so it bypasses visible_calendar_ids
  // scoping above and is always present — the person can still hide it
  // themselves below, same as any other calendar.
  const withClassSchedule = myClassSchedule.calendar
    ? [...globalCalendars, myClassSchedule.calendar]
    : globalCalendars;
  // Person's own further hide-list, on top of whatever the admin exposes —
  // see profile.own_hidden_calendar_ids in "My Calendar View".
  const ownHiddenIds = new Set(profile?.own_hidden_calendar_ids || []);
  const calendars    = withClassSchedule.map((c) =>
    ownHiddenIds.has(c.id) ? { ...c, visible: false } : c
  );
  // Person's own section grouping, when they've customized it, takes over
  // entirely from the admin's global grouping (same null-means-inherit
  // pattern as visible_calendar_ids).
  const sectionList = profile?.own_calendar_sections || sections || [];

  const assignedIds = new Set(sectionList.flatMap((s) => s.calendarIds || []));
  const unassigned  = calendars.filter((c) => !assignedIds.has(c.id) && c.visible !== false);

  const seen = new Set();

  const DEFAULT_ICON_RULES = [
    { keyword: 'birthday',  icon: '🎂' },
    { keyword: 'dinner',    icon: '🍽️' },
    { keyword: 'lunch',     icon: '🥗' },
    { keyword: 'breakfast', icon: '🍳' },
    { keyword: 'gym',       icon: '🏋️' },
    { keyword: 'workout',   icon: '💪' },
    { keyword: 'run',       icon: '🏃' },
    { keyword: 'flight',    icon: '✈️' },
    { keyword: 'travel',    icon: '🧳' },
    { keyword: 'school',    icon: '📚' },
    { keyword: 'doctor',    icon: '🩺' },
    { keyword: 'dentist',   icon: '🦷' },
    { keyword: 'meeting',   icon: '💼' },
    { keyword: 'party',     icon: '🎉' },
    { keyword: 'game',      icon: '⚽' },
    { keyword: 'practice',  icon: '🏃' },
    { keyword: 'movie',     icon: '🎬' },
    { keyword: 'date',      icon: '💕' },
    { keyword: 'hair',      icon: '✂️' },
    { keyword: 'holiday',   icon: '🏖️' },
  ];
  const iconRules          = (eventIconsCfg?.enabled ?? true)
    ? (eventIconsCfg?.rules ?? DEFAULT_ICON_RULES)
    : [];
  const iconRulesOverride  = eventIconsCfg?.overrideCalEmoji ?? true;

  const deduped = sectionList.map((s) => ({
    ...s,
    calendarIds: (s.calendarIds || []).filter((id) => !seen.has(id) && seen.add(id)),
  }));

  const resolvedSections = deduped.length > 0
    ? [
        ...deduped,
        ...(unassigned.length > 0
          ? [{ id: '__other', name: 'Other', calendarIds: unassigned.map((c) => c.id) }]
          : []),
      ]
    : [{ id: '__all', name: '', calendarIds: calendars.map((c) => c.id) }];

  return {
    events,
    calendars,
    sections: resolvedSections,
    forecast,
    rotationByDay,
    iconRules,
    iconRulesOverride,
    cardStyle: cardStyleCfg,
    filterRules: eventFiltersCfg?.rules || [],
    enrichments,
    flights: flightStatus || {},
    sportsDisplay: sportsDisplayCfg,
  };
}
