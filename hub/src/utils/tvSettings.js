// TV mode settings, stored in the `tv_settings` config row and edited from
// Settings → TV. Anything missing falls back to the defaults here, so the TV
// works before anyone has opened that tab.

// Every screen the TV can rotate through, in default order. Adding a screen:
// add it here and in TvRotator's SCREENS map.
export const TV_SCREENS = [
  { id: 'today', label: 'Today',          description: 'Four tiles you choose below — weather, today, dinners and more', seconds: 30 },
  { id: 'week',  label: 'The week ahead', description: 'Each day through Sunday, then a short list of what\'s later',      seconds: 20 },
];

export const TV_TEXT_SIZES = [
  { id: 'standard', label: 'Standard',    px: 20 },
  { id: 'large',    label: 'Large',       px: 24 },
  { id: 'xlarge',   label: 'Extra large', px: 28 },
];

// Tiles for the Today screen. Keep lists are offered as `list:<note key>`.
export const TV_TILES = [
  { id: 'weather',  label: 'Weather',  description: 'Now, today\'s high/low, sunrise/sunset and the next few hours' },
  { id: 'today',    label: 'Today',    description: "Everyone's events today" },
  { id: 'tomorrow', label: 'Tomorrow', description: "Everyone's events tomorrow" },
  { id: 'dinners',  label: 'Dinners',  description: 'Tonight\'s dinner, then the next few nights' },
];

export const TV_DEFAULTS = {
  textSize: 'large',
  // Most single-day columns on "The week ahead"; days past this go into the
  // condensed "Later" column.
  maxDayColumns: 7,
  todayTiles: ['weather', 'today', 'dinners', 'tomorrow'],
  // Calendar section holding meals. null = guess from section names.
  mealsSectionId: null,
};

export const MIN_SECONDS = 5;
export const MAX_SECONDS = 300;

// Merges the stored settings with the defaults. Stored screens keep their
// order and options; screens added since they were saved are appended
// (enabled), and screens that no longer exist are dropped.
export function resolveTvSettings(stored) {
  const s = stored || {};
  const known = new Map(TV_SCREENS.map((d) => [d.id, d]));
  const saved = (s.screens || []).filter((sc) => known.has(sc.id));
  const savedIds = new Set(saved.map((sc) => sc.id));
  const screens = [
    ...saved.map((sc) => ({ enabled: true, seconds: known.get(sc.id).seconds, ...sc })),
    ...TV_SCREENS.filter((d) => !savedIds.has(d.id)).map((d) => ({ id: d.id, enabled: true, seconds: d.seconds })),
  ];
  const tiles = Array.isArray(s.todayTiles) && s.todayTiles.length === 4 ? s.todayTiles : TV_DEFAULTS.todayTiles;
  return {
    ...TV_DEFAULTS,
    ...s,
    todayTiles: tiles,
    screens,
  };
}

export function textSizePx(id) {
  return (TV_TEXT_SIZES.find((t) => t.id === id) || TV_TEXT_SIZES[1]).px;
}

// The meals section: the one picked in settings, else the first section
// whose name looks like meals.
const MEAL_NAME = /meal|dinner|supper|food|menu|🍴|🍽/i;
export function findMealsSection(sections, mealsSectionId) {
  if (mealsSectionId) return sections.find((s) => s.id === mealsSectionId) || null;
  return sections.find((s) => MEAL_NAME.test(s.name || '')) || null;
}
