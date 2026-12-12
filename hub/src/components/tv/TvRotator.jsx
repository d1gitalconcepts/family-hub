import { useState, useEffect } from 'react';
import { useConfig } from '../../hooks/useConfig';
import { useClock } from '../../hooks/useClock';
import { resolveTvSettings, textSizePx } from '../../utils/tvSettings';
import TvPageScreen from './TvPageScreen';
import TvWeekScreen from './TvWeekScreen';
import TvHolidayBand from './TvHolidayBand';

const SCREENS = {
  tiles: TvPageScreen,
  week:  TvWeekScreen,
};

// TV mode's main area: cycles through the pages turned on in Settings → TV.
//
// Every enabled screen stays mounted (only the current one is shown), so
// their data stays live and a screen never flashes empty while it loads.
export default function TvRotator({ profile }) {
  const [stored] = useConfig('tv_settings');
  const tv  = resolveTvSettings(stored);
  const now = useClock();
  const screens = tv.screens.filter((sc) => sc.enabled && SCREENS[sc.type]);

  const [index, setIndex] = useState(0);
  const current = screens.length ? screens[index % screens.length] : null;

  const currentId = current?.id;
  const seconds   = current?.seconds;
  const count     = screens.length;
  useEffect(() => {
    if (!currentId || count <= 1) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % count), seconds * 1000);
    return () => clearTimeout(id);
  }, [index, currentId, seconds, count]);

  return (
    <div className="tv-main" style={{ fontSize: `${textSizePx(tv.textSize)}px` }}>
      <TvHolidayBand />
      {screens.map((sc) => {
        const Screen = SCREENS[sc.type];
        const active = sc.id === current?.id;
        return (
          <div key={sc.id} className={`tv-screen-wrap${active ? ' tv-screen-wrap--active' : ''}`}>
            <Screen
              profile={profile}
              now={now}
              fitKey={`${active}|${tv.textSize}`}
              settings={tv}
              page={sc}
            />
          </div>
        );
      })}
      {screens.length > 1 && (
        <div className="tv-dots">
          {screens.map((sc) => (
            <span key={sc.id} className={`tv-dot${sc.id === current?.id ? ' tv-dot--on' : ''}`}>
              {sc.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
