import { useConfig } from '../../hooks/useConfig';
import HolidayNavCanvas, { getActiveHoliday } from '../HolidayNavCanvas';

// The TV has no week-nav bar to decorate, so the holiday scene gets a band
// of its own under the header. It follows the same Easter eggs setting as
// the app and only appears while a holiday is active, so it costs no screen
// space the rest of the year. TvRotator re-renders it with the clock each
// minute, so it turns on and off by itself as holidays begin and end.
export default function TvHolidayBand() {
  const [navStyleCfg] = useConfig('nav_style');
  if (!navStyleCfg?.easterEggs) return null;
  const testHoliday = navStyleCfg?.testHoliday ?? null;
  const holiday = getActiveHoliday(testHoliday);
  if (!holiday) return null;
  return (
    <div className="tv-holiday-band">
      <HolidayNavCanvas key={holiday} holiday={holiday} isTest={!!testHoliday} />
    </div>
  );
}
