// Flight status — spots flight numbers in calendar events and looks up their
// live status on FlightAware AeroAPI, saving results to the `flight_status`
// config row ({ [google_event_id]: flight }) for the hub to show.
//
// Cost control: AeroAPI's Personal tier bills per lookup (~$0.005) against a
// $5/month free credit, so each flight is only checked when it matters:
//   • more than 3h before departure → at most every 4 hours
//   • 3h before departure until it reaches the gate → every 15 minutes
//   • once arrived or cancelled → never again
// Only events from 18h ago to 36h ahead are considered. A typical flight
// costs ~30 lookups (~$0.15).
//
// Requires secret: FLIGHTAWARE_API_KEY (npx wrangler secret put FLIGHTAWARE_API_KEY)

import { sbSelect, getConfigValue, setConfigValue } from './supabase.js';

const AEROAPI = 'https://aeroapi.flightaware.com/aeroapi';

// IATA code → ICAO code + display name. ICAO is what FlightAware resolves
// most reliably; the IATA code is what people type and tickets print.
const AIRLINES = {
  B6: { icao: 'JBU', name: 'JetBlue' },
  G4: { icao: 'AAY', name: 'Allegiant' },
  AA: { icao: 'AAL', name: 'American' },
  DL: { icao: 'DAL', name: 'Delta' },
  UA: { icao: 'UAL', name: 'United' },
  WN: { icao: 'SWA', name: 'Southwest' },
  NK: { icao: 'NKS', name: 'Spirit' },
  F9: { icao: 'FFT', name: 'Frontier' },
  AS: { icao: 'ASA', name: 'Alaska' },
  HA: { icao: 'HAL', name: 'Hawaiian' },
  SY: { icao: 'SCX', name: 'Sun Country' },
  MX: { icao: 'MXY', name: 'Breeze' },
  XP: { icao: 'VXP', name: 'Avelo' },
  AC: { icao: 'ACA', name: 'Air Canada' },
  WS: { icao: 'WJA', name: 'WestJet' },
  PD: { icao: 'POE', name: 'Porter' },
  BA: { icao: 'BAW', name: 'British Airways' },
  AF: { icao: 'AFR', name: 'Air France' },
  KL: { icao: 'KLM', name: 'KLM' },
  LH: { icao: 'DLH', name: 'Lufthansa' },
  EI: { icao: 'EIN', name: 'Aer Lingus' },
  FI: { icao: 'ICE', name: 'Icelandair' },
  VS: { icao: 'VIR', name: 'Virgin Atlantic' },
  AM: { icao: 'AMX', name: 'Aeromexico' },
};

// Airline names as people type them → IATA code. Longest first so
// "Allegiant Air" wins over a shorter alias.
const NAME_ALIASES = [
  ['british airways', 'BA'], ['virgin atlantic', 'VS'], ['allegiant air', 'G4'],
  ['alaska airlines', 'AS'], ['hawaiian airlines', 'HA'], ['sun country', 'SY'],
  ['air canada', 'AC'], ['air france', 'AF'], ['aer lingus', 'EI'],
  ['jet blue', 'B6'], ['jetblue', 'B6'], ['allegiant', 'G4'], ['american', 'AA'],
  ['delta', 'DL'], ['united', 'UA'], ['southwest', 'WN'], ['spirit', 'NK'],
  ['frontier', 'F9'], ['alaska', 'AS'], ['hawaiian', 'HA'], ['breeze', 'MX'],
  ['avelo', 'XP'], ['westjet', 'WS'], ['porter', 'PD'], ['klm', 'KL'],
  ['lufthansa', 'LH'], ['icelandair', 'FI'], ['aeromexico', 'AM'], ['aeroméxico', 'AM'],
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "JetBlue 2919", "Delta flight 1234", "United Airlines #567". A bare name
// needs a 2–4 digit number so "Atlanta United 2" isn't taken for a flight;
// with "flight"/"airlines" in between, any 1–4 digit number counts.
const NAME_RE = new RegExp(
  `\\b(${NAME_ALIASES.map(([n]) => escapeRe(n)).join('|')})` +
  `(?:\\s+(air\\s*lines|airlines|airways|air))?` +
  `(\\s+flight)?\\s*#?\\s*(\\d{1,4})\\b`,
  'i'
);

// "G4 867", "B6-2919", "DL1234" — case-sensitive and only known airline codes,
// so ordinary words and numbers don't match.
const CODE_RE = /(?<![A-Za-z0-9])([A-Z][A-Z0-9]|[0-9][A-Z])[\s-]?(\d{1,4})(?![0-9])/g;

// Find the first flight number in a piece of text, or null.
export function findFlight(text) {
  if (!text) return null;

  for (const m of text.matchAll(CODE_RE)) {
    if (AIRLINES[m[1]]) return makeFlight(m[1], m[2]);
  }

  const n = text.match(NAME_RE);
  if (n) {
    const [, name, suffix, flightWord, digits] = n;
    if (digits.length >= 2 || suffix || flightWord) {
      const code = NAME_ALIASES.find(([alias]) => alias === name.toLowerCase())?.[1];
      if (code) return makeFlight(code, digits);
    }
  }
  return null;
}

function makeFlight(code, digits) {
  const number = String(parseInt(digits, 10));
  const a = AIRLINES[code];
  return {
    iata:    `${code}${number}`,
    icao:    `${a.icao}${number}`,
    airline: a.name,
    label:   `${code} ${number}`,
  };
}

// Check title first, then location, then the (often long) description.
export function detectFlight(event) {
  return findFlight(event.summary) || findFlight(event.location) || findFlight(event.description);
}

// ── Polling schedule ─────────────────────────────────────────────────────────

const MIN = 60_000;
const HOUR = 60 * MIN;

function eventTime(event) {
  if (event.start_at) return new Date(event.start_at).getTime();
  // All-day event: treat as midday Eastern so ranges cover the whole day.
  return new Date(`${event.start_date}T17:00:00Z`).getTime();
}

function isDue(prev, event, now) {
  if (!prev?.fetchedAt) return true;
  const age = now - new Date(prev.fetchedAt).getTime();

  if (prev.phase === 'arrived' || prev.phase === 'cancelled') return false;
  if (prev.notFound) return age > 6 * HOUR;

  const dep = Date.parse(prev.departure?.estimated || prev.departure?.scheduled || '') || eventTime(event);
  const arr = Date.parse(prev.arrival?.estimated || prev.arrival?.scheduled || '') || dep + 3 * HOUR;

  if (now < dep - 3 * HOUR) return age > 4 * HOUR;
  if (now < arr + 1 * HOUR) return age > 14 * MIN;
  // Long past expected arrival with no gate arrival recorded — check now and
  // then, up to 12h, in case FlightAware fills it in late.
  if (now < arr + 12 * HOUR) return age > HOUR;
  return false;
}

// ── FlightAware lookup ───────────────────────────────────────────────────────

function phaseOf(f) {
  if (f.cancelled) return 'cancelled';
  if (f.diverted) return 'diverted';
  if (f.actual_in) return 'arrived';
  if (f.actual_on) return 'landed';
  if (f.actual_off) return 'enroute';
  if (f.actual_out) return 'taxiing';
  return 'scheduled';
}

function airport(a) {
  if (!a) return null;
  return {
    code: a.code_iata || a.code || null,
    city: a.city || null,
    name: a.name || null,
    tz:   a.timezone || null,
  };
}

function summarize(f, detected) {
  const mins = (s) => (s == null ? null : Math.round(s / 60));
  return {
    ...detected,
    phase:       phaseOf(f),
    statusText:  f.status || null,
    origin:      airport(f.origin),
    destination: airport(f.destination),
    departure: {
      scheduled: f.scheduled_out || f.scheduled_off || null,
      estimated: f.estimated_out || f.estimated_off || null,
      actual:    f.actual_out || null,
      takeoff:   f.actual_off || f.estimated_off || null,
      delayMin:  mins(f.departure_delay),
      gate:      f.gate_origin || null,
      terminal:  f.terminal_origin || null,
    },
    arrival: {
      scheduled: f.scheduled_in || f.scheduled_on || null,
      estimated: f.estimated_in || f.estimated_on || null,
      actual:    f.actual_in || null,
      landing:   f.actual_on || f.estimated_on || null,
      delayMin:  mins(f.arrival_delay),
      gate:      f.gate_destination || null,
      terminal:  f.terminal_destination || null,
      baggage:   f.baggage_claim || null,
    },
    progress:    f.progress_percent ?? null,
    aircraft:    f.aircraft_type || null,
    faFlightId:  f.fa_flight_id || null,
  };
}

async function lookupFlight(env, detected, event) {
  const t = eventTime(event);
  // Generous range around the event: Google's auto-added events start at
  // departure, but hand-typed ones ("come home") may sit at arrival time.
  const start = new Date(t - 14 * HOUR).toISOString().replace(/\.\d+Z$/, 'Z');
  const end   = new Date(t + 14 * HOUR).toISOString().replace(/\.\d+Z$/, 'Z');
  const url = `${AEROAPI}/flights/${encodeURIComponent(detected.icao)}` +
    `?ident_type=designator&start=${start}&end=${end}`;

  const res = await fetch(url, { headers: { 'x-apikey': env.FLIGHTAWARE_API_KEY, Accept: 'application/json' } });
  if (!res.ok) throw new Error(`AeroAPI ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  const flights = json.flights || [];
  if (!flights.length) return null;

  // Pick the leg whose departure or arrival is closest to the event's time.
  const dist = (f) => Math.min(
    Math.abs((Date.parse(f.scheduled_out || f.scheduled_off) || Infinity) - t),
    Math.abs((Date.parse(f.scheduled_in || f.scheduled_on) || Infinity) - t),
  );
  flights.sort((a, b) => dist(a) - dist(b));
  return summarize(flights[0], detected);
}

// ── Main entry (cron) ────────────────────────────────────────────────────────

export async function pollFlights(env) {
  if (!env.FLIGHTAWARE_API_KEY) return;

  const now = Date.now();
  const fromIso  = new Date(now - 18 * HOUR).toISOString();
  const toIso    = new Date(now + 36 * HOUR).toISOString();
  const fromDate = fromIso.slice(0, 10);
  const toDate   = toIso.slice(0, 10);

  const events = await sbSelect(env, 'calendar_events', {
    select: 'google_id,summary,description,location,start_at,start_date,is_all_day',
    or: `(and(start_at.gte.${fromIso},start_at.lte.${toIso}),and(start_date.gte.${fromDate},start_date.lte.${toDate}))`,
  });

  const prevMap = (await getConfigValue(env, 'flight_status')) || {};
  const nextMap = {};
  // Keep recent results for events no longer in the polling window (e.g.
  // earlier in the week) so their final status still shows; drop after 7 days.
  for (const [id, f] of Object.entries(prevMap)) {
    if (f?.fetchedAt && now - Date.parse(f.fetchedAt) < 7 * 24 * HOUR) nextMap[id] = f;
  }

  let changed = Object.keys(nextMap).length !== Object.keys(prevMap).length;
  let lookups = 0;

  for (const event of events || []) {
    const detected = detectFlight(event);
    if (!detected) continue;

    let prev = nextMap[event.google_id];
    // Event edited to a different flight → start fresh.
    if (prev && prev.iata !== detected.iata) prev = null;
    if (!isDue(prev, event, now)) continue;
    if (lookups >= 10) break; // safety cap per run

    lookups++;
    const fetchedAt = new Date().toISOString();
    try {
      const result = await lookupFlight(env, detected, event);
      nextMap[event.google_id] = result
        ? { ...result, fetchedAt }
        : { ...detected, notFound: true, fetchedAt };
    } catch (err) {
      console.warn(`[Flights] ${detected.label}: ${err.message}`);
      // Keep the last good data; mark the time so we don't retry every run.
      nextMap[event.google_id] = { ...(prev || detected), fetchedAt, error: err.message.slice(0, 120) };
    }
    changed = true;
  }

  if (changed) await setConfigValue(env, 'flight_status', nextMap);
  console.log(`[Flights] ${lookups} lookup(s).`);
}
