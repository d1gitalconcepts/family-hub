// Round icon badge shown at the left of event and forecast cards: an emoji or
// a short calendar abbreviation inside a tinted circle.
//
// Built from HTML rather than SVG <text>: the TV's cast receiver draws SVG
// text blank or half-clipped once the page is scaled (TV mode), while
// ordinary text renders fine everywhere.
export default function BadgeCircle({ color, emoji, abbrev }) {
  const textSize = !abbrev ? null
    : abbrev.length > 3 ? 6 : abbrev.length > 2 ? 7.5 : 9;
  return (
    <span
      className={`event-logo-circle${abbrev && !emoji ? ' event-logo-circle--text' : ''}`}
      style={{ '--badge-color': color, ...(textSize && !emoji ? { fontSize: `${textSize}px` } : {}) }}
    >
      {emoji || abbrev}
    </span>
  );
}
