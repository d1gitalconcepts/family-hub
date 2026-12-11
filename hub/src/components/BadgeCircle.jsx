// Round icon badge shown at the left of event and forecast cards: an emoji or
// a short calendar abbreviation inside a tinted circle.
//
// Built from HTML rather than SVG <text>: the TV's cast receiver draws SVG
// text blank or half-clipped once the page is scaled (TV mode), while
// ordinary text renders fine everywhere.
//
// The circle is the same size either way; an abbreviation is shrunk inside
// it (by length) rather than shrinking the circle.
export default function BadgeCircle({ color, emoji, abbrev }) {
  const len = abbrev ? Math.min(Math.max(abbrev.length, 2), 4) : 0;
  return (
    <span
      className={`event-logo-circle${abbrev && !emoji ? ' event-logo-circle--text' : ''}`}
      style={{ '--badge-color': color }}
    >
      {emoji || (abbrev && <span className={`event-logo-abbrev event-logo-abbrev--${len}`}>{abbrev}</span>)}
    </span>
  );
}
