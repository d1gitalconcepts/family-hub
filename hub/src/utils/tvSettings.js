// TV mode settings, stored in the `tv_settings` config row and edited from
// Settings → TV. Anything missing falls back to the defaults here, so the TV
// works before anyone has opened that tab.
//
// The TV rotates through `screens`. Each is either a tile page you build
// ({ type: 'tiles', name, layout, tiles }) or the built-in week view
// ({ type: 'week' }). Settings saved before pages existed (a fixed 'today'
// screen plus `todayTiles`) are converted on read.

export const TV_TEXT_SIZES = [
  { id: 'standard', label: 'Standard',    px: 20 },
  { id: 'large',    label: 'Large',       px: 24 },
  { id: 'xlarge',   label: 'Extra large', px: 28 },
];

// Page layouts; `slots` names each tile position, in order.
export const TV_LAYOUTS = [
  { id: 'grid',    label: 'Grid',         slots: ['Top left', 'Top right', 'Bottom left', 'Bottom right'] },
  { id: 'split',   label: 'Side by side', slots: ['Left', 'Right'] },
  { id: 'feature', label: 'Feature',      slots: ['Big (left)', 'Top right', 'Bottom right'] },
  { id: 'full',    label: 'Full screen',  slots: ['Tile'] },
];

// Tile types. Keep lists are offered separately as { type: 'list', noteKey }.
export const TV_TILES = [
  { id: 'weather',  label: 'Weather' },
  { id: 'forecast', label: 'Forecast' },
  { id: 'today',    label: 'Today (everyone)' },
  { id: 'tomorrow', label: 'Tomorrow (everyone)' },
  { id: 'calendar', label: 'Calendar…' },
];

// Ranges for the Calendar tile, in days starting today.
export const TV_CALENDAR_RANGES = [
  { id: 'today', label: 'Today',       days: 1 },
  { id: '3days', label: 'Next 3 days', days: 3 },
  { id: 'week',  label: 'This week',   days: 7 },
];
export const TV_MAX_RANGE_DAYS = 7;

export const TV_WEATHER_STYLES = [
  { id: 'chart',   label: 'Chart',   description: 'High/low, wind, rain, sunrise/sunset and an hourly chart (like the forecast popout)' },
  { id: 'summary', label: 'Summary', description: 'Big current temperature and the next few hours' },
];

const DEFAULT_PAGE_TILES = [
  { type: 'weather' }, { type: 'today' }, { type: 'forecast' }, { type: 'tomorrow' },
];

const WEEK_SCREEN = { id: 'week', type: 'week', name: 'The week ahead', enabled: true, seconds: 20 };

export const TV_DEFAULTS = {
  textSize: 'large',
  // Most single-day columns on "The week ahead"; days past this go into the
  // condensed "Later" column.
  maxDayColumns: 7,
  weatherStyle: 'chart',
  // Calendar section holding meals; its event is pinned to the top of the
  // Today/Tomorrow tiles. null = guess from section names.
  mealsSectionId: null,
  screens: [
    { id: 'today', type: 'tiles', name: 'Today', enabled: true, seconds: 30, layout: 'grid', tiles: DEFAULT_PAGE_TILES },
    WEEK_SCREEN,
  ],
};

export const MIN_SECONDS = 5;
export const MAX_SECONDS = 300;

export function layoutById(id) {
  return TV_LAYOUTS.find((l) => l.id === id) || TV_LAYOUTS[0];
}

// Old settings stored tiles as strings ('weather', 'list:<key>').
function normalizeTile(t) {
  if (typeof t === 'string') t = t.startsWith('list:') ? { type: 'list', noteKey: t.slice(5) } : { type: t };
  if (!t || typeof t !== 'object') return null;
  if (t.type === 'list') return t.noteKey ? { type: 'list', noteKey: t.noteKey } : null;
  if (t.type === 'calendar') {
    const range = TV_CALENDAR_RANGES.some((r) => r.id === t.range) ? t.range : 'today';
    return { type: 'calendar', source: t.source || '', range };
  }
  return TV_TILES.some((d) => d.id === t.type) ? { type: t.type } : null;
}

// A tile list sized to the layout: kept tiles first; unknown ones (e.g. the
// old Dinners tile) and new slots take the default tile for that position.
export function fitTiles(tiles, layoutId) {
  const count = layoutById(layoutId).slots.length;
  return Array.from({ length: count }, (_, i) =>
    normalizeTile((tiles || [])[i]) || DEFAULT_PAGE_TILES[i % DEFAULT_PAGE_TILES.length]);
}

function clampSeconds(n, fallback) {
  const v = Math.round(Number(n));
  return Number.isFinite(v) && v > 0 ? Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, v)) : fallback;
}

function normalizeScreen(sc, s) {
  if (!sc || typeof sc !== 'object') return null;
  const type = sc.type || (sc.id === 'week' ? 'week' : sc.id === 'today' ? 'tiles' : null);
  if (type === 'week') {
    return { ...WEEK_SCREEN, enabled: sc.enabled !== false, seconds: clampSeconds(sc.seconds, 20) };
  }
  if (type !== 'tiles' || !sc.id) return null;
  const layout = layoutById(sc.layout).id;
  // A pre-pages 'today' screen takes its tiles from the old todayTiles.
  const tiles = sc.tiles || (sc.id === 'today' ? s.todayTiles : null);
  return {
    id: sc.id,
    type,
    name: sc.name || 'Today',
    enabled: sc.enabled !== false,
    seconds: clampSeconds(sc.seconds, 30),
    layout,
    tiles: fitTiles(tiles, layout),
  };
}

// Merges the stored settings with the defaults and converts older formats.
// There is always exactly one week screen, at least one tile page, and at
// least one enabled screen.
export function resolveTvSettings(stored) {
  const s = stored || {};
  const savedScreens = Array.isArray(s.screens) ? s.screens : TV_DEFAULTS.screens;
  let screens = savedScreens
    .map((sc) => normalizeScreen(sc, s))
    .filter(Boolean)
    .filter((sc, i, all) => all.findIndex((o) => o.id === sc.id) === i);
  if (!screens.some((sc) => sc.type === 'week')) screens.push(WEEK_SCREEN);
  if (!screens.some((sc) => sc.type === 'tiles')) screens.unshift(normalizeScreen(TV_DEFAULTS.screens[0], s));
  if (!screens.some((sc) => sc.enabled)) screens = screens.map((sc, i) => (i === 0 ? { ...sc, enabled: true } : sc));

  const rest = { ...s };
  delete rest.todayTiles;
  return { ...TV_DEFAULTS, ...rest, screens };
}

// A new tile page: a week of one calendar next to the weather.
export function newPage(screens) {
  const n = screens.filter((sc) => sc.type === 'tiles').length + 1;
  return {
    id: `p${Date.now().toString(36)}`,
    type: 'tiles',
    name: `Page ${n}`,
    enabled: true,
    seconds: 30,
    layout: 'split',
    tiles: fitTiles([{ type: 'calendar', source: '', range: 'week' }, { type: 'weather' }], 'split'),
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
