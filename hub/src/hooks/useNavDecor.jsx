import { useConfig } from './useConfig';
import WeatherNavCanvas from '../components/WeatherNavCanvas';
import { weatherKind } from '../utils/weatherKind';
import { isNighttime } from '../utils/sky';
import TwilightNavCanvas from '../components/TwilightNavCanvas';
import HolidayNavCanvas, { getActiveHoliday } from '../components/HolidayNavCanvas';

// The decorated bar (Settings → nav style + Easter eggs), shared by the
// week view's nav bar and the TV's decoration band so both follow exactly
// the same rules. Returns the bar's background style, its animated canvas
// layers, and whether there is anything to show at all.

function sunriseNavBg(sunriseIso, sunsetIso) {
  const now    = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  function isoToMin(iso) {
    if (!iso) return null;
    const t = (iso.includes('T') ? iso.split('T')[1] : iso).split(':');
    return parseInt(t[0], 10) * 60 + (parseInt(t[1], 10) || 0);
  }

  const rise = isoToMin(sunriseIso) ?? 360;
  const set  = isoToMin(sunsetIso)  ?? 1200;

  // [minutes-from-midnight, [r,g,b,a] left-stop, [r,g,b,a] right-stop]
  const pts = [
    [0,              [15,  20,  80,  0.42], [25,  15,  90,  0.42]],
    [rise - 90,      [30,  20,  90,  0.42], [70,  30, 130,  0.40]],
    [rise - 15,      [190, 65,  20,  0.42], [240, 130, 40,  0.40]],
    [rise,           [255, 100, 30,  0.40], [255, 185, 65,  0.38]],
    [rise + 60,      [255, 165, 50,  0.36], [255, 210, 90,  0.30]],
    [(rise+set)/2,   [255, 210, 80,  0.26], [255, 235, 115, 0.22]],
    [set - 60,       [255, 165, 50,  0.36], [255, 210, 90,  0.30]],
    [set - 15,       [255, 85,  20,  0.42], [230, 55,  85,  0.40]],
    [set,            [235, 60,  25,  0.44], [195, 40, 105,  0.42]],
    [set + 45,       [100, 25, 120,  0.44], [55,  15, 105,  0.44]],
    [set + 120,      [15,  20,  80,  0.42], [25,  15,  90,  0.42]],
    [1440,           [15,  20,  80,  0.42], [25,  15,  90,  0.42]],
  ];

  let lo = pts[0], hi = pts[pts.length - 1];
  for (let i = 0; i < pts.length - 1; i++) {
    if (nowMin >= pts[i][0] && nowMin < pts[i + 1][0]) {
      lo = pts[i]; hi = pts[i + 1]; break;
    }
  }

  const t = hi[0] > lo[0] ? (nowMin - lo[0]) / (hi[0] - lo[0]) : 0;
  function lerp(a, b) { return a + (b - a) * t; }
  function rgba(ca, cb) {
    return `rgba(${Math.round(lerp(ca[0],cb[0]))},${Math.round(lerp(ca[1],cb[1]))},${Math.round(lerp(ca[2],cb[2]))},${lerp(ca[3],cb[3]).toFixed(2)})`;
  }

  return { background: `linear-gradient(90deg, ${rgba(lo[1], hi[1])}, ${rgba(lo[2], hi[2])})` };
}

const WEATHER_BG = {
  clear:        'linear-gradient(90deg, rgba(100,160,220,0.28), rgba(70,130,200,0.22))',
  partly:       'linear-gradient(90deg, rgba(120,150,195,0.30), rgba(95,130,180,0.25))',
  overcast:     'linear-gradient(90deg, rgba(110,115,135,0.36), rgba(90,95,118,0.34))',
  fog:          'linear-gradient(90deg, rgba(165,165,178,0.36), rgba(148,148,165,0.33))',
  drizzle:      'linear-gradient(90deg, rgba(65,90,130,0.38),   rgba(50,75,118,0.35))',
  rain:         'linear-gradient(90deg, rgba(48,68,110,0.44),   rgba(32,52,95,0.42))',
  'heavy-rain': 'linear-gradient(90deg, rgba(32,48,90,0.50),    rgba(18,36,75,0.48))',
  snow:         'linear-gradient(90deg, rgba(185,205,225,0.32), rgba(200,218,235,0.27))',
  storm:        'linear-gradient(90deg, rgba(20,24,48,0.56),    rgba(12,15,38,0.54))',
};

// At night the sky darkens: a navy veil over the day colour, stronger for
// clear and partly cloudy skies (so stars and moon show) and lighter for the
// already-grey wet ones. Capped near the storm bar's darkness so the bar's
// text stays readable.
const NIGHT_VEIL = { clear: 0.40, partly: 0.36 };
function weatherBg(kind, night) {
  const day = WEATHER_BG[kind] || WEATHER_BG.clear;
  if (!night) return day;
  const a = NIGHT_VEIL[kind] ?? (kind === 'storm' ? 0.10 : 0.22);
  return `linear-gradient(rgba(12,16,48,${a}), rgba(12,16,48,${a})), ${day}`;
}

export function useNavDecor() {
  const [weatherCurrent] = useConfig('weather_current');
  const [navStyleCfg]    = useConfig('nav_style');
  const [forecast]       = useConfig('weather_forecast');

  // testCode overrides real conditions for preview; otherwise use weather_current code (Open-Meteo)
  // with hourly forecast fallback. Returns undefined while config hasn't loaded yet (suppresses flash).
  const currentWeatherCode = (() => {
    if (navStyleCfg?.testCode != null) return navStyleCfg.testCode;
    if (weatherCurrent === undefined) return undefined;
    if (weatherCurrent?.code  != null) return weatherCurrent.code;
    const hourStr = String(new Date().getHours()).padStart(2, '0') + ':00';
    return (forecast?.[0]?.hourly || []).find((h) => h.hour === hourStr)?.code ?? null;
  })();

  const navBg = (() => {
    const preset = navStyleCfg?.preset;
    if (!preset || preset === 'none') return {};
    if (preset === 'accent')  return { background: 'color-mix(in srgb, var(--accent) 18%, var(--bg-secondary))' };
    if (preset === 'sunrise') return sunriseNavBg(forecast?.[0]?.sunrise, forecast?.[0]?.sunset);
    if (preset === 'weather') return currentWeatherCode === undefined ? { position: 'relative', overflow: 'hidden' } : {
      background: weatherBg(weatherKind(currentWeatherCode), isNighttime(forecast?.[0]?.sunrise, forecast?.[0]?.sunset, navStyleCfg?.testNight ?? null)),
      position: 'relative',
      overflow: 'hidden',
    };
    if (preset === 'twilight') return {
      background: 'linear-gradient(90deg, rgba(148,60,215,0.32), rgba(228,75,165,0.32))',
      position: 'relative',
      overflow: 'hidden',
    };

    // Preset colors use rgba so they tint rather than override — works in both light and dark mode
    const PRESET_COLORS = {
      ocean:    ['rgba(30,130,255,0.32)',  'rgba(0,205,225,0.32)'],
      forest:   ['rgba(35,170,70,0.32)',   'rgba(120,205,55,0.32)'],
      twilight: null, // handled separately below with canvas overlay
      slate:    ['rgba(85,125,168,0.28)',  'rgba(135,170,208,0.28)'],
    };

    const c3raw  = navStyleCfg?.color3 || null;
    const spread = navStyleCfg?.centerSpread ?? 30; // % of bar the center color occupies
    const cStart = Math.max(0,  (100 - spread) / 2);
    const cEnd   = Math.min(100, (100 + spread) / 2);

    if (preset === 'custom') {
      const c1 = navStyleCfg?.color1 || '#a1c4fd';
      const c2 = navStyleCfg?.color2 || '#c2e9fb';
      const stops = c3raw
        ? `${c1}, ${c3raw} ${cStart}%, ${c3raw} ${cEnd}%, ${c2}`
        : `${c1}, ${c2}`;
      return { background: `linear-gradient(90deg, ${stops})` };
    }

    const colors = PRESET_COLORS[preset];
    if (!colors) return {};
    const [c1, c2] = colors;
    // Center color: convert hex to rgba so it blends consistently with the preset's opacity
    const c3 = c3raw ? (() => {
      const r = parseInt(c3raw.slice(1,3),16), g = parseInt(c3raw.slice(3,5),16), b = parseInt(c3raw.slice(5,7),16);
      return `rgba(${r},${g},${b},0.32)`;
    })() : null;
    const stops = c3
      ? `${c1}, ${c3} ${cStart}%, ${c3} ${cEnd}%, ${c2}`
      : `${c1}, ${c2}`;
    return { background: `linear-gradient(90deg, ${stops})` };
  })();

  const activeHoliday = navStyleCfg?.easterEggs
    ? getActiveHoliday(navStyleCfg?.testHoliday ?? null)
    : null;

  const style = activeHoliday
    ? { ...navBg, position: 'relative', overflow: 'hidden' }
    : navBg;

  const preset = navStyleCfg?.preset;
  const layers = (
    <>
      {preset === 'weather' && currentWeatherCode !== undefined && <WeatherNavCanvas code={currentWeatherCode} sunrise={forecast?.[0]?.sunrise} sunset={forecast?.[0]?.sunset} testNight={navStyleCfg?.testNight ?? null} />}
      {preset === 'twilight' && <TwilightNavCanvas />}
      {activeHoliday && <HolidayNavCanvas key={activeHoliday} holiday={activeHoliday} isTest={!!navStyleCfg?.testHoliday} />}
    </>
  );

  return { style, layers, decorated: (!!preset && preset !== 'none') || !!activeHoliday };

}
