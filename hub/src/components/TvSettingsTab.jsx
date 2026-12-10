import { useConfig } from '../hooks/useConfig';
import {
  TV_SCREENS, TV_TEXT_SIZES, TV_TILES, TV_WEATHER_STYLES, MIN_SECONDS, MAX_SECONDS, resolveTvSettings, findMealsSection,
} from '../utils/tvSettings';

const muted = { fontSize: 'var(--s-sm)', color: 'var(--text-muted)' };
const select = {
  width: '100%', padding: '8px 10px', borderRadius: 6,
  border: '1px solid var(--border)', background: 'var(--surface)',
  color: 'var(--text)', fontSize: 'var(--s-base)', fontFamily: 'var(--font)',
};
const TILE_POSITIONS = ['Top left', 'Top right', 'Bottom left', 'Bottom right'];

// Settings → TV: which screens the TV rotates through, in what order and for
// how long, which tiles the Today screen shows, which row holds meals, text
// size and how many day columns "The week ahead" gets.
// Changes save immediately; an open TV picks them up live.
export default function TvSettingsTab() {
  const [stored, setStored] = useConfig('tv_settings');
  const [sections]         = useConfig('calendar_sections');
  const [keepNotes]        = useConfig('keep_notes');
  const tv = resolveTvSettings(stored);
  const sectionList = sections || [];
  const guessedMeals = findMealsSection(sectionList, null);
  const tileOptions = [
    ...TV_TILES.map((t) => ({ id: t.id, label: t.label })),
    ...(keepNotes || []).filter((n) => n.visible !== false).map((n) => ({ id: `list:${n.key}`, label: `List: ${n.label || n.title}` })),
  ];

  function save(patch) { setStored({ ...tv, ...patch }); }
  function updateScreen(id, patch) {
    save({ screens: tv.screens.map((sc) => (sc.id === id ? { ...sc, ...patch } : sc)) });
  }
  function moveScreen(index, delta) {
    const next = [...tv.screens];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    save({ screens: next });
  }

  const tvUrl = `${window.location.origin}/?tv=1`;
  const enabledCount = tv.screens.filter((sc) => sc.enabled).length;

  return (
    <div className="settings-section">

      <h3 style={{ marginBottom: 6 }}>TV address</h3>
      <p style={{ ...muted, marginBottom: 8 }}>
        Open this address on the TV (or cast it) for the display-only view. It rotates through the
        screens below. Changes here show up on the TV within a few seconds.
      </p>
      <code className="tv-settings-url">{tvUrl}</code>
      <p style={{ ...muted, marginTop: 6, marginBottom: 24 }}>
        From the Linux server: <code>catt -d "Living Room TV" cast_site "{tvUrl}"</code>
      </p>

      <h3 style={{ marginBottom: 6 }}>Screens</h3>
      <p style={{ ...muted, marginBottom: 10 }}>
        Turn screens on or off, set how long each one stays up, and use the arrows to change the order.
      </p>
      <div className="tv-settings-screens">
        {tv.screens.map((sc, i) => {
          const def = TV_SCREENS.find((d) => d.id === sc.id);
          const lastEnabled = sc.enabled && enabledCount === 1;
          return (
            <div key={sc.id} className={`tv-settings-screen${sc.enabled ? '' : ' tv-settings-screen--off'}`}>
              <label className="tv-settings-screen-toggle" title={lastEnabled ? 'At least one screen must stay on' : undefined}>
                <input
                  type="checkbox"
                  checked={sc.enabled}
                  disabled={lastEnabled}
                  onChange={(e) => updateScreen(sc.id, { enabled: e.target.checked })}
                />
                <span>
                  <strong>{def.label}</strong>
                  <span style={{ ...muted, display: 'block' }}>{def.description}</span>
                </span>
              </label>
              <label className="tv-settings-seconds">
                <input
                  type="number"
                  min={MIN_SECONDS}
                  max={MAX_SECONDS}
                  value={sc.seconds}
                  disabled={!sc.enabled}
                  onChange={(e) => {
                    const n = Math.round(Number(e.target.value));
                    if (Number.isFinite(n)) updateScreen(sc.id, { seconds: Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, n)) });
                  }}
                />
                <span style={muted}>sec</span>
              </label>
              <div className="tv-settings-order">
                <button className="btn-icon" disabled={i === 0} onClick={() => moveScreen(i, -1)} title="Move up">▲</button>
                <button className="btn-icon" disabled={i === tv.screens.length - 1} onClick={() => moveScreen(i, 1)} title="Move down">▼</button>
              </div>
            </div>
          );
        })}
      </div>
      <p style={{ ...muted, marginTop: 8, marginBottom: 24 }}>
        With only one screen on, the TV just stays on it.
      </p>

      <h3 style={{ marginBottom: 6 }}>Text size</h3>
      <p style={{ ...muted, marginBottom: 10 }}>
        Text stays this size on every screen. When something doesn't fit, the screen shows
        "+N more" instead of shrinking the text.
      </p>
      <div className="tv-settings-choices" style={{ marginBottom: 24 }}>
        {TV_TEXT_SIZES.map((t) => (
          <button
            key={t.id}
            className={`tv-settings-choice${tv.textSize === t.id ? ' tv-settings-choice--on' : ''}`}
            onClick={() => save({ textSize: t.id })}
          >
            {t.label}
          </button>
        ))}
      </div>

      <h3 style={{ marginBottom: 6 }}>Today screen tiles</h3>
      <p style={{ ...muted, marginBottom: 10 }}>
        The Today screen is a 2×2 grid. Pick what goes in each tile.
      </p>
      <div className="tv-settings-tiles" style={{ marginBottom: 24 }}>
        {TILE_POSITIONS.map((pos, i) => (
          <label key={pos} className="tv-settings-tile">
            <span style={muted}>{pos}</span>
            <select
              style={select}
              value={tv.todayTiles[i]}
              onChange={(e) => save({ todayTiles: tv.todayTiles.map((t, j) => (j === i ? e.target.value : t)) })}
            >
              {tileOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              {!tileOptions.some((o) => o.id === tv.todayTiles[i]) && (
                <option value={tv.todayTiles[i]}>(removed list)</option>
              )}
            </select>
          </label>
        ))}
      </div>

      <h3 style={{ marginBottom: 6 }}>Weather style</h3>
      <div className="tv-settings-choices" style={{ marginBottom: 6 }}>
        {TV_WEATHER_STYLES.map((w) => (
          <button
            key={w.id}
            className={`tv-settings-choice${tv.weatherStyle === w.id ? ' tv-settings-choice--on' : ''}`}
            onClick={() => save({ weatherStyle: w.id })}
          >
            {w.label}
          </button>
        ))}
      </div>
      <p style={{ ...muted, marginBottom: 24 }}>
        {TV_WEATHER_STYLES.find((w) => w.id === tv.weatherStyle)?.description}
      </p>

      <h3 style={{ marginBottom: 6 }}>Meals row</h3>
      <p style={{ ...muted, marginBottom: 10 }}>
        Which row of the week grid holds dinners. That day's dinner is pinned to the top of the Today
        and Tomorrow tiles.
      </p>
      <select
        style={{ ...select, marginBottom: 24 }}
        value={tv.mealsSectionId || ''}
        onChange={(e) => save({ mealsSectionId: e.target.value || null })}
      >
        <option value="">
          {guessedMeals ? `Automatic (${guessedMeals.name})` : 'Automatic (no row looks like meals — pick one)'}
        </option>
        {sectionList.map((sec) => <option key={sec.id} value={sec.id}>{sec.name || '(unnamed row)'}</option>)}
      </select>

      <h3 style={{ marginBottom: 6 }}>The week ahead</h3>
      <p style={{ ...muted, marginBottom: 10 }}>
        Each day from tomorrow through Sunday gets a column, then a condensed list covers the next week.
        On Saturdays the columns run through the following week instead. Days past the limit below
        move into the condensed list.
      </p>
      <div className="tv-settings-choices">
        {[3, 4, 5, 6, 7].map((n) => (
          <button
            key={n}
            className={`tv-settings-choice${tv.maxDayColumns === n ? ' tv-settings-choice--on' : ''}`}
            onClick={() => save({ maxDayColumns: n })}
          >
            Up to {n} days
          </button>
        ))}
      </div>
    </div>
  );
}
