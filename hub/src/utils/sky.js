// Sky helpers shared by the decorated-bar canvases (weather, twilight) and
// the bar background: day/night, sun and moon positions, moon, stars.

export function isoToMin(iso) {
  if (!iso) return null;
  const time = iso.includes('T') ? iso.split('T')[1] : iso;
  const [hh, mm] = time.split(':');
  return parseInt(hh, 10) * 60 + (parseInt(mm, 10) || 0);
}

function nowMin() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

// testNight (Settings preview) overrides the real time when it's set.
export function isNighttime(sunriseIso, sunsetIso, testNight = null) {
  if (testNight != null) return !!testNight;
  const now  = nowMin();
  const rise = isoToMin(sunriseIso) ?? 360;
  const set  = isoToMin(sunsetIso)  ?? 1200;
  return now < rise || now > set;
}

// Sun arcs left → right across the bar from sunrise to sunset.
export function getSunPosition(sunriseIso, sunsetIso, w, h) {
  const rise = isoToMin(sunriseIso) ?? 360;
  const set  = isoToMin(sunsetIso)  ?? 1200;
  const t    = Math.max(0, Math.min(1, (nowMin() - rise) / (set - rise)));
  const arc  = Math.sin(t * Math.PI);
  return { x: w * (0.07 + t * 0.86), y: h * (0.88 - arc * 0.60), brightness: 0.45 + 0.55 * arc };
}

// Moon arcs left → right from sunset to sunrise. With testNight it sits at
// the top of its arc.
export function getMoonNightPosition(sunriseIso, sunsetIso, w, h, testNight = null) {
  if (testNight != null) return { x: w * 0.5, y: h * 0.28, brightness: 1 };
  const now  = nowMin();
  const rise = isoToMin(sunriseIso) ?? 360;
  const set  = isoToMin(sunsetIso)  ?? 1200;
  const nightLen  = (1440 - set) + rise;
  const intoNight = now >= set ? now - set : (1440 - set) + now;
  const t   = Math.max(0, Math.min(1, intoNight / nightLen));
  const arc = Math.sin(t * Math.PI);
  return { x: w * (0.07 + t * 0.86), y: h * (0.88 - arc * 0.60), brightness: 0.50 + 0.50 * arc };
}

export function getMoonPhase() {
  const KNOWN_NEW_MOON_MS = new Date('2000-01-06T18:14:00Z').getTime();
  const LUNAR_CYCLE_MS    = 29.530589 * 24 * 60 * 60 * 1000;
  return ((Date.now() - KNOWN_NEW_MOON_MS) % LUNAR_CYCLE_MS) / LUNAR_CYCLE_MS;
}

// The moon in its real phase (0 = new, 0.5 = full). The unlit part is a
// faint earthshine disc rather than a solid dark one, so a crescent reads
// as a crescent on light and dark bars alike.
export function drawMoon(ctx, cx, cy, r, phase, brightness = 1) {
  const b = brightness;
  const glow = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 5);
  glow.addColorStop(0,   `rgba(220,215,255,${(0.22 * b).toFixed(2)})`);
  glow.addColorStop(0.5, `rgba(170,160,240,${(0.08 * b).toFixed(2)})`);
  glow.addColorStop(1,    'rgba(150,140,230,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, r * 5, 0, Math.PI * 2); ctx.fill();

  // Earthshine disc and a hairline limb
  ctx.fillStyle = `rgba(190,198,228,${(0.22 * b).toFixed(2)})`;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(235,235,250,${(0.30 * b).toFixed(2)})`;
  ctx.lineWidth = Math.max(0.6, r * 0.06);
  ctx.stroke();

  // Lit part: the limb on the sunlit side, back along the terminator.
  const waxing = phase <= 0.5;
  const side   = waxing ? 1 : -1;
  const k      = Math.cos(phase * 2 * Math.PI); // 1 new … 0 quarter … -1 full
  const lit = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 0, cx, cy, r);
  lit.addColorStop(0, `rgba(255,252,232,${Math.min(1, 0.98 * b + 0.05).toFixed(2)})`);
  lit.addColorStop(1, `rgba(232,224,186,${Math.min(1, 0.90 * b + 0.05).toFixed(2)})`);
  ctx.fillStyle = lit;
  ctx.beginPath();
  const N = 24;
  for (let i = 0; i <= N; i++) {            // limb, top → bottom
    const th = -Math.PI / 2 + (Math.PI * i) / N;
    const x = cx + side * r * Math.cos(th), y = cy + r * Math.sin(th);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  for (let i = N; i >= 0; i--) {            // terminator, bottom → top
    const th = -Math.PI / 2 + (Math.PI * i) / N;
    ctx.lineTo(cx + side * k * r * Math.cos(th), cy + r * Math.sin(th));
  }
  ctx.closePath();
  ctx.fill();
}

export function makeStars(w, h, count = 48) {
  return Array.from({ length: count }, () => ({
    x:     Math.random() * w,
    y:     Math.random() * h,
    r:     0.4 + Math.random() * 1.0,
    alpha: 0.25 + Math.random() * 0.5,
    phase: Math.random() * Math.PI * 2,
    speed: 0.6 + Math.random() * 1.4,
  }));
}

// Twinkling stars; the brightest few get a soft glow (glow = a sprite from
// glowSprite, optional).
export function drawStars(ctx, stars, t, glow) {
  for (const s of stars) {
    const a = s.alpha * (0.6 + 0.4 * Math.sin(t * 0.025 * s.speed + s.phase));
    if (glow && s.r > 1.1) {
      const g = s.r * 4;
      ctx.globalAlpha = a * 0.6;
      ctx.drawImage(glow, s.x - g, s.y - g, g * 2, g * 2);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
}
