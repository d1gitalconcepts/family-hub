// TV mode settings, stored in the `tv_settings` config row and edited from
// Settings → TV. Anything missing falls back to the defaults here, so the TV
// works before anyone has opened that tab.

// Every screen the TV can rotate through, in default order. Adding a screen:
// add it here and in TvRotator's SCREENS map.
export const TV_SCREENS = [
  { id: 'today', label: 'Today',         description: "Everyone's events for today, grouped like the week grid", seconds: 30 },
  { id: 'week',  label: 'The week ahead', description: 'The next few days side by side, titles only',             seconds: 20 },
];

export const TV_TEXT_SIZES = [
  { id: 'standard', label: 'Standard', px: 20 },
  { id: 'large',    label: 'Large',    px: 24 },
  { id: 'xlarge',   label: 'Extra large', px: 28 },
];

export const TV_DEFAULTS = {
  textSize: 'large',
  weekDays: 5,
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
  return {
    ...TV_DEFAULTS,
    ...s,
    screens,
  };
}

export function textSizePx(id) {
  return (TV_TEXT_SIZES.find((t) => t.id === id) || TV_TEXT_SIZES[1]).px;
}
