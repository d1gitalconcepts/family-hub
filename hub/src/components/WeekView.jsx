import { useState, useEffect } from 'react';
import { useClock } from '../hooks/useClock';
import SectionRow from './SectionRow';
import { useWeekData } from '../hooks/useWeekData';
import { useNavDecor } from '../hooks/useNavDecor';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getWeekDays(anchor) {
  const start = new Date(anchor);
  start.setDate(anchor.getDate() - anchor.getDay());
  start.setHours(0, 0, 0, 0);
  return Array.from({ length: 8 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

function sameDay(a, b) {
  return a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
}

function formatWeekLabel(days) {
  const opts = { month: 'short', day: 'numeric' };
  return `${days[0].toLocaleDateString(undefined, opts)} – ${days[7].toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 768px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const handler = (e) => setIsMobile(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return isMobile;
}

export default function WeekView({ profile }) {
  const [anchor, setAnchor] = useState(new Date());
  const days      = getWeekDays(anchor);
  const {
    events, calendars, sections: resolvedSections, forecast, rotationByDay,
    iconRules, iconRulesOverride, cardStyle: cardStyleCfg, filterRules,
    enrichments, flights, sportsDisplay: sportsDisplayCfg,
  } = useWeekData(profile, days);

  // Ticks every minute so time-of-day styling (sunrise nav, past-event
  // dimming, today's column) stays current on a display left open for days.
  const today = useClock();

  const navDecor = useNavDecor();

  const isMobile    = useIsMobile();


  // Mobile: default to today's index in the week (0=Sun … 6=Sat)
  const [mobileDayIdx, setMobileDayIdx] = useState(() => new Date().getDay());

  // At midnight, follow the date forward — but only if the person was
  // looking at the current week/day. Someone who paged to another week keeps
  // their place. (Adjusting state during render on a change is React's
  // recommended alternative to a syncing effect.)
  const [shownToday, setShownToday] = useState(today);
  if (!sameDay(shownToday, today)) {
    setShownToday(today);
    if (sameDay(getWeekDays(anchor)[0], getWeekDays(shownToday)[0])) setAnchor(today);
    if (mobileDayIdx === shownToday.getDay()) setMobileDayIdx(today.getDay());
  }


  // Build grid template: today's column is wider than the rest
  const todayIdx = days.findIndex((d) => sameDay(d, today));
  const colTemplate = days.map((_, i) =>
    i === todayIdx ? 'minmax(160px, 2fr)' : 'minmax(100px, 1fr)'
  ).join(' ');
  // day-headers includes the label spacer; section-cells does not (label is a separate flex element)
  const headerGridStyle = { gridTemplateColumns: `var(--label-w) ${colTemplate}` };
  const cellsGridStyle  = { gridTemplateColumns: colTemplate };

  function prevWeek() { const d = new Date(anchor); d.setDate(d.getDate() - 7); setAnchor(d); }
  function nextWeek() { const d = new Date(anchor); d.setDate(d.getDate() + 7); setAnchor(d); }
  function goToday()  { setAnchor(new Date()); setMobileDayIdx(new Date().getDay()); }

  const visibleDays  = isMobile ? [days[mobileDayIdx]] : days;
  const dayClasses   = days.map((d) =>
    sameDay(d, today) ? 'today' : d < today && !sameDay(d, today) ? 'past' : ''
  );


  const selectedDay = days[mobileDayIdx];
  const mobileIsToday =
    selectedDay.getDate()     === today.getDate()     &&
    selectedDay.getMonth()    === today.getMonth()    &&
    selectedDay.getFullYear() === today.getFullYear();

  return (
    <div className="main-area">
      {/* Desktop nav */}
      {!isMobile && (
        <div className="week-nav" style={navDecor.style}>
          {navDecor.layers}
          {/* Wrapper ensures content stacks above the absolute-positioned canvas */}
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', flex: 1, gap: '6px' }}>
            <button className="btn-icon" onClick={prevWeek}>‹</button>
            <span>{formatWeekLabel(days)}</span>
            <button className="btn" onClick={goToday}>Today</button>
            <button className="btn-icon" onClick={nextWeek}>›</button>
          </div>
        </div>
      )}

      {/* Mobile nav — «» week-skip removed to reduce crowding; ‹/› already wrap weeks */}
      {isMobile && (
        <div className="week-nav" style={navDecor.style}>
          {navDecor.layers}
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', flex: 1, gap: '8px' }}>
            <button className="btn-icon" onClick={() => {
              if (mobileDayIdx <= 0) { prevWeek(); setMobileDayIdx(6); }
              else setMobileDayIdx((i) => i - 1);
            }}>‹</button>
            <span style={{ flex: 1, textAlign: 'center' }}>
              {DAY_NAMES[selectedDay.getDay()]} {selectedDay.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              {rotationByDay[mobileDayIdx]?.length > 0 && (
                <span className="day-header-rotation day-header-rotation--inline">
                  {rotationByDay[mobileDayIdx].map((b) => b.label).join(' · ')}
                </span>
              )}
            </span>
            <button className="btn" onClick={goToday}>Today</button>
            <button className="btn-icon" onClick={() => {
              if (mobileDayIdx >= 6) { nextWeek(); setMobileDayIdx(0); }
              else setMobileDayIdx((i) => i + 1);
            }}>›</button>
          </div>
        </div>
      )}

      <div className="week-container">
        {/* Day headers */}
        {!isMobile && (
          <div className="day-headers" style={headerGridStyle}>
            <div className="day-header-spacer" />
            {days.map((day, i) => (
              <div key={i} className={`day-header${dayClasses[i] ? ' ' + dayClasses[i] : ''}`}>
                {DAY_NAMES[day.getDay()]}
                <span className="day-date">{day.getDate()}</span>
                {rotationByDay[i]?.length > 0 && (
                  <span className="day-header-rotation">
                    {rotationByDay[i].map((b) => (
                      <span key={b.id} className="day-header-rotation-pill">{b.label}</span>
                    ))}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="sections-body">
          {resolvedSections.map((section) => (
            <SectionRow
              key={section.id}
              section={section}
              days={visibleDays}
              events={events}
              calendarConfig={calendars}
              forecast={forecast}
              isMobile={isMobile}
              gridStyle={isMobile ? undefined : cellsGridStyle}
              dayClasses={isMobile ? undefined : dayClasses}
              iconRules={iconRules}
              iconRulesOverride={iconRulesOverride}
              cardStyle={cardStyleCfg}
              compact={cardStyleCfg?.compact || false}
              filterRules={filterRules}
              enrichments={enrichments}
              flights={flights}
              sportsDisplay={sportsDisplayCfg}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
