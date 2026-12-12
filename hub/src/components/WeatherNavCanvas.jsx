import { useEffect, useRef } from 'react';
import { fitCanvas, framePacer, glowSprite } from '../utils/navCanvas';
import { weatherKind } from '../utils/weatherKind';
import {
  isNighttime, getSunPosition, getMoonNightPosition, getMoonPhase,
  drawMoon, makeStars, drawStars,
} from '../utils/sky';

// The weather bar: an animated scene for the current conditions. Motion is
// tuned in 60fps "frames" and scaled by framePacer, so it runs at the same
// speed on any screen. Sizes are relative to the bar height (h) so the
// scene looks the same in the week bar and the TV band.

// Returns 1 (light), 2 (moderate), or 3 (heavy) for precipitation kinds
function weatherIntensity(code) {
  if (code === 51 || code === 61 || code === 71 || code === 80 || code === 85 || code === 77) return 1;
  if (code === 53 || code === 63 || code === 73 || code === 81)                               return 2;
  if (code === 55 || code === 65 || code === 67 || code === 75 || code === 82 || code === 86) return 3;
  if (code === 95)                                                                            return 2;
  if (code === 96 || code === 99)                                                             return 3;
  return 2;
}

const rand = (a, b) => a + Math.random() * (b - a);

// ─── sun ─────────────────────────────────────────────────────────────────────

function drawSun(ctx, cx, cy, r, t, brightness = 1) {
  const b = brightness;
  const glowG = Math.round(180 + 40 * b);
  const glow  = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 7);
  glow.addColorStop(0,   `rgba(255,${glowG},80,${(0.22 * b).toFixed(2)})`);
  glow.addColorStop(0.4, `rgba(255,${glowG},60,${(0.09 * b).toFixed(2)})`);
  glow.addColorStop(1,    'rgba(255,170,40,0)');
  ctx.beginPath();
  ctx.arc(cx, cy, r * 7, 0, Math.PI * 2);
  ctx.fillStyle = glow;
  ctx.fill();

  ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a     = (i / 8) * Math.PI * 2 + t * 0.002;
    const pulse = 0.75 + 0.25 * Math.sin(t * 0.032 + i * 0.72);
    const inner = r * 1.45;
    const outer = r * (2.0 + 0.5 * pulse);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctx.strokeStyle = `rgba(255,215,80,${(b * (0.30 + 0.22 * pulse)).toFixed(2)})`;
    ctx.stroke();
  }

  const coreG     = Math.round(195 + 50 * b);
  const coreB     = Math.round(40  + 50 * b);
  const corePulse = 1 + Math.sin(t * 0.018) * 0.04;
  const core = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, 0, cx, cy, r * corePulse);
  core.addColorStop(0,   `rgba(255,${Math.min(255,Math.round(coreG*1.2))},${Math.min(255,Math.round(coreB*2))},${Math.min(1,0.92*b+0.08).toFixed(2)})`);
  core.addColorStop(0.6, `rgba(255,${coreG},${coreB},${Math.min(1,0.78*b+0.10).toFixed(2)})`);
  core.addColorStop(1,   `rgba(255,${Math.round(coreG*0.7)},30,${Math.min(1,0.50*b+0.12).toFixed(2)})`);
  ctx.beginPath();
  ctx.arc(cx, cy, r * corePulse, 0, Math.PI * 2);
  ctx.fillStyle = core;
  ctx.fill();
}

// ─── atmosphere (soft drifting haze behind every scene) ─────────────────────

function makeHaze(w, h) {
  return Array.from({ length: 4 }, () => ({
    x:     rand(-0.1, 1.1) * w,
    baseY: h * rand(0.2, 0.8),
    r:     Math.max(w, h) * rand(0.55, 1.1),
    dx:    (Math.random() < 0.5 ? 1 : -1) * rand(0.04, 0.11),
    phase: rand(0, Math.PI * 2),
    alpha: rand(0.055, 0.10),
  }));
}

function drawHaze(ctx, haze, w, h, t, fr) {
  for (const f of haze) {
    f.x += f.dx * fr;
    if (f.x > w + f.r) f.x = -f.r;
    if (f.x < -f.r)    f.x =  w + f.r;
    const fy = f.baseY + Math.sin(t * 0.004 + f.phase) * h * 0.18;
    const g  = ctx.createRadialGradient(f.x, fy, 0, f.x, fy, f.r);
    g.addColorStop(0, `rgba(255,255,255,${f.alpha})`);
    g.addColorStop(1,  'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(f.x, fy, f.r, 0, Math.PI * 2); ctx.fill();
  }
}

// ─── clouds ──────────────────────────────────────────────────────────────────

// One puffy cumulus: a union of circles with a flat-ish base, lit from
// above (bright top, cool grey belly) so it reads on light and dark bars.
function makeCloud(r) {
  const n = 4 + Math.floor(Math.random() * 3);
  const puffs = [];
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0.5 : i / (n - 1);
    const pr = r * (0.42 + Math.sin(u * Math.PI) * 0.45) * rand(0.85, 1.1);
    puffs.push({ dx: (u - 0.5) * r * 2.6, dy: -pr * 0.55 + r * 0.25, r: pr });
  }
  return { r, puffs };
}

function drawCloud(ctx, cx, cy, cloud, tone) {
  const { r, puffs } = cloud;
  const top = cy - r * 1.1, bot = cy + r * 0.45;
  const g = ctx.createLinearGradient(0, top, 0, bot);
  g.addColorStop(0, tone.top);
  g.addColorStop(1, tone.bottom);
  ctx.fillStyle = g;
  ctx.beginPath();
  for (const p of puffs) {
    ctx.moveTo(cx + p.dx + p.r, cy + p.dy);
    ctx.arc(cx + p.dx, cy + p.dy, p.r, 0, Math.PI * 2);
  }
  // Flat base so the puffs join into one cloud
  ctx.rect(cx + puffs[0].dx, cy - r * 0.1, puffs[puffs.length - 1].dx - puffs[0].dx, r * 0.45);
  ctx.fill();
}

const CLOUD_TONES = {
  white: { top: 'rgba(255,255,255,0.95)', bottom: 'rgba(192,204,222,0.92)' },
  grey:  { top: 'rgba(196,202,214,0.80)', bottom: 'rgba(120,128,148,0.82)' }, // night clouds
  // Overcast deck: translucent so the bar's text stays readable through it
  deckBack:  { top: 'rgba(238,241,247,0.55)', bottom: 'rgba(170,178,196,0.50)' },
  deckMid:   { top: 'rgba(210,215,226,0.50)', bottom: 'rgba(138,146,166,0.48)' },
  deckFront: { top: 'rgba(186,192,206,0.42)', bottom: 'rgba(110,118,140,0.40)' },
};

// Partly cloudy: a few separate clouds drifting past the sun or moon.
function makePartlyClouds(w, h) {
  const n = Math.max(3, Math.round(w / 260));
  return Array.from({ length: n }, (_, i) => ({
    x: (w / n) * (i + rand(0.1, 0.9)),
    y: h * rand(0.42, 0.62),
    speed: rand(0.10, 0.22),
    cloud: makeCloud(h * rand(0.22, 0.32)),
  }));
}

// Overcast: a continuous deck of clouds in three layers, darker and faster
// toward the front, so the sky visibly rolls by.
function makeCloudDeck(w, h) {
  const layers = [
    { tone: CLOUD_TONES.deckBack,  y: 0.18, r: 0.28, speed: 0.06 },
    { tone: CLOUD_TONES.deckMid,   y: 0.34, r: 0.26, speed: 0.11 },
    { tone: CLOUD_TONES.deckFront, y: 0.52, r: 0.22, speed: 0.18 },
  ];
  return layers.map((L) => {
    const spacing = h * L.r * 2.4;
    const count = Math.ceil(w / spacing) + 2;
    return {
      ...L,
      period: count * spacing,
      clouds: Array.from({ length: count }, (_, i) => ({
        x: i * spacing + rand(-0.2, 0.2) * spacing,
        y: h * (L.y + rand(-0.06, 0.06)),
        cloud: makeCloud(h * L.r * rand(0.85, 1.15)),
      })),
    };
  });
}

// ─── fog ─────────────────────────────────────────────────────────────────────

// Long, low mist bands sliding sideways at different speeds; pale and
// grey bands alternate so the movement shows on any bar colour.
function makeFogBands(w, h) {
  return Array.from({ length: 9 }, (_, i) => ({
    x:  rand(-0.3, 1.0) * w,
    y:  h * (0.15 + (i / 8) * 0.75) + rand(-0.06, 0.06) * h,
    bw: w * rand(0.35, 0.7),
    bh: h * rand(0.35, 0.6),
    dx: (i % 2 ? 1 : -1) * rand(0.10, 0.28),
    a:  rand(0.35, 0.6),
    pale: i % 3 !== 2,
    phase: rand(0, Math.PI * 2),
  }));
}

// ─── precipitation ──────────────────────────────────────────────────────────

const SIN_A = Math.sin(Math.PI / 10);
const COS_A = Math.cos(Math.PI / 10);

function makeRain(kind, intensity, w, h) {
  const area = Math.max(0.5, w / 700);
  const spec = {
    drizzle:      { n: [22, 32, 44][intensity - 1], len: [4, 7],   v: [2.2, 3.6],  a: [0.60, 0.90], lw: 1.2 },
    rain:         { n: [26, 40, 54][intensity - 1], len: [8, 15],  v: [4.5, 8],    a: [0.55, 0.85], lw: 1.3 },
    'heavy-rain': { n: 62,                          len: [14, 26], v: [9, 14],     a: [0.45, 0.80], lw: 1.5 },
    storm:        { n: 62,                          len: [14, 26], v: [9, 14],     a: [0.45, 0.80], lw: 1.5 },
  }[kind];
  if (!spec) return null;
  const s = h / 48; // drops scale with the bar height
  return {
    lw: spec.lw * Math.max(1, s * 0.8),
    drops: Array.from({ length: Math.round(spec.n * area) }, () => ({
      x: rand(0, w), y: rand(0, h),
      len: rand(...spec.len) * s, speed: rand(...spec.v) * s, alpha: rand(...spec.a),
    })),
    splashes: [],
    splashChance: kind === 'drizzle' ? 0.15 : 0.6,
  };
}

// Snow in three depth layers: far flakes small, faint and slow; near flakes
// big, soft and quick.
function makeSnow(intensity, w, h) {
  const area = Math.max(0.5, w / 700);
  const mult = [0.6, 1, 1.6][intensity - 1];
  const spd  = [0.6, 1, 1.5][intensity - 1];
  const s    = h / 48;
  const layer = (n, r0, r1, v0, v1, a0, a1, z) => Array.from({ length: Math.round(n * mult * area) }, () => ({
    x: rand(0, w), y: rand(0, h), r: rand(r0, r1) * s, v: rand(v0, v1) * spd * s,
    a: rand(a0, a1), sway: rand(3, 9) * z * s, freq: rand(0.012, 0.03), phase: rand(0, Math.PI * 2), z,
  }));
  return [
    ...layer(18, 0.5, 0.9, 0.18, 0.30, 0.35, 0.55, 0.5),
    ...layer(14, 1.0, 1.7, 0.30, 0.50, 0.60, 0.85, 0.8),
    ...layer(6,  2.0, 3.2, 0.50, 0.80, 0.80, 0.95, 1.2),
  ];
}

// A forked lightning bolt from the top of the bar to the bottom.
function makeBolt(w, h) {
  const pts = [];
  let x = rand(0.15, 0.85) * w, y = -2;
  pts.push([x, y]);
  while (y < h) {
    y += rand(0.10, 0.22) * h;
    x += rand(-0.07, 0.07) * h * 2;
    pts.push([x, Math.min(y, h + 2)]);
  }
  const from = 1 + Math.floor(Math.random() * Math.max(1, pts.length - 3));
  const branch = [pts[from]];
  let [bx, by] = pts[from];
  const dir = Math.random() < 0.5 ? -1 : 1;
  for (let i = 0; i < 3; i++) {
    bx += dir * rand(0.08, 0.2) * h; by += rand(0.1, 0.18) * h;
    branch.push([bx, by]);
  }
  return { pts, branch, life: 1 };
}

function strokePath(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

// ─── component ───────────────────────────────────────────────────────────────

export default function WeatherNavCanvas({ code, sunrise, sunset, testNight }) {
  const canvasRef = useRef(null);
  const kind      = weatherKind(code);
  const intensity = weatherIntensity(code);
  const moonPhase = getMoonPhase();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pace = framePacer();
    const sprites = { star: glowSprite([255, 255, 255], 32), flake: glowSprite([255, 255, 255], 32), bolt: glowSprite([235, 235, 255]) };

    let animId, t = 0, w = 0, h = 0, k = 1;
    let flash = 0, flashes = 0, bolt = null;
    let haze = [], stars = [], partly = [], deck = [], fog = [], rain = null, snow = [];

    function resize() {
      ({ w, h, k } = fitCanvas(canvas));
      haze   = makeHaze(w, h);
      stars  = kind === 'clear' || kind === 'partly' ? makeStars(w, h, Math.round(48 * Math.max(0.5, w / 700))) : [];
      partly = kind === 'partly'   ? makePartlyClouds(w, h) : [];
      deck   = kind === 'overcast' ? makeCloudDeck(w, h)    : [];
      fog    = kind === 'fog'      ? makeFogBands(w, h)     : [];
      rain   = makeRain(kind, intensity, w, h);
      snow   = kind === 'snow'     ? makeSnow(intensity, w, h) : [];
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement || canvas);

    // Sun by day, moon and stars by night (clear and partly cloudy).
    function drawSky() {
      const night = isNighttime(sunrise, sunset, testNight);
      const r = h * 0.28;
      if (night) {
        drawStars(ctx, stars, t, sprites.star);
        const pos = getMoonNightPosition(sunrise, sunset, w, h, testNight);
        drawMoon(ctx, pos.x, pos.y, r, moonPhase, pos.brightness);
      } else {
        const pos = getSunPosition(sunrise, sunset, w, h);
        drawSun(ctx, pos.x, pos.y, r, t, pos.brightness);
      }
    }

    function drawRain(fr) {
      const { drops, splashes, lw } = rain;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      for (const p of drops) {
        p.y += p.speed * COS_A * fr;
        p.x += p.speed * SIN_A * fr;
        if (p.y > h) {
          if (Math.random() < rain.splashChance && splashes.length < 40) splashes.push({ x: p.x, life: 1, s: p.len * 0.25 });
          p.y = -p.len - rand(0, h * 0.3); p.x = rand(-0.1, 1) * w;
        }
        if (p.x > w + p.len) p.x -= w;
        ctx.strokeStyle = `rgba(165,195,245,${p.alpha})`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.len * SIN_A, p.y - p.len * COS_A);
        ctx.stroke();
      }
      // Splashes: two short droplet arcs flicking up and out of the impact
      ctx.lineWidth = Math.max(0.8, lw * 0.7);
      for (let i = splashes.length - 1; i >= 0; i--) {
        const sp = splashes[i];
        sp.life -= 0.08 * fr;
        if (sp.life <= 0) { splashes.splice(i, 1); continue; }
        const age = 1 - sp.life;
        const spread = sp.s * (0.5 + age * 1.6);
        const lift = Math.sin(age * Math.PI) * sp.s * 1.4;
        ctx.strokeStyle = `rgba(160,190,240,${(sp.life * 0.85).toFixed(2)})`;
        ctx.beginPath();
        for (const d of [-1, 1]) {
          ctx.moveTo(sp.x + d * spread * 0.25, h - 1);
          ctx.quadraticCurveTo(sp.x + d * spread * 0.7, h - 1 - lift * 1.3, sp.x + d * spread, h - 1 - lift * 0.4);
        }
        ctx.stroke();
      }
    }

    function drawSnow(fr) {
      for (const f of snow) {
        f.y += f.v * fr;
        if (f.y > h + f.r * 3) { f.y = -f.r * 3; f.x = rand(0, w); }
        const x = f.x + Math.sin(t * f.freq + f.phase) * f.sway;
        if (f.r >= 1.2) {
          const g = f.r * 2.2;
          ctx.globalAlpha = f.a * 0.7;
          ctx.drawImage(sprites.flake, x - g, f.y - g, g * 2, g * 2);
          ctx.globalAlpha = 1;
        }
        // Solid white core with a faint cool rim, so flakes show on light
        // bars as well as dark ones
        const cr = f.r >= 1.2 ? f.r * 0.7 : f.r;
        ctx.beginPath(); ctx.arc(x, f.y, cr, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.a})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(120,140,178,${(f.a * 0.45).toFixed(2)})`;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }

    function drawStorm(fr) {
      // A strike: a bolt and a double flicker of light, every few seconds
      if (!bolt && Math.random() < 0.004 * fr) { bolt = makeBolt(w, h); flash = 0.38; flashes = 1; }
      if (flash > 0) {
        ctx.fillStyle = `rgba(240,240,255,${flash.toFixed(2)})`;
        ctx.fillRect(0, 0, w, h);
        flash = Math.max(0, flash - 0.05 * fr);
        if (flash === 0 && flashes === 1 && Math.random() < 0.7) { flash = 0.26; flashes = 2; }
      }
      if (bolt) {
        const a = Math.max(0, bolt.life);
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(190,200,255,${(a * 0.35).toFixed(2)})`;
        ctx.lineWidth = Math.max(3, h * 0.10);
        strokePath(ctx, bolt.pts);
        ctx.strokeStyle = `rgba(255,255,240,${a.toFixed(2)})`;
        ctx.lineWidth = Math.max(1.2, h * 0.03);
        strokePath(ctx, bolt.pts);
        ctx.lineWidth = Math.max(0.8, h * 0.018);
        strokePath(ctx, bolt.branch);
        bolt.life -= 0.06 * fr;
        if (bolt.life <= 0) bolt = null;
      }
    }

    function draw() {
      const fr = pace();
      t += fr;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, w, h);

      drawHaze(ctx, haze, w, h, t, fr);

      if (kind === 'clear') {
        drawSky();

      } else if (kind === 'partly') {
        drawSky();
        const night = isNighttime(sunrise, sunset, testNight);
        for (const c of partly) {
          c.x += c.speed * fr;
          const half = c.cloud.r * 1.8;
          if (c.x - half > w) c.x = -half;
          drawCloud(ctx, c.x, c.y, c.cloud, night ? CLOUD_TONES.grey : CLOUD_TONES.white);
        }

      } else if (kind === 'overcast') {
        for (const L of deck) {
          for (const c of L.clouds) {
            c.x += L.speed * fr;
            if (c.x > w + c.cloud.r * 1.8) c.x -= L.period;
            drawCloud(ctx, c.x, c.y, c.cloud, L.tone);
          }
        }

      } else if (kind === 'fog') {
        for (const b of fog) {
          b.x += b.dx * fr;
          if (b.x > w + b.bw * 0.5) b.x = -b.bw * 1.5;
          if (b.x < -b.bw * 1.5)    b.x = w + b.bw * 0.5;
          const y = b.y + Math.sin(t * 0.006 + b.phase) * h * 0.05;
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
          const c = b.pale ? '248,249,252' : '150,156,172';
          g.addColorStop(0, `rgba(${c},${b.a})`);
          g.addColorStop(0.6, `rgba(${c},${(b.a * 0.45).toFixed(2)})`);
          g.addColorStop(1, `rgba(${c},0)`);
          ctx.save();
          ctx.translate(b.x + b.bw / 2, y);
          ctx.scale(b.bw / 2, b.bh / 2);
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }

      } else if (kind === 'snow') {
        drawSnow(fr);

      } else if (rain) {
        if (kind === 'storm') drawStorm(fr);
        drawRain(fr);
      }

      animId = requestAnimationFrame(draw);
    }

    draw();
    return () => { cancelAnimationFrame(animId); ro.disconnect(); };
  }, [kind, intensity, moonPhase, testNight, sunrise, sunset]);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    />
  );
}
