import { useClock } from '../hooks/useClock';

// Live flight status for calendar events. The worker (worker/src/flights.js)
// spots flight numbers, looks them up on FlightAware and saves results to the
// `flight_status` config row; these components draw them.
//
// The track is a little journey line: origin code ── ✈ ── destination code,
// with the plane gliding along it as the flight goes. Its look follows the
// flight's phase:
//   scheduled → plane parked at the gate (left), dashed route ahead
//   boarding  → parked plane pulses (within 40 min of departure)
//   taxiing   → plane nudges off the gate
//   enroute   → plane flies along, solid trail behind it
//   landed    → plane touches down at the right end, nose dipped
//   arrived   → plane parked at the destination with a green check
//   cancelled → red route with a ✕; diverted → amber

const MIN = 60_000;

function ms(iso) { const t = Date.parse(iso || ''); return Number.isFinite(t) ? t : null; }

function depTime(f) { return ms(f.departure?.actual) || ms(f.departure?.estimated) || ms(f.departure?.scheduled); }
function arrTime(f) { return ms(f.arrival?.actual) || ms(f.arrival?.estimated) || ms(f.arrival?.scheduled); }

// Phase as of `now` — the worker's phase can be up to 15 min old, so an
// in-air flight that should have landed by now is left as enroute at the end.
function livePhase(f, now) {
  const p = f.phase || 'scheduled';
  if (p === 'scheduled') {
    const dep = depTime(f);
    if (dep && now >= dep - 40 * MIN && now < dep + 30 * MIN) return 'boarding';
  }
  return p;
}

// 0..1 along the route.
function progressOf(f, phase, now) {
  if (phase === 'landed' || phase === 'arrived') return 1;
  if (phase === 'scheduled' || phase === 'boarding' || phase === 'cancelled') return 0;
  if (phase === 'taxiing') return 0.04;
  const start = ms(f.departure?.takeoff) || depTime(f);
  const end   = ms(f.arrival?.landing) || arrTime(f);
  let p = null;
  if (start && end && end > start) p = (now - start) / (end - start);
  else if (f.progress != null) p = f.progress / 100;
  if (p == null) return 0.5;
  return Math.min(0.96, Math.max(0.06, p));
}

export function formatFlightTime(iso, tz) {
  const t = ms(iso);
  if (!t) return '';
  const opts = { hour: 'numeric', minute: '2-digit' };
  try { return new Date(t).toLocaleTimeString([], tz ? { ...opts, timeZone: tz } : opts); }
  catch { return new Date(t).toLocaleTimeString([], opts); }
}

function delayOf(f) {
  const d = f.departure?.delayMin;
  return d != null && d >= 15 ? d : 0;
}

function fmtDelay(min) {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

// One-line status, e.g. "Delayed 25m · Gate B12" or "In the air · lands 3:12 PM".
export function flightStatusLine(f, now = Date.now()) {
  const phase = livePhase(f, now);
  const gate  = f.departure?.gate ? `Gate ${f.departure.gate}` : null;
  const delay = delayOf(f);
  const arrTz = f.destination?.tz;
  switch (phase) {
    case 'cancelled': return 'Cancelled';
    case 'diverted':  return 'Diverted';
    case 'arrived':   return ['Arrived', f.arrival?.baggage && `Bags: carousel ${f.arrival.baggage}`].filter(Boolean).join(' · ');
    case 'landed':    return 'Landed · taxiing to the gate';
    case 'enroute':   return `In the air · lands ${formatFlightTime(f.arrival?.landing || f.arrival?.estimated || f.arrival?.scheduled, arrTz)}`;
    case 'taxiing':   return 'Leaving the gate';
    case 'boarding':  return [delay ? `Delayed ${fmtDelay(delay)}` : 'Boarding soon', gate].filter(Boolean).join(' · ');
    default:          return [delay ? `Delayed ${fmtDelay(delay)}` : 'On time', gate].filter(Boolean).join(' · ');
  }
}

function tone(f, phase) {
  if (phase === 'cancelled') return 'bad';
  if (phase === 'diverted' || delayOf(f)) return 'warn';
  if (phase === 'arrived' || phase === 'landed') return 'done';
  return 'good';
}

function PlaneIcon() {
  // Points right.
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path transform="rotate(90 12 12)" d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
    </svg>
  );
}

// The journey line with the moving plane. `size`: 'card' | 'popout' | 'tv'.
export function FlightTrack({ flight, now, size = 'card', showCodes = true }) {
  const phase = livePhase(flight, now);
  const p     = progressOf(flight, phase, now);
  const pct   = p.toFixed(4);
  return (
    <div className={`flight-track flight-track--${size} flight-track--${phase} flight-tone--${tone(flight, phase)}`}>
      {showCodes && <span className="flight-track-code">{flight.origin?.code || '—'}</span>}
      <div className="flight-track-line" style={{ '--flight-p': pct }}>
        <span className="flight-track-dot flight-track-dot--start" />
        <span className="flight-track-trail" />
        <span className="flight-track-dot flight-track-dot--end" />
        {phase === 'cancelled'
          ? <span className="flight-track-x">✕</span>
          : <span className="flight-track-plane"><PlaneIcon /></span>}
        {phase === 'arrived' && <span className="flight-track-check">✓</span>}
      </div>
      {showCodes && <span className="flight-track-code">{flight.destination?.code || '—'}</span>}
    </div>
  );
}

// Compact strip under a week-view card title.
export function FlightCardStrip({ flight, compact }) {
  const now = useClock().getTime();
  if (!flight || flight.notFound || !flight.origin) return null;
  return (
    <div className="flight-card-strip">
      <FlightTrack flight={flight} now={now} size="card" showCodes={!compact} />
      <div className={`flight-card-status flight-tone--${tone(flight, livePhase(flight, now))}`}>
        {flightStatusLine(flight, now)}
      </div>
    </div>
  );
}

function TimeCell({ label, leg, tz, airport }) {
  const sched = leg?.scheduled;
  const best  = leg?.actual || leg?.estimated || sched;
  const moved = sched && best && Math.abs(ms(best) - ms(sched)) >= 5 * MIN;
  const where = [leg?.terminal && `Terminal ${leg.terminal}`, leg?.gate && `Gate ${leg.gate}`].filter(Boolean).join(' · ');
  return (
    <div className="flight-detail-cell">
      <div className="flight-detail-label">{label}{airport ? ` · ${airport}` : ''}</div>
      <div className="flight-detail-time">
        {formatFlightTime(best, tz)}
        {moved && <s className="flight-detail-sched">{formatFlightTime(sched, tz)}</s>}
      </div>
      {where && <div className="flight-detail-where">{where}</div>}
      {leg?.baggage && <div className="flight-detail-where">Bags: carousel {leg.baggage}</div>}
    </div>
  );
}

function ago(iso, now) {
  const m = Math.round((now - (ms(iso) || now)) / MIN);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return `${h} hour${h === 1 ? '' : 's'} ago`;
}

// Full panel inside the event pop-out.
export function FlightPanel({ flight }) {
  const now = useClock().getTime();
  if (!flight) return null;
  const faUrl = `https://www.flightaware.com/live/flight/${encodeURIComponent(flight.icao || flight.iata || '')}`;

  if (flight.notFound || !flight.origin) {
    // No live data: either FlightAware couldn't be reached (bad key, outage)
    // or it has no such flight around this time.
    const note = flight.error
      ? "Live status isn't available right now — the hub will keep trying."
      : "FlightAware has no matching flight around this event's time yet.";
    return (
      <div className="flight-panel">
        <div className="flight-panel-head">
          <span className="flight-panel-ident">✈ {flight.airline} {flight.label}</span>
        </div>
        <div className="flight-panel-note">
          {note}{' '}
          <a href={faUrl} target="_blank" rel="noreferrer">Track it on FlightAware</a>
        </div>
      </div>
    );
  }

  const phase = livePhase(flight, now);
  return (
    <div className="flight-panel">
      <div className="flight-panel-head">
        <span className="flight-panel-ident">✈ {flight.airline} {flight.label}</span>
        <span className={`flight-pill flight-tone--${tone(flight, phase)}`}>{flightStatusLine(flight, now)}</span>
      </div>
      <div className="flight-panel-cities">
        <span>{flight.origin.city || flight.origin.code}</span>
        <span>{flight.destination?.city || flight.destination?.code}</span>
      </div>
      <FlightTrack flight={flight} now={now} size="popout" />
      <div className="flight-detail-grid">
        <TimeCell label="Departs" leg={flight.departure} tz={flight.origin.tz} airport={flight.origin.code} />
        <TimeCell label="Arrives" leg={flight.arrival} tz={flight.destination?.tz} airport={flight.destination?.code} />
      </div>
      <div className="flight-panel-note">
        Updated {ago(flight.fetchedAt, now)}{flight.aircraft ? ` · ${flight.aircraft}` : ''} ·{' '}
        <a href={faUrl} target="_blank" rel="noreferrer">FlightAware</a>
      </div>
    </div>
  );
}

// TV: track + status line beneath an event title.
export function FlightTvLine({ flight, now }) {
  if (!flight || flight.notFound || !flight.origin) return null;
  const t = now?.getTime?.() ?? Date.now();
  return (
    <div className="flight-tv">
      <FlightTrack flight={flight} now={t} size="tv" />
      <div className={`flight-card-status flight-tone--${tone(flight, livePhase(flight, t))}`}>{flightStatusLine(flight, t)}</div>
    </div>
  );
}
