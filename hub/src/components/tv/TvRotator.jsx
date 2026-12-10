import { useState, useEffect } from 'react';
import { useConfig } from '../../hooks/useConfig';
import { useClock } from '../../hooks/useClock';
import { resolveTvSettings, textSizePx, TV_SCREENS } from '../../utils/tvSettings';
import TvTodayScreen from './TvTodayScreen';
import TvWeekScreen from './TvWeekScreen';

const SCREENS = {
  today: TvTodayScreen,
  week:  TvWeekScreen,
};

// TV mode's main area: cycles through the screens turned on in Settings → TV.
//
// Every enabled screen stays mounted (only the current one is shown), so
// their data stays live and a screen never flashes empty while it loads.
export default function TvRotator({ profile }) {
  const [stored] = useConfig('tv_settings');
  const tv  = resolveTvSettings(stored);
  const now = useClock();
  const screens = tv.screens.filter((sc) => sc.enabled && SCREENS[sc.id]);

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
      {screens.map((sc) => {
        const Screen = SCREENS[sc.id];
        const active = sc.id === current?.id;
        return (
          <div key={sc.id} className={`tv-screen-wrap${active ? ' tv-screen-wrap--active' : ''}`}>
            <Screen
              profile={profile}
              now={now}
              fitKey={`${active}|${tv.textSize}`}
              dayCount={tv.weekDays}
            />
          </div>
        );
      })}
      {screens.length > 1 && (
        <div className="tv-dots">
          {screens.map((sc) => (
            <span key={sc.id} className={`tv-dot${sc.id === current?.id ? ' tv-dot--on' : ''}`}>
              {TV_SCREENS.find((d) => d.id === sc.id)?.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
