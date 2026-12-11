import { useState } from 'react';
import { useConfig } from '../hooks/useConfig';
import {
  TV_TEXT_SIZES, TV_TILES, TV_LAYOUTS, TV_CALENDAR_RANGES, TV_WEATHER_STYLES, MIN_SECONDS, MAX_SECONDS,
  resolveTvSettings, findMealsSection, fitTiles, layoutById, newPage,
} from '../utils/tvSettings';

const muted = { fontSize: 'var(--s-sm)', color: 'var(--text-muted)' };
const select = {
  width: '100%', padding: '8px 10px', borderRadius: 6,
  border: '1px solid var(--border)', background: 'var(--surface)',
  color: 'var(--text)', fontSize: 'var(--s-base)', fontFamily: 'var(--font)',
};

function tileValue(tile) {
  return tile.type === 'list' ? `list:${tile.noteKey}` : tile.type;
}

// A small picture of a layout's tile positions, for the layout buttons.
function LayoutIcon({ id }) {
  return (
    <span className={`tv-layout-icon tv-layout-icon--${id}`} aria-hidden="true">
      {layoutById(id).slots.map((s) => <span key={s} />)}
    </span>
  );
}

// One tile position: what goes there, plus a calendar and range for
// Calendar tiles.
function TileEditor({ slot, tile, tileOptions, sources, onChange }) {
  function pickType(value) {
    if (value.startsWith('list:')) return onChange({ type: 'list', noteKey: value.slice(5) });
    if (value === 'calendar') {
      return onChange({ type: 'calendar', source: tile.source || sources[0]?.options[0]?.id || '', range: tile.range || 'week' });
    }
    onChange({ type: value });
  }
  const value = tileValue(tile);

  return (
    <div className="tv-settings-tile">
      <span style={muted}>{slot}</span>
      <select style={select} value={value} onChange={(e) => pickType(e.target.value)}>
        {tileOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        {!tileOptions.some((o) => o.id === value) && <option value={value}>(removed list)</option>}
      </select>
      {tile.type === 'calendar' && (
        <>
          <select style={select} value={tile.source} onChange={(e) => onChange({ ...tile, source: e.target.value })}>
            <option value="">Pick a calendar…</option>
            {sources.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </optgroup>
            ))}
          </select>
          <select style={select} value={tile.range} onChange={(e) => onChange({ ...tile, range: e.target.value })}>
            {TV_CALENDAR_RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </>
      )}
    </div>
  );
}

// Settings → TV: the pages the TV rotates through (each with a layout and
// tiles, plus the built-in week view), how long each stays up, text size,
// weather style and which row holds meals.
// Changes save immediately; an open TV picks them up live.
export default function TvSettingsTab() {
  const [stored, setStored] = useConfig('tv_settings');
  const [sections]         = useConfig('calendar_sections');
  const [calendars]        = useConfig('visible_calendars');
  const [keepNotes]        = useConfig('keep_notes');
  const [openId, setOpenId] = useState(null);
  const tv = resolveTvSettings(stored);
  const sectionList = sections || [];
  const guessedMeals = findMealsSection(sectionList, null);

  const tileOptions = [
    ...TV_TILES.map((t) => ({ id: t.id, label: t.label })),
    ...(keepNotes || []).filter((n) => n.visible !== false).map((n) => ({ id: `list:${n.key}`, label: `List: ${n.label || n.title}` })),
  ];
  const sources = [
    { label: 'Rows of the week grid', options: sectionList.map((s) => ({ id: `section:${s.id}`, label: s.name || '(unnamed row)' })) },
    { label: 'Calendars', options: (calendars || []).map((c) => ({ id: `cal:${c.id}`, label: c.name || c.id })) },
  ].filter((g) => g.options.length > 0);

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
  function addPage() {
    const page = newPage(tv.screens);
    save({ screens: [...tv.screens, page] });
    setOpenId(page.id);
  }
  function removePage(sc) {
    if (!window.confirm(`Remove the page "${sc.name}"?`)) return;
    save({ screens: tv.screens.filter((o) => o.id !== sc.id) });
  }

  const tvUrl = `${window.location.origin}/?tv=1`;
  const enabledCount = tv.screens.filter((sc) => sc.enabled).length;
  const tilePageCount = tv.screens.filter((sc) => sc.type === 'tiles').length;
  const shownOpenId = openId ?? tv.screens[0]?.id;

  return (
    <div className="settings-section">

      <h3 style={{ marginBottom: 6 }}>TV address</h3>
      <p style={{ ...muted, marginBottom: 8 }}>
        Open this address on the TV (or cast it) for the display-only view. It rotates through the
        pages below. Changes here show up on the TV within a few seconds.
      </p>
      <code className="tv-settings-url">{tvUrl}</code>
      <p style={{ ...muted, marginTop: 6, marginBottom: 24 }}>
        From the Linux server: <code>catt -d "Living Room TV" cast_site "{tvUrl}"</code>
      </p>

      <h3 style={{ marginBottom: 6 }}>Pages</h3>
      <p style={{ ...muted, marginBottom: 10 }}>
        The TV shows each page that's on for the time set, in this order. Build your own pages from
        tiles, or use the built-in week view.
      </p>
      <div className="tv-settings-screens">
        {tv.screens.map((sc, i) => {
          const lastEnabled = sc.enabled && enabledCount === 1;
          const open = sc.id === shownOpenId;
          const layout = sc.type === 'tiles' ? layoutById(sc.layout) : null;
          return (
            <div key={sc.id} className={`tv-settings-page${sc.enabled ? '' : ' tv-settings-screen--off'}`}>
              <div className="tv-settings-screen">
                <input
                  type="checkbox"
                  checked={sc.enabled}
                  disabled={lastEnabled}
                  title={lastEnabled ? 'At least one page must stay on' : 'Show this page'}
                  onChange={(e) => updateScreen(sc.id, { enabled: e.target.checked })}
                />
                {sc.type === 'tiles'
                  ? (
                    <input
                      key={`${sc.id}-${sc.name}`}
                      className="tv-settings-name"
                      defaultValue={sc.name}
                      aria-label="Page name"
                      onBlur={(e) => {
                        const name = e.target.value.trim();
                        if (name && name !== sc.name) updateScreen(sc.id, { name });
                        else e.target.value = sc.name;
                      }}
                      onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                    />
                  )
                  : <strong className="tv-settings-name tv-settings-name--fixed">{sc.name}</strong>}
                <button
                  className="tv-settings-expand"
                  onClick={() => setOpenId(open ? '' : sc.id)}
                  title={open ? 'Hide options' : 'Show options'}
                >
                  {layout && <LayoutIcon id={layout.id} />}
                  <span style={muted}>{open ? 'Hide' : 'Edit'}</span>
                </button>
                <label className="tv-settings-seconds">
                  <input
                    type="number"
                    min={MIN_SECONDS}
                    max={MAX_SECONDS}
                    value={sc.seconds}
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
                {sc.type === 'tiles' && (
                  <button
                    className="btn-icon"
                    disabled={tilePageCount === 1}
                    onClick={() => removePage(sc)}
                    title={tilePageCount === 1 ? 'Keep at least one tile page' : 'Remove page'}
                  >
                    🗑
                  </button>
                )}
              </div>

              {open && sc.type === 'tiles' && (
                <div className="tv-settings-page-body">
                  <span style={muted}>Layout</span>
                  <div className="tv-settings-choices" style={{ marginBottom: 12 }}>
                    {TV_LAYOUTS.map((l) => (
                      <button
                        key={l.id}
                        className={`tv-settings-choice${sc.layout === l.id ? ' tv-settings-choice--on' : ''}`}
                        onClick={() => updateScreen(sc.id, { layout: l.id, tiles: fitTiles(sc.tiles, l.id) })}
                      >
                        <LayoutIcon id={l.id} /> {l.label}
                      </button>
                    ))}
                  </div>
                  <div className={`tv-settings-tiles tv-settings-tiles--${sc.layout}`}>
                    {layout.slots.map((slot, j) => (
                      <TileEditor
                        key={slot}
                        slot={slot}
                        tile={sc.tiles[j]}
                        tileOptions={tileOptions}
                        sources={sources}
                        onChange={(tile) => updateScreen(sc.id, { tiles: sc.tiles.map((t, k) => (k === j ? tile : t)) })}
                      />
                    ))}
                  </div>
                </div>
              )}

              {open && sc.type === 'week' && (
                <div className="tv-settings-page-body">
                  <p style={{ ...muted, marginBottom: 10 }}>
                    Each day from tomorrow through Sunday gets a column, then a condensed list covers the
                    next week. On Saturdays the columns run through the following week instead. Days past
                    the limit below move into the condensed list.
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
              )}
            </div>
          );
        })}
      </div>
      <button className="btn" style={{ marginTop: 8, marginBottom: 24 }} onClick={addPage}>+ Add page</button>

      <h3 style={{ marginBottom: 6 }}>Text size</h3>
      <p style={{ ...muted, marginBottom: 10 }}>
        Text stays this size on every page. When something doesn't fit, the tile shows
        "+N more" instead of shrinking the text — so busy tiles do best in big slots.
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
        style={select}
        value={tv.mealsSectionId || ''}
        onChange={(e) => save({ mealsSectionId: e.target.value || null })}
      >
        <option value="">
          {guessedMeals ? `Automatic (${guessedMeals.name})` : 'Automatic (no row looks like meals — pick one)'}
        </option>
        {sectionList.map((sec) => <option key={sec.id} value={sec.id}>{sec.name || '(unnamed row)'}</option>)}
      </select>
    </div>
  );
}
