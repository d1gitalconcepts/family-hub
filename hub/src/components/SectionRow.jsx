import { useRef, useLayoutEffect } from 'react';
import EventCard from './EventCard';
import ForecastCard from './ForecastCard';
import {
  sectionVisibleIds, sectionEventsForDay, sectionShowsForecast, forecastForDay as findForecast,
} from '../utils/sectionEvents';

export default function SectionRow({ section, days, events, calendarConfig, forecast, gridStyle, dayClasses, iconRules, iconRulesOverride, cardStyle, compact, filterRules, enrichments, flights, sportsDisplay }) {
  const cellsRef = useRef(null);

  useLayoutEffect(() => {
    if (!cellsRef.current) return;
    cellsRef.current.querySelectorAll('.day-cell').forEach(cell => {
      const cards = cell.querySelectorAll('.event-card');
      if (cards.length <= 1) return;
      cards.forEach(c => (c.style.minHeight = ''));
      const maxH = Math.max(...Array.from(cards).map(c => c.getBoundingClientRect().height));
      cards.forEach(c => (c.style.minHeight = `${maxH}px`));
    });
  });

  const showForecast = sectionShowsForecast(section);

  const colorMap     = {};
  const emojiMap     = {};
  const abbrevMap    = {};
  const printWrapMap = {};
  (calendarConfig || []).forEach((c) => {
    colorMap[c.id]     = c.color;
    emojiMap[c.id]     = c.emoji     || null;
    abbrevMap[c.id]    = c.abbrev    || null;
    printWrapMap[c.id] = c.printWrap || false;
  });
  const visibleIds = sectionVisibleIds(section, calendarConfig);

  const eventsForDay   = (day) => sectionEventsForDay(section, visibleIds, day, events, filterRules);
  const forecastForDay = (day) => (showForecast ? findForecast(forecast, day) : null);

  // Hide the entire section row if every visible day is empty
  const hasContent = days.some((day) => eventsForDay(day).length > 0 || forecastForDay(day) !== null);
  if (!hasContent) return null;

  return (
    <div className={`section-row${showForecast ? ' section-row--forecast' : ''}`}>
      <div className="section-row-label">
        {section.name && <span>{section.name}</span>}
      </div>
      <div className="section-cells" style={gridStyle} ref={cellsRef}>
        {days.map((day, i) => {
          const dayEvents   = eventsForDay(day);
          const forecastDay = forecastForDay(day);
          const isEmpty     = dayEvents.length === 0 && !forecastDay;
          return (
            <div key={i} className={`day-cell${dayClasses?.[i] ? ' ' + dayClasses[i] : ''}`}>
              {forecastDay && <ForecastCard day={forecastDay} cardStyle={cardStyle} />}
              {dayEvents.map((e) => (
                <EventCard key={e.google_id} event={e} calColor={colorMap[e.calendar_id]} calEmoji={emojiMap[e.calendar_id]} calAbbrev={abbrevMap[e.calendar_id]} iconRules={iconRules} iconRulesOverride={iconRulesOverride} cardStyle={cardStyle} compact={compact} enrichment={enrichments?.[e.google_id]} flight={flights?.[e.google_id]} sportsDisplay={sportsDisplay} printWrap={printWrapMap[e.calendar_id]} />
              ))}
              {isEmpty && <span className="day-cell-empty">—</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
