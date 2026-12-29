import { useEffect, useRef } from 'react';
import { fitCanvas, glowSprite } from '../utils/navCanvas';

// ─── date helpers ──────────────────────────────────────────────────────────────

function easterDate(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  return new Date(year, month - 1, ((h + l - 7 * m + 114) % 31) + 1);
}

function nthWeekday(year, month0, weekday, n) {
  const d = new Date(year, month0, 1);
  return new Date(year, month0, 1 + ((weekday - d.getDay() + 7) % 7) + (n - 1) * 7);
}

function lastWeekday(year, month0, weekday) {
  const last = new Date(year, month0 + 1, 0);
  return new Date(year, month0, last.getDate() - ((last.getDay() - weekday + 7) % 7));
}

export function getActiveHoliday(testHoliday) {
  if (testHoliday) return testHoliday;
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();

  function inRange(start, end) {
    const s = new Date(start); s.setHours(0, 0, 0, 0);
    const e = new Date(end);   e.setHours(23, 59, 59, 999);
    return now >= s && now <= e;
  }
  function offset(base, days) { const r = new Date(base); r.setDate(r.getDate() + days); return r; }

  if ((m === 12 && d >= 26) || (m === 1 && d <= 1)) return 'newyears';
  if (m === 2 && d >= 11 && d <= 14)                return 'valentines';

  if (m === 3 && d >= 14 && d <= 17)                 return 'stpatricks';
  const easter = easterDate(y);
  if (inRange(offset(easter, -3), easter))            return 'easter';

  // Masters: the first full week of April (Mon–Sun of tournament week)
  const mastersMon = nthWeekday(y, 3, 1, 1);
  if (inRange(mastersMon, offset(mastersMon, 6))) return 'masters';

  const motherDay    = nthWeekday(y, 4, 0, 2);
  const memorialDay  = lastWeekday(y, 4, 1);
  const fatherDay    = nthWeekday(y, 5, 0, 3);
  const thanksgiving = nthWeekday(y, 10, 4, 4);

  if (inRange(offset(motherDay, -2), motherDay))       return 'mothersday';
  if (inRange(offset(memorialDay, -2), memorialDay))   return 'memorialday';
  if (inRange(offset(fatherDay, -2), fatherDay))       return 'fathersday';
  if (m === 7 && d >= 1 && d <= 4)                    return 'july4';
  if (m === 10 && d >= 25)                             return 'halloween';
  if (inRange(offset(thanksgiving, -3), thanksgiving)) return 'thanksgiving';
  if (m === 12 && d >= 11 && d <= 25)                 return 'christmas';
  return null;
}

export const HOLIDAYS = [
  { key: 'newyears',     label: "🥂 New Year's" },
  { key: 'valentines',   label: "❤️ Valentine's Day" },
  { key: 'stpatricks',   label: "🍀 St. Patrick's Day" },
  { key: 'easter',       label: '🐣 Easter' },
  { key: 'mothersday',   label: "🌸 Mother's Day" },
  { key: 'memorialday',  label: '🇺🇸 Memorial Day' },
  { key: 'fathersday',   label: "🏌️ Father's Day" },
  { key: 'july4',        label: '🎆 Fourth of July' },
  { key: 'halloween',    label: '🎃 Halloween' },
  { key: 'masters',      label: '⛳ The Masters' },
  { key: 'thanksgiving', label: '🦃 Thanksgiving' },
  { key: 'christmas',    label: '🎄 Christmas' },
];

// ─── shared ────────────────────────────────────────────────────────────────────

function rand(min, max) { return min + Math.random() * (max - min); }

// The week bar has the ‹ button at its left end and Today / › at its right, on
// top of the canvas. Scenes place anything that matters on the "stage" between
// them; skies, ground and scenery still run the full width. The TV band has no
// buttons, so there the stage is the whole canvas.
let insets = { l: 0, r: 0 };   // set just before a scene is built
const stageOf = (w) => ({ L: insets.l, R: w - insets.r, W: w - insets.l - insets.r });

function measureInsets(canvas, w) {
  const box = canvas.getBoundingClientRect();
  const scale = box.width / w || 1;                // TV mode scales the page
  let l = 0, r = 0;
  for (const button of canvas.parentElement?.querySelectorAll('button') ?? []) {
    const b = button.getBoundingClientRect();
    const from = (b.left - box.left) / scale, to = (b.right - box.left) / scale;
    if ((from + to) / 2 < w / 2) l = Math.max(l, to + 4);
    else r = Math.max(r, w - from + 4);
  }
  // on a phone there isn't room to give up both ends
  return w - l - r < 420 ? { l: 0, r: 0 } : { l, r };
}

// ─── Halloween ────────────────────────────────────────────────────────────────

// Halloween night: flickering jack-o-lanterns, a witch crossing the moon, bats,
// a ghost that peeks up now and then, and a spider on its thread.
function jack(c, x, base, r, face, t, p) {
  const flick = 0.82 + Math.sin(t*9 + p)*0.09 + Math.sin(t*23 + p*3)*0.06 + Math.random()*0.04;
  const y = base - r*0.82;
  const halo = c.createRadialGradient(x, y, r*0.4, x, y, r*2);
  halo.addColorStop(0, `rgba(255,160,30,${0.34*flick})`); halo.addColorStop(1, 'rgba(255,140,20,0)');
  c.fillStyle = halo; c.beginPath(); c.arc(x, y, r*2, 0, TAU); c.fill();
  c.fillStyle = '#4f7d2a'; c.beginPath(); c.moveTo(x - r*0.14, y - r*0.72); c.quadraticCurveTo(x - r*0.05, y - r*1.2, x + r*0.28, y - r*1.18); c.lineTo(x + r*0.16, y - r*0.72); c.fill();
  for (const [dx, rx, col] of [[-0.56, 0.52, '#d9600c'], [0.56, 0.52, '#d9600c'], [-0.3, 0.56, '#ee7412'], [0.3, 0.56, '#ee7412'], [0, 0.5, '#ff8a1f']]) {
    c.fillStyle = col; c.beginPath(); c.ellipse(x + dx*r, y, rx*r, r*0.82, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(120,45,0,0.45)'; c.lineWidth = r*0.05; c.stroke();
  }
  c.fillStyle = `rgb(255,${Math.round(205 + 40*flick)},${Math.round(60 + 50*flick)})`;
  const tri = (ax, ay, bx, by, cx, cy) => { c.beginPath(); c.moveTo(x + ax*r, y + ay*r); c.lineTo(x + bx*r, y + by*r); c.lineTo(x + cx*r, y + cy*r); c.closePath(); c.fill(); };
  if (face === 0) { tri(-0.55,-0.08, -0.35,-0.42, -0.14,-0.08); tri(0.14,-0.08, 0.35,-0.42, 0.55,-0.08); }
  else if (face === 1) { tri(-0.56,-0.38, -0.12,-0.2, -0.42,-0.04); tri(0.56,-0.38, 0.12,-0.2, 0.42,-0.04); }
  else { for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s*0.34*r, y - r*0.2, r*0.17, 0, TAU); c.fill(); } }
  tri(-0.1,0.12, 0,-0.06, 0.1,0.12);
  c.beginPath(); c.moveTo(x - r*0.62, y + r*0.2);
  for (const [mx, my] of [[-0.4,0.36],[-0.27,0.25],[-0.12,0.44],[0.02,0.33],[0.16,0.46],[0.3,0.28],[0.42,0.38],[0.62,0.18],[0.4,0.56],[0.14,0.66],[-0.16,0.66],[-0.44,0.52]]) c.lineTo(x + mx*r, y + my*r);
  c.closePath(); c.fill();
}
function nightBat(c, x, y, s, flap) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#3a2457';
  c.shadowColor = 'rgba(185,150,255,0.95)'; c.shadowBlur = 5;
  for (const d of [-1, 1]) {
    c.save(); c.scale(d, 1); c.rotate(-flap*0.55);
    c.beginPath(); c.moveTo(1, -1); c.quadraticCurveTo(7, -7, 14, -3); c.quadraticCurveTo(11.5, -1.5, 11, 2); c.quadraticCurveTo(8.5, -0.5, 6.5, 2.5); c.quadraticCurveTo(4.5, 0.5, 1, 2.5); c.fill(); c.restore();
  }
  c.beginPath(); c.ellipse(0, 0.5, 2.4, 3.6, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-2.2, -2); c.lineTo(-1.6, -5.6); c.lineTo(0, -3); c.lineTo(1.6, -5.6); c.lineTo(2.2, -2); c.fill();
  c.fillStyle = '#ffd23a'; for (const d of [-0.9, 0.9]) { c.beginPath(); c.arc(d, -1.4, 0.55, 0, TAU); c.fill(); }
  c.restore();
}
function witch(c, x, y, k, t) {
  c.save(); c.translate(x, y); c.scale(-k, k); c.rotate(Math.sin(t*2.2)*0.05 - 0.05);   // drawn facing right, flies left
  c.shadowColor = 'rgba(185,150,255,0.95)'; c.shadowBlur = 7;
  const ink = '#1d1230'; c.fillStyle = ink; c.strokeStyle = ink; c.lineCap = 'round';
  c.lineWidth = 1.6; c.beginPath(); c.moveTo(-22, 5); c.lineTo(18, 1); c.stroke();               // broom
  c.fillStyle = '#b9832f'; c.beginPath(); c.moveTo(-19, 4.6); c.lineTo(-33, 0 + Math.sin(t*11)); c.lineTo(-31, 6); c.lineTo(-33, 11 - Math.sin(t*11)); c.closePath(); c.fill();
  c.fillStyle = ink;
  c.beginPath(); c.moveTo(-3, -9); c.quadraticCurveTo(-12, -6, -20, -8 + Math.sin(t*9)*2.5); c.quadraticCurveTo(-13, -1, -9, 3); c.lineTo(4, 2); c.lineTo(3, -8); c.fill();   // cape
  c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, 2); c.lineTo(6, 6); c.lineTo(10, 9); c.stroke();    // leg
  c.lineWidth = 1.7; c.beginPath(); c.moveTo(0, -6); c.lineTo(9, 0); c.stroke();                   // arm
  c.fillStyle = '#8fc46a'; c.beginPath(); c.arc(1.5, -12, 3.4, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(4, -13); c.lineTo(7.6, -11.4); c.lineTo(4, -10.6); c.fill();             // nose
  c.fillStyle = ink; c.beginPath(); c.ellipse(1, -14.6, 6.6, 1.5, -0.12, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-3, -15); c.quadraticCurveTo(-2, -22, -9, -23.5); c.quadraticCurveTo(1, -24, 4.6, -15.6); c.fill();
  c.restore();
}
function peekGhost(c, x, y, k, t) {
  c.save(); c.translate(x, y); c.scale(k, k);
  c.fillStyle = 'rgba(255,255,255,0.95)'; c.strokeStyle = 'rgba(110,110,160,0.55)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-9, 20); c.lineTo(-9, 0); c.bezierCurveTo(-9, -13, 9, -13, 9, 0); c.lineTo(9, 20);
  for (let i = 0; i < 4; i++) c.quadraticCurveTo(9 - i*4.5 - 2.25, 14 + Math.sin(t*5 + i)*2, 9 - (i+1)*4.5, 20);
  c.fill(); c.stroke();
  c.fillStyle = '#2b2440'; for (const d of [-3.2, 3.2]) { c.beginPath(); c.ellipse(d, -1.5, 1.5, 2.2, 0, 0, TAU); c.fill(); }
  c.beginPath(); c.ellipse(0, 4.5, 1.8, 2.6, 0, 0, TAU); c.fill();
  c.restore();
}
function spookyScene(w, h) {
  const k = h/48;
  const patch = [], { L, R, W } = stageOf(w);
  // smaller pumpkins carry on behind the buttons
  for (let x = 12*k; x < L - 6*k; x += 19*k) patch.push({ x, r: rand(6.5,8.5)*k, face: Math.floor(rand(0,3)), p: rand(0,TAU) });
  for (let x = w - 12*k; x > R + 6*k; x -= 19*k) patch.push({ x, r: rand(6.5,8.5)*k, face: Math.floor(rand(0,3)), p: rand(0,TAU) });
  for (const [side, list] of [[0, [[16,12,0],[37,8,2],[55,9.5,1]]], [1, [[18,11,1],[40,9,0],[58,7,2]]]])
    for (const [off, r, face] of list) patch.push({ x: side ? R - off*k : L + off*k, r: r*k, face, p: rand(0,TAU) });
  const bats = Array.from({ length: Math.max(4, Math.round(w/190)) }, () => ({ x: rand(0,w), y: h*rand(0.12,0.5), v: rand(16,34)*k*(Math.random() < 0.5 ? -1 : 1), s: rand(0.55,0.95)*k, p: rand(0,TAU) }));
  const fog = Array.from({ length: Math.round(w/55) }, () => ({ x: rand(0,w), y: h - rand(0,4)*k, r: rand(22,40)*k, v: rand(3,8)*k }));
  const spots = [0.27, 0.55, 0.74];
  return (c, dt, t) => {
    // moon
    const mx = L + W*0.82, my = 16*k, mr = 12*k;
    const glow = c.createRadialGradient(mx, my, mr, mx, my, mr*2.4); glow.addColorStop(0, 'rgba(255,205,90,0.45)'); glow.addColorStop(1, 'rgba(255,205,90,0)');
    c.fillStyle = glow; c.beginPath(); c.arc(mx, my, mr*2.4, 0, TAU); c.fill();
    c.fillStyle = '#ffd869'; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
    c.fillStyle = 'rgba(214,160,50,0.45)'; for (const [dx, dy, r] of [[-4,-3,2.8],[4,2,3.4],[-2,6,1.8]]) { c.beginPath(); c.arc(mx + dx*k, my + dy*k, r*k, 0, TAU); c.fill(); }
    // witch flies right to left every 14 seconds, passing in front of the moon
    const wu = (t % 14)/6.5;
    if (wu < 1) witch(c, w + 40*k - wu*(w + 80*k), (26 + Math.sin(wu*TAU*2)*3)*k, k*0.95, t);
    for (const b of bats) {
      b.x += b.v*dt; if (b.x > w + 20*k) b.x = -20*k; if (b.x < -20*k) b.x = w + 20*k;
      nightBat(c, b.x, b.y + Math.sin(t*2.6 + b.p)*5*k, b.s, Math.sin(t*13 + b.p));
    }
    // spider drops on its thread and climbs back
    const sx = L + W*0.14, drop = (10 + 17*(0.5 - 0.5*Math.cos(t*0.8)))*k;
    c.strokeStyle = 'rgba(140,140,160,0.8)'; c.lineWidth = 0.8*k; c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx, drop); c.stroke();
    c.save(); c.shadowColor = 'rgba(185,150,255,0.95)'; c.shadowBlur = 6;
    c.strokeStyle = '#1d1230'; c.lineWidth = 0.9*k;
    for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -0.7 + i*0.45, j = Math.sin(t*7 + i)*0.6*k; c.beginPath(); c.moveTo(sx, drop + 3*k); c.quadraticCurveTo(sx + d*5*k, drop + (a*4 - 1)*k, sx + d*7*k, drop + (3 + a*6)*k + j); c.stroke(); }
    c.fillStyle = '#1d1230'; c.beginPath(); c.arc(sx, drop + 4*k, 3.4*k, 0, TAU); c.arc(sx, drop + 1*k, 2*k, 0, TAU); c.fill(); c.restore();
    // a ghost rises somewhere, looks about, and sinks again
    const cycle = t % 8, up = cycle < 4.5 ? Math.sin(Math.min(1, cycle/4.5)*Math.PI) : 0;
    if (up > 0.02) peekGhost(c, L + W*spots[Math.floor(t/8) % spots.length] + Math.sin(t*2)*4*k, h + 14*k - Math.min(1, up*1.5)*28*k, k, t);
    for (const f of fog) {
      f.x += f.v*dt; if (f.x - f.r > w) f.x = -f.r;
      const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); g.addColorStop(0, 'rgba(150,125,190,0.22)'); g.addColorStop(1, 'rgba(150,125,190,0)');
      c.save(); c.translate(f.x, f.y); c.scale(1, 0.35); c.translate(-f.x, -f.y); c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.fill(); c.restore();
    }
    for (const q of patch) jack(c, q.x, h - 1*k, q.r, q.face, t, q.p);
  };
}

// ─── Christmas ────────────────────────────────────────────────────────────────
//
// Animation runs on real time (seconds), not frames, so it moves at the same
// speed on a 60Hz TV and a 120Hz laptop. Glows come from small pre-rendered
// sprites instead of shadowBlur, which keeps it cheap on TV sticks.

const XMAS_LIGHT_COLS = ['#ff4b4b', '#ffd23f', '#4fc3ff', '#5dff8a', '#ff7ae0', '#ffa94d'];

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function easeOutBack(x) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

// Tree geometry: tiers of drooping, scalloped boughs. Returns the tier
// outlines plus the bough tips, where the lights hang.
function buildTree(cx, baseY, th) {
  const tiers = [];
  const tips = [];
  const n = 4;
  for (let i = 0; i < n; i++) {
    const f0 = i / n, f1 = (i + 1) / n;
    const top = baseY - th + th * f0 * 0.82;
    const bot = baseY - th + th * (0.30 + f1 * 0.62);
    const hw  = th * (0.20 + f1 * 0.36);
    const scallops = 3 + i;
    const pts = [];
    for (let j = 0; j <= scallops; j++) {
      const x = cx - hw + (2 * hw * j) / scallops;
      pts.push([x, bot]);
      if (j > 0 && j < scallops) tips.push({ x, y: bot - th * 0.015, tier: i });
    }
    tips.push({ x: cx - hw * 0.92, y: bot - th * 0.03, tier: i });
    tips.push({ x: cx + hw * 0.92, y: bot - th * 0.03, tier: i });
    tiers.push({ top, bot, hw, pts, scallop: (2 * hw) / scallops });
  }
  return { cx, baseY, th, tiers, tips };
}

function drawXmasTree(ctx, tree, time, sprites, lights) {
  const { cx, baseY, th, tiers } = tree;
  // Trunk
  ctx.fillStyle = '#5a3417';
  ctx.fillRect(cx - th * 0.05, baseY - th * 0.08, th * 0.10, th * 0.12);

  // Boughs, back to front (bottom tier first so upper tiers overlap)
  for (let i = tiers.length - 1; i >= 0; i--) {
    const t = tiers[i];
    const grad = ctx.createLinearGradient(cx - t.hw, 0, cx + t.hw, 0);
    grad.addColorStop(0, '#2f9a4a');
    grad.addColorStop(0.45, '#1d7a36');
    grad.addColorStop(1, '#0f4d22');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, t.top);
    ctx.quadraticCurveTo(cx + t.hw * 0.35, t.top + (t.bot - t.top) * 0.45, t.pts[t.pts.length - 1][0], t.bot);
    for (let j = t.pts.length - 1; j > 0; j--) {
      const [x1, y1] = t.pts[j], [x0] = t.pts[j - 1];
      ctx.quadraticCurveTo((x1 + x0) / 2, y1 - t.scallop * 0.35, x0, y1);
    }
    ctx.quadraticCurveTo(cx - t.hw * 0.35, t.top + (t.bot - t.top) * 0.45, cx, t.top);
    ctx.closePath();
    ctx.fill();
    // Snow dusting along the top edge of each bough
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(1, th * 0.018);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let j = 1; j < t.pts.length; j++) {
      const [x1, y1] = t.pts[j - 1], [x2] = t.pts[j];
      if (j % 2) { ctx.moveTo(x1 + t.scallop * 0.15, y1 - t.scallop * 0.18); ctx.quadraticCurveTo((x1 + x2) / 2, y1 - t.scallop * 0.4, x2 - t.scallop * 0.15, y1 - t.scallop * 0.18); }
    }
    ctx.stroke();
  }

  // Gold garland: a sagging bead chain across the two middle tiers
  ctx.fillStyle = 'rgba(255,214,90,0.9)';
  for (const ti of [1, 2]) {
    const t = tiers[ti];
    const y0 = t.top + (t.bot - t.top) * 0.55;
    const hw = t.hw * 0.62;
    const beads = 10 + ti * 3;
    for (let b = 0; b <= beads; b++) {
      const u = b / beads;
      const x = cx - hw + 2 * hw * u;
      const y = y0 + Math.sin(u * Math.PI) * th * 0.06 - (u - 0.5) * th * 0.05;
      ctx.beginPath(); ctx.arc(x, y, Math.max(0.6, th * 0.009), 0, Math.PI * 2); ctx.fill();
    }
  }

  // Twinkling lights: a soft glow plus a bright bulb
  for (const L of lights) {
    const tw = 0.5 + 0.5 * Math.sin(time * L.speed + L.phase);
    const a = 0.35 + 0.65 * tw;
    const gr = th * 0.09 * (0.8 + 0.4 * tw);
    ctx.globalAlpha = a * 0.85;
    ctx.drawImage(sprites[L.col], L.x - gr, L.y - gr, gr * 2, gr * 2);
    ctx.globalAlpha = 0.6 + 0.4 * tw;
    ctx.fillStyle = XMAS_LIGHT_COLS[L.col];
    ctx.beginPath(); ctx.arc(L.x, L.y, Math.max(0.9, th * 0.016), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Star: pulsing glow, slow rotating sparkle, then the star itself
  const sy = tiers[0].top - th * 0.015;
  const sr = th * 0.085;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
  const gr = sr * (2.6 + pulse * 0.8);
  ctx.globalAlpha = 0.55 + pulse * 0.35;
  ctx.drawImage(sprites.star, cx - gr, sy - gr, gr * 2, gr * 2);
  ctx.globalAlpha = 0.35 + pulse * 0.35;
  ctx.save(); ctx.translate(cx, sy); ctx.rotate(time * 0.4);
  ctx.strokeStyle = 'rgba(255,245,200,0.9)'; ctx.lineWidth = Math.max(0.8, sr * 0.08);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.moveTo(Math.cos(a) * sr * 0.6, Math.sin(a) * sr * 0.6);
    ctx.lineTo(Math.cos(a) * sr * (1.9 + pulse * 0.4), Math.sin(a) * sr * (1.9 + pulse * 0.4));
  }
  ctx.stroke(); ctx.restore();
  ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(cx, sy);
  const sg = ctx.createLinearGradient(0, -sr, 0, sr);
  sg.addColorStop(0, '#fff6b0'); sg.addColorStop(1, '#f0b400');
  ctx.fillStyle = sg;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r2 = i % 2 === 0 ? sr : sr * 0.45;
    i === 0 ? ctx.moveTo(Math.cos(a) * r2, Math.sin(a) * r2) : ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

// A present standing on baseY, drawn with a lit front, a shaded side and
// a lid, so it reads as a box rather than a flat square.
function drawXmasPresent(ctx, cx, baseY, w2, h2, boxCol, ribbonCol, scale) {
  if (scale <= 0) return;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  const side = w2 * 0.28;
  const lidH = h2 * 0.22;
  // Side face
  ctx.fillStyle = shade(boxCol, 0.62);
  ctx.beginPath();
  ctx.moveTo(w2, 0); ctx.lineTo(w2 + side, -side * 0.6);
  ctx.lineTo(w2 + side, -h2 * 2 - side * 0.6); ctx.lineTo(w2, -h2 * 2); ctx.closePath(); ctx.fill();
  // Front face with a soft vertical light
  const fg = ctx.createLinearGradient(-w2, 0, w2, 0);
  fg.addColorStop(0, shade(boxCol, 1.18)); fg.addColorStop(1, shade(boxCol, 0.9));
  ctx.fillStyle = fg;
  ctx.fillRect(-w2, -h2 * 2, w2 * 2, h2 * 2);
  // Lid (slightly wider, with its own top face)
  ctx.fillStyle = shade(boxCol, 1.3);
  ctx.beginPath();
  ctx.moveTo(-w2 * 1.06, -h2 * 2 - lidH * 0.1); ctx.lineTo(-w2 * 1.06 + side, -h2 * 2 - lidH * 0.1 - side * 0.6);
  ctx.lineTo(w2 * 1.06 + side, -h2 * 2 - lidH * 0.1 - side * 0.6); ctx.lineTo(w2 * 1.06, -h2 * 2 - lidH * 0.1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(boxCol, 1.05);
  ctx.fillRect(-w2 * 1.06, -h2 * 2 - lidH * 0.1, w2 * 2.12, lidH);
  // Ribbons
  ctx.fillStyle = ribbonCol;
  ctx.fillRect(-w2 * 0.13, -h2 * 2 - lidH * 0.1, w2 * 0.26, h2 * 2 + lidH * 0.1);
  ctx.fillStyle = shade(ribbonCol, 0.75);
  ctx.beginPath();
  ctx.moveTo(w2, -h2 * 1.1); ctx.lineTo(w2 + side, -h2 * 1.1 - side * 0.6);
  ctx.lineTo(w2 + side, -h2 * 0.86 - side * 0.6); ctx.lineTo(w2, -h2 * 0.86); ctx.closePath(); ctx.fill();
  ctx.fillStyle = ribbonCol;
  ctx.fillRect(-w2, -h2 * 1.1, w2 * 2, h2 * 0.24);
  // Bow: two loops with a highlight, a knot, two tails
  const by = -h2 * 2 - lidH * 0.1 - side * 0.3;
  for (const d of [-1, 1]) {
    ctx.fillStyle = ribbonCol;
    ctx.beginPath(); ctx.ellipse(d * w2 * 0.34, by - h2 * 0.26, w2 * 0.34, h2 * 0.24, d * -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(d * w2 * 0.38, by - h2 * 0.34, w2 * 0.14, h2 * 0.08, d * -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shade(ribbonCol, 0.8);
    ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(d * w2 * 0.38, by + h2 * 0.42); ctx.lineTo(d * w2 * 0.22, by + h2 * 0.46); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = shade(ribbonCol, 0.9);
  ctx.beginPath(); ctx.arc(0, by - h2 * 0.04, h2 * 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Santa's sleigh and two reindeer in silhouette, flying right-to-left.
// `ink` is the silhouette colour; `glow` false skips the nose, for the
// pale outline passes.
function drawSleigh(ctx, x, y, s, time, sprites, ink = 'rgba(28,24,48,0.88)', glow = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  const stride = Math.sin(time * 9);
  // Reindeer (front one leads at the far left)
  for (let r = 0; r < 2; r++) {
    const rx = -s * (2.3 + r * 1.25), ry = Math.sin(time * 4 + r) * s * 0.06;
    ctx.beginPath(); ctx.ellipse(rx, ry, s * 0.42, s * 0.17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = s * 0.1;
    ctx.beginPath(); ctx.moveTo(rx - s * 0.32, ry - s * 0.05); ctx.lineTo(rx - s * 0.52, ry - s * 0.32); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(rx - s * 0.62, ry - s * 0.36, s * 0.14, s * 0.08, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(rx - s * 0.5, ry - s * 0.42); ctx.lineTo(rx - s * 0.42, ry - s * 0.66); ctx.lineTo(rx - s * 0.32, ry - s * 0.72);
    ctx.moveTo(rx - s * 0.44, ry - s * 0.6); ctx.lineTo(rx - s * 0.56, ry - s * 0.7);
    ctx.stroke();
    ctx.lineWidth = s * 0.07;
    const sw = (r % 2 ? -stride : stride) * s * 0.16;
    ctx.beginPath();
    ctx.moveTo(rx - s * 0.25, ry + s * 0.1); ctx.lineTo(rx - s * 0.32 - sw, ry + s * 0.42);
    ctx.moveTo(rx + s * 0.28, ry + s * 0.1); ctx.lineTo(rx + s * 0.34 + sw, ry + s * 0.42);
    ctx.stroke();
    if (r === 0 && glow) {
      // Rudolph's nose
      const nx = rx - s * 0.75, ny = ry - s * 0.36, g = s * 0.35;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 5);
      ctx.drawImage(sprites.nose, nx - g, ny - g, g * 2, g * 2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ff3b3b';
      ctx.beginPath(); ctx.arc(nx, ny, s * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ink;
    }
  }
  // Reins
  ctx.lineWidth = s * 0.03;
  ctx.beginPath(); ctx.moveTo(-s * 3.4, -s * 0.05); ctx.quadraticCurveTo(-s * 1.4, s * 0.15, -s * 0.2, -s * 0.15); ctx.stroke();
  // Sleigh body and curled runner
  ctx.beginPath();
  ctx.moveTo(-s * 0.35, -s * 0.2);
  ctx.quadraticCurveTo(-s * 0.3, s * 0.3, s * 0.3, s * 0.3);
  ctx.lineTo(s * 0.95, s * 0.3);
  ctx.quadraticCurveTo(s * 1.1, -s * 0.1, s * 1.05, -s * 0.45);
  ctx.lineTo(s * 0.7, -s * 0.2);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = s * 0.06;
  ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.36); ctx.quadraticCurveTo(-s * 0.6, s * 0.2, -s * 0.45, s * 0.14);
  ctx.moveTo(-s * 0.5, s * 0.36); ctx.lineTo(s * 1.0, s * 0.42); ctx.stroke();
  // Santa + sack
  ctx.beginPath(); ctx.arc(s * 0.35, -s * 0.38, s * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.38, -s * 0.66, s * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(s * 0.82, -s * 0.42, s * 0.24, s * 0.3, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function initChristmas(w, h) {
  const sprites = { star: glowSprite([255, 225, 120]), nose: glowSprite([255, 60, 60]), flake: glowSprite([255, 255, 255], 32) };
  XMAS_LIGHT_COLS.forEach((c, i) => { sprites[i] = glowSprite(hexRgb(c)); });

  const groundY = h * 0.94;
  const th = h * 0.80;
  const { L, W } = stageOf(w);
  const trees = [L + W * 0.07, L + W * 0.93].map((x) => {
    const tree = buildTree(x, groundY, th);
    const lights = tree.tips.map((tip, i) => ({
      x: tip.x, y: tip.y, col: (i * 7 + Math.round(x)) % XMAS_LIGHT_COLS.length,
      speed: rand(1.4, 3.2), phase: rand(0, Math.PI * 2),
    }));
    return { tree, lights };
  });

  // Three snow layers: far (tiny, faint, slow) → near (big, soft, quick).
  const area = (w * h) / 15000;
  const layer = (n, r0, r1, v0, v1, a0, a1, z) => Array.from({ length: Math.max(6, Math.round(n * area)) }, () => ({
    x: rand(0, w), y: rand(-h, h), r: rand(r0, r1), v: rand(v0, v1), a: rand(a0, a1),
    sway: rand(4, 12) * z, freq: rand(0.4, 1.1), phase: rand(0, Math.PI * 2), z,
  }));
  const snow = [
    ...layer(14, 0.5, 0.9, 6, 11, 0.30, 0.50, 0.5),
    ...layer(10, 1.0, 1.7, 11, 18, 0.55, 0.80, 0.8),
    ...layer(5,  2.0, 3.2, 18, 28, 0.75, 0.95, 1.2),
  ];

  // Snow bank along the bottom: gentle random humps
  const bumps = Array.from({ length: Math.ceil(w / 60) + 2 }, () => rand(0.6, 1.4));

  const P = (dx, w2, h2, boxCol, ribbonCol) => ({ dx, w2: h * w2, h2: h * h2, boxCol, ribbonCol });
  const left  = [P(-0.62, 0.13, 0.11, '#d42a2a', '#ffd43a'), P(0.03, 0.10, 0.09, '#2a62c9', '#e8e8f0'), P(0.60, 0.12, 0.13, '#22a352', '#ff4a6a')];
  const right = [P(-0.62, 0.12, 0.13, '#9b2fc0', '#ffffff'), P(0.03, 0.10, 0.09, '#e08a1e', '#2a4ad0'), P(0.60, 0.13, 0.11, '#c42a78', '#36d27a')];
  const presents = [
    ...left.map((p) => ({ ...p, x: L + W * 0.07 + p.dx * h })),
    ...right.map((p) => ({ ...p, x: L + W * 0.93 + p.dx * h })),
  ];
  // Unwrap order alternates sides so both trees fill up together
  const order = [0, 3, 1, 4, 2, 5];

  return {
    sprites, trees, snow, bumps, presents, order, groundY,
    start: null, last: null, appear: {},
    sleigh: { x: null, next: rand(4, 10) },
  };
}

function getChristmasProgress(isTest, time) {
  if (isTest) return (time % 16) / 12; // full cycle every 16s, holds full for 4s
  const now = new Date();
  const m = now.getMonth() + 1, d = now.getDate();
  if (m !== 12 || d < 18) return 0;
  if (d >= 25) return 1;
  return (d - 18) / 7;
}

function isEvening() {
  const hr = new Date().getHours();
  return hr >= 16 || hr < 7;
}

function drawChristmas(ctx, w, h, t, s, isTest) {
  const ms = performance.now();
  if (s.start === null) s.start = ms;
  const time = (ms - s.start) / 1000;
  const dt = s.last === null ? 0 : Math.min(0.1, (ms - s.last) / 1000);
  s.last = ms;

  const { sprites } = s;

  // Far snow behind everything
  const drawFlakes = (minZ, maxZ) => {
    for (const f of s.snow) {
      if (f.z < minZ || f.z > maxZ) continue;
      const x = f.x + Math.sin(time * f.freq + f.phase) * f.sway;
      if (f.r < 1.2) {
        ctx.globalAlpha = f.a;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      } else {
        const g = f.r * 2.2;
        ctx.globalAlpha = f.a;
        ctx.drawImage(sprites.flake, x - g, f.y - g, g * 2, g * 2);
      }
    }
    ctx.globalAlpha = 1;
  };
  for (const f of s.snow) {
    f.y += f.v * dt;
    if (f.y > h + f.r * 3) { f.y = -f.r * 3 - rand(0, h * 0.5); f.x = rand(0, w); }
  }
  drawFlakes(0, 0.6);

  // Sleigh: a pass across the sky every so often in the evening
  const sl = s.sleigh;
  if (sl.x === null) {
    sl.next -= dt;
    if (sl.next <= 0 && (isTest || isEvening())) { sl.x = w + h * 1.2; sl.y = h * rand(0.22, 0.34); }
    else if (sl.next <= 0) sl.next = 30;
  } else {
    sl.x -= (w / 9) * dt;
    const size = h * 0.24;
    const y = sl.y + Math.sin(time * 1.5) * h * 0.04;
    // Sparkle trail
    for (let i = 0; i < 9; i++) {
      const tx = sl.x + size * (1.2 + i * 0.55), ty = y + size * 0.35 + Math.sin(time * 6 + i) * size * 0.12;
      ctx.globalAlpha = (1 - i / 9) * (0.5 + 0.5 * Math.sin(time * 10 + i * 1.7));
      const g = size * 0.35 * (1 - i / 12);
      ctx.drawImage(sprites.star, tx - g, ty - g, g * 2, g * 2);
    }
    ctx.globalAlpha = 1;
    // A faint moonlit rim first, so the silhouette also shows on dark bars
    const o = Math.max(0.8, h * 0.018);
    for (const [ox, oy] of [[-o, 0], [o, 0], [0, -o], [0, o]]) {
      drawSleigh(ctx, sl.x + ox, y + oy, size, time, sprites, 'rgba(225,232,255,0.30)', false);
    }
    drawSleigh(ctx, sl.x, y, size, time, sprites);
    if (sl.x < -size * 5) { sl.x = null; sl.next = isTest ? 4 : rand(40, 90); }
  }

  for (const { tree, lights } of s.trees) drawXmasTree(ctx, tree, time, sprites, lights);

  // Snow bank
  const gy = s.groundY;
  const bank = ctx.createLinearGradient(0, gy - h * 0.06, 0, h);
  bank.addColorStop(0, 'rgba(255,255,255,0.95)');
  bank.addColorStop(1, 'rgba(215,228,245,0.95)');
  ctx.fillStyle = bank;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, gy);
  const step = 60;
  for (let i = 0; i < s.bumps.length; i++) {
    const x0 = i * step, x1 = x0 + step;
    ctx.quadraticCurveTo(x0 + step / 2, gy - h * 0.05 * s.bumps[i], x1, gy);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  // Cool shadow along the crest so the bank still reads on light bars
  ctx.strokeStyle = 'rgba(140,165,200,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, gy);
  for (let i = 0; i < s.bumps.length; i++) {
    const x0 = i * step;
    ctx.quadraticCurveTo(x0 + step / 2, gy - h * 0.05 * s.bumps[i], x0 + step, gy);
  }
  ctx.stroke();

  // Presents pop in (with a little bounce) as Christmas gets closer
  const progress = getChristmasProgress(isTest, time);
  const n = s.presents.length;
  s.order.forEach((pi, k) => {
    const threshold = k / n;
    const p = s.presents[pi];
    if (progress <= threshold) { delete s.appear[pi]; return; }
    if (s.appear[pi] === undefined) s.appear[pi] = time + k * 0.15;
    const age = (time - s.appear[pi]) / 0.6;
    if (age <= 0) return;
    const scale = easeOutBack(Math.min(1, age));
    drawXmasPresent(ctx, p.x, gy + h * 0.02, p.w2, p.h2, p.boxCol, p.ribbonCol, scale);
  });

  // Near snow in front of everything
  drawFlakes(0.7, 2);
}

// ─── New Year's ───────────────────────────────────────────────────────────────

function getBallProgress() {
  const now = new Date();
  const y = now.getFullYear(), mo = now.getMonth(), d = now.getDate();
  if (mo === 0 && d === 1) return 1.0;
  // Ball sits at left Dec 26-30, starts moving Dec 31 morning, reaches right at midnight
  const dec31 = new Date(y, 11, 31).getTime();
  const jan1  = new Date(y + 1, 0, 1).getTime();
  return Math.min(1, Math.max(0, (Date.now() - dec31) / (jan1 - dec31)));
}

// Fireworks: a rocket climbs, flashes, and throws sparks that slow, fall and fade. Timed in seconds.
const NY_HUES = [45, 210, 330, 140, 275, 15];
const NY_COLORS = NY_HUES.map((hue) => [hue, 95, 56]);
function makeShow(colors = NY_COLORS) { return { colors, rockets: [], sparks: [], flashes: [], next: 0 }; }
// `launch` false lets what's in the air finish without sending up more.
function stepShow(ctx, s, w, h, dt, time, launch) {
  const k = h / 48;
  if (launch && time > s.next) {
    s.next = time + rand(0.45, 1.1);
    s.rockets.push({ x: rand(w*0.08, w*0.92), y: h, ty: rand(h*0.22, h*0.55), v: rand(70, 100)*k, col: s.colors[Math.floor(rand(0, s.colors.length))] });
  }
  ctx.lineCap = 'round';
  for (const r of s.rockets) {
    r.y -= r.v * dt;
    ctx.strokeStyle = `hsla(${r.col[0]},${r.col[1]}%,${r.col[2]}%,0.8)`; ctx.lineWidth = 1.2*Math.sqrt(k);
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x, r.y + 7*k); ctx.stroke();
    if (r.y <= r.ty) {
      r.done = true;
      s.flashes.push({ x: r.x, y: r.y, age: 0, col: r.col });
      const n = 54, col2 = s.colors[Math.floor(rand(0, s.colors.length))];
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI*2), inner = i % 3 === 0;
        const sp = (inner ? rand(14, 32) : rand(50, 66)) * k;
        s.sparks.push({ x: r.x, y: r.y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, col: inner ? col2 : r.col, age: 0,
          life: rand(0.9, 1.4), trail: [] });
      }
    }
  }
  s.rockets = s.rockets.filter(r => !r.done);
  for (const f of s.flashes) {
    f.age += dt; const a = Math.max(0, 1 - f.age / 0.35), R = 22*k;
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
    g.addColorStop(0, `hsla(${f.col[0]},${f.col[1]}%,75%,${a*0.7})`); g.addColorStop(1, `hsla(${f.col[0]},${f.col[1]}%,60%,0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, Math.PI*2); ctx.fill();
  }
  s.flashes = s.flashes.filter(f => f.age < 0.35);
  const drag = Math.pow(0.12, dt), grav = 13 * k;
  for (const p of s.sparks) {
    p.age += dt; p.vx *= drag; p.vy = p.vy*drag + grav*dt;
    p.x += p.vx*dt; p.y += p.vy*dt;
    p.trail.push([p.x, p.y, p.age]);
    while (p.trail.length && p.age - p.trail[0][2] > 0.18) p.trail.shift();
    const left = 1 - p.age / p.life;
    if (left <= 0) continue;
    const twinkle = left < 0.35 ? (Math.random() < 0.5 ? 0.3 : 1) : 1;
    const a = Math.min(1, left*1.8) * twinkle;
    ctx.strokeStyle = `hsla(${p.col[0]},${p.col[1]}%,${p.col[2]}%,${a*0.55})`; ctx.lineWidth = 1.1*Math.sqrt(k);
    ctx.beginPath(); p.trail.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    ctx.fillStyle = `hsla(${p.col[0]},${p.col[1]}%,${p.col[2]}%,${a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 1.1*Math.sqrt(k), 0, Math.PI*2); ctx.fill();
  }
  s.sparks = s.sparks.filter(p => p.age < p.life);
}
// Confetti: paper that flutters and flips, showing a paler back side.
const NY_PAPER = [[45,95,55],[210,90,58],[335,85,60],[145,70,45],[270,75,62],[0,0,82]];
function makePaper(w, h) {
  const k = h / 48;
  return Array.from({ length: Math.round(w / 11) }, () => ({
    x: rand(0, w), y: rand(-h, 0), v: rand(9, 20)*k, c: NY_PAPER[Math.floor(rand(0, NY_PAPER.length))],
    size: rand(3.2, 5.2)*Math.sqrt(k), rot: rand(0, 6.3), spin: rand(-2.5, 2.5), flip: rand(0, 6.3), rate: rand(3, 8), sway: rand(3, 10)*k,
  }));
}
function stepPaper(ctx, bits, w, h, dt, time) {
  for (const p of bits) {
    p.y += p.v*dt; p.rot += p.spin*dt; p.flip += p.rate*dt;
    if (p.y > h + 14) { p.y = -14; p.x = rand(0, w); }
    const x = p.x + Math.sin(time*1.3 + p.rot) * p.sway, face = Math.cos(p.flip);
    const [H, S, L] = p.c, col = `hsl(${H},${S}%,${face > 0 ? L : Math.min(90, L + 18)}%)`;
    ctx.save(); ctx.translate(x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.max(0.12, Math.abs(face)));
    ctx.fillStyle = col; ctx.fillRect(-p.size/2, -p.size*0.7, p.size, p.size*1.4); ctx.restore();
  }
}

function initNewYears(w) {
  return { show: makeShow(), paper: null, last: null, time: 0, stage: stageOf(w) };
}

// The ball is a geodesic sphere of triangular crystals that turns slowly,
// with waves of colour washing over it and the odd twinkle.
const BALL_FACES = (() => {
  const p = (1 + Math.sqrt(5)) / 2;
  const norm = v => { const l = Math.hypot(...v); return v.map(c => c / l); };
  const V = [[-1,p,0],[1,p,0],[-1,-p,0],[1,-p,0],[0,-1,p],[0,1,p],[0,-1,-p],[0,1,-p],[p,0,-1],[p,0,1],[-p,0,-1],[-p,0,1]].map(norm);
  let F = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]].map(f => f.map(i => V[i]));
  const mid = (a, b) => norm([a[0]+b[0], a[1]+b[1], a[2]+b[2]]);
  for (let n = 0; n < 2; n++) F = F.flatMap(([a,b,c]) => { const ab = mid(a,b), bc = mid(b,c), ca = mid(c,a); return [[a,ab,ca],[b,bc,ab],[c,ca,bc],[ab,bc,ca]]; });
  return F.map((v, i) => ({ v, c: norm([v[0][0]+v[1][0]+v[2][0], v[0][1]+v[1][1]+v[2][1], v[0][2]+v[1][2]+v[2][2]]), seed: (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1 }));
})();
const mix = (a, b, f) => a.map((x, i) => x + (b[i] - x) * f);
const BALL_LIGHT = [-0.45, -0.55, 0.70];
const BALL_SHOWS = [ // pairs of colours the ball washes between
  [[30,90,255],[190,225,255]], [[190,40,220],[255,120,190]], [[255,160,20],[255,235,160]], [[0,170,170],[120,255,190]], [[220,30,50],[255,190,190]],
];
function ballPalette(time) {
  const i = Math.floor(time / 6), f = Math.min(1, Math.max(0, (time / 6 - i) * 3 - 2)), s = f * f * (3 - 2 * f);
  const a = BALL_SHOWS[i % BALL_SHOWS.length], b = BALL_SHOWS[(i + 1) % BALL_SHOWS.length];
  return [mix(a[0], b[0], s), mix(a[1], b[1], s)];
}
function drawTimesSquareBall(ctx, cx, cy, r, time) {
  const [a, b] = ballPalette(time);
  const tint = mix(a, b, 0.4);
  const g = ctx.createRadialGradient(cx, cy, r*0.8, cx, cy, r*2.4);
  g.addColorStop(0, `rgba(${tint.map(Math.round)},0.45)`); g.addColorStop(1, `rgba(${tint.map(Math.round)},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r*2.4, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#39405e'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.fill();

  const spin = time * 0.35, cs = Math.cos(spin), sn = Math.sin(spin);
  const rot = v => [v[0]*cs + v[2]*sn, v[1], v[2]*cs - v[0]*sn];
  const glints = [];
  ctx.lineJoin = 'round';
  for (const f of BALL_FACES) {
    const n = rot(f.c);
    if (n[2] < -0.05) continue;
    // the wash: a wave of light travelling over the sphere between the two colours
    const wave = 0.5 + 0.5 * Math.sin(n[0]*2.2 + n[1]*1.6 - time*1.4 + Math.sin(n[2]*2 + time*0.7));
    const base = mix(a, b, wave);
    const lit = Math.max(0, n[0]*BALL_LIGHT[0] + n[1]*BALL_LIGHT[1] + n[2]*BALL_LIGHT[2]);
    const facet = 0.82 + 0.3 * f.seed;                       // each crystal catches light differently
    const shade = (0.55 + 0.55 * lit) * facet;
    const col = base.map(c => Math.min(255, Math.round(c * shade + 200 * Math.pow(lit, 8))));
    ctx.fillStyle = ctx.strokeStyle = `rgb(${col})`;
    ctx.beginPath();
    f.v.forEach((v, i) => { const q = rot(v); i ? ctx.lineTo(cx + q[0]*r, cy + q[1]*r) : ctx.moveTo(cx + q[0]*r, cy + q[1]*r); });
    ctx.closePath(); ctx.lineWidth = 0.35; ctx.fill(); ctx.stroke();
    // a brief twinkle now and then, at its own pace
    const tw = Math.sin(time * (1.1 + f.seed * 1.7) + f.seed * 97);
    const cut = 0.998;
    if (tw > cut && n[2] > 0.35) glints.push([cx + n[0]*r, cy + n[1]*r, (tw - cut) / (1 - cut)]);
  }
  const rim = ctx.createRadialGradient(cx, cy, r*0.6, cx, cy, r);
  rim.addColorStop(0, 'rgba(10,10,35,0)'); rim.addColorStop(1, 'rgba(10,10,35,0.38)');
  ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.fill();
  for (const [x, y, k] of glints) {
    const len = r * 0.24 * k;
    ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = Math.max(0.5, r*0.022); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x-len, y); ctx.lineTo(x+len, y); ctx.moveTo(x, y-len); ctx.lineTo(x, y+len); ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${k})`; ctx.beginPath(); ctx.arc(x, y, r*0.045*k, 0, Math.PI*2); ctx.fill();
  }
}

function drawNewYears(ctx, w, h, t, s, isTest) {
  const prog = isTest ? (t % 1200) / 1200 : getBallProgress();
  const { L, W } = s.stage;
  const bx = L + W*(0.05 + prog*0.90), by = h*0.5;
  const now = new Date();
  const isMidnight = !isTest && now.getMonth()===0 && now.getDate()===1 && now.getHours()===0 && now.getMinutes()<10;

  // Cable from start to ball
  ctx.strokeStyle='rgba(140,130,110,0.50)'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(L + W*0.05,h*0.5); ctx.lineTo(bx,by); ctx.stroke();

  // Starting pole
  ctx.strokeStyle='rgba(130,120,100,0.65)'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(L + W*0.05,h*0.15); ctx.lineTo(L + W*0.05,h*0.85); ctx.stroke();

  const r = Math.min(h*0.32, 20);
  drawTimesSquareBall(ctx, bx, by, r, performance.now() / 1000);

  const ms = performance.now();
  const dt = s.last === null ? 0 : Math.min(0.05, (ms - s.last) / 1000);
  s.last = ms;
  s.time += dt;

  const celebrating = isMidnight || (isTest && prog > 0.92);
  if (celebrating && !s.paper) s.paper = makePaper(w, h);
  stepShow(ctx, s.show, w, h, dt, s.time, celebrating);
  if (s.paper) stepPaper(ctx, s.paper, w, h, dt, s.time);
}

// ─── Valentine's Day ──────────────────────────────────────────────────────────
// Scenes built as `make(w, h) → draw(ctx, dt, time)` run on real time, so
// they move at the same speed on any screen (see timedScene).

const TAU = Math.PI * 2;
function heartPath(c, x, y, s) { // centred, about 2s wide
  c.beginPath(); c.moveTo(x, y + s*0.85);
  c.bezierCurveTo(x - s*1.35, y - s*0.05, x - s*0.8, y - s*1.15, x, y - s*0.4);
  c.bezierCurveTo(x + s*0.8, y - s*1.15, x + s*1.35, y - s*0.05, x, y + s*0.85); c.closePath();
}
function glossHeart(c, x, y, s, hue, a = 1) {
  c.save(); c.globalAlpha = a;
  const g = c.createRadialGradient(x - s*0.4, y - s*0.45, s*0.05, x, y, s*1.3);
  g.addColorStop(0, `hsl(${hue},100%,82%)`); g.addColorStop(0.45, `hsl(${hue},85%,56%)`); g.addColorStop(1, `hsl(${hue},80%,36%)`);
  c.fillStyle = g; heartPath(c, x, y, s); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.65)'; c.beginPath(); c.ellipse(x - s*0.45, y - s*0.35, s*0.22, s*0.13, -0.7, 0, TAU); c.fill();
  c.restore();
}
function twinkle(c, x, y, r, a) {
  c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = Math.max(0.7, r*0.22); c.lineCap = 'round';
  c.beginPath(); c.moveTo(x-r, y); c.lineTo(x+r, y); c.moveTo(x, y-r); c.lineTo(x, y+r); c.stroke();
}

// Cupid's arrow, linked hearts that beat, and falling rose petals.
function valArrow(w, h) {
  const { L, W } = stageOf(w);
  const k = h/48;
  const petals = Array.from({ length: Math.round(w/26) }, () => ({ x: rand(0,w), y: rand(-h,h), v: rand(5,12)*k, s: rand(2.5,4.8)*k, rot: rand(0,TAU), spin: rand(-1.5,1.5), flip: rand(0,TAU), hue: rand(342,358) }));
  let arrow = null, next = 1.5; const trail = [];
  return (c, dt, t) => {
    for (const p of petals) {
      p.y += p.v*dt; p.rot += p.spin*dt; p.flip += dt*2.5; if (p.y > h+8) { p.y = -8; p.x = rand(0,w); }
      c.save(); c.translate(p.x + Math.sin(t + p.rot)*6*k, p.y); c.rotate(p.rot); c.scale(1, 0.25 + 0.75*Math.abs(Math.cos(p.flip)));
      c.fillStyle = `hsla(${p.hue},78%,${Math.cos(p.flip) > 0 ? 45 : 62}%,0.85)`;
      c.beginPath(); c.moveTo(0,-p.s); c.bezierCurveTo(p.s*1.2,-p.s, p.s*0.9,p.s*0.8, 0,p.s); c.bezierCurveTo(-p.s*0.9,p.s*0.8, -p.s*1.2,-p.s, 0,-p.s); c.fill(); c.restore();
    }
    const beat = 1 + 0.07*Math.pow(Math.max(0, Math.sin(t*4.2)), 6) + 0.05*Math.pow(Math.max(0, Math.sin(t*4.2 - 0.9)), 6);
    for (const x of [L + W*0.08, L + W*0.92]) { glossHeart(c, x - 8*k, h*0.48, 13*k*beat, 350); glossHeart(c, x + 9*k, h*0.56, 11*k*beat, 335); }
    if (!arrow && t > next) arrow = { x: -40*k, y: h*rand(0.3,0.7) };
    if (arrow) {
      arrow.x += w/4.5*dt;
      const { x, y } = arrow;
      if (Math.random() < 0.35) trail.push({ x: x - 30*k, y: y + rand(-5,5)*k, age: 0, s: rand(1.5,3)*k });
      c.strokeStyle = '#a8742c'; c.lineWidth = 1.8*k; c.beginPath(); c.moveTo(x - 30*k, y); c.lineTo(x, y); c.stroke();
      c.fillStyle = '#e8b33c'; c.save(); c.translate(x + 3*k, y); c.rotate(-Math.PI/2); heartPath(c, 0, 0, 5*k); c.fill(); c.restore();
      c.strokeStyle = '#e8577a'; c.lineWidth = 1.4*k;
      for (const o of [0,4,8]) { c.beginPath(); c.moveTo(x - (34 - o)*k, y - 5*k); c.lineTo(x - (29 - o)*k, y); c.lineTo(x - (34 - o)*k, y + 5*k); c.stroke(); }
      if (x > w + 60*k) { arrow = null; next = t + rand(5,9); }
    }
    for (let i = trail.length-1; i >= 0; i--) { const s = trail[i]; s.age += dt; if (s.age > 1.2) { trail.splice(i,1); continue; } glossHeart(c, s.x, s.y - s.age*8*k, s.s, 345, 1 - s.age/1.2); }
  };
}


// ─── St. Patrick's Day ────────────────────────────────────────────────────────

function shamrock(c, x, y, r, rot, leaves = 3, hue = 130) {
  c.save(); c.translate(x, y); c.rotate(rot);
  for (let i = 0; i < leaves; i++) {
    c.save(); c.rotate(i/leaves*TAU);
    const g = c.createLinearGradient(0, 0, 0, -r); g.addColorStop(0, `hsl(${hue},70%,22%)`); g.addColorStop(1, `hsl(${hue},62%,44%)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(0,0);
    const s = leaves === 4 ? 0.62 : 0.75;
    c.bezierCurveTo(-r*s, -r*0.3, -r*s*0.9, -r*1.12, 0, -r*0.78); c.bezierCurveTo(r*s*0.9, -r*1.12, r*s, -r*0.3, 0, 0); c.fill();
    c.strokeStyle = 'rgba(210,255,200,0.45)'; c.lineWidth = Math.max(0.5, r*0.07); c.beginPath(); c.moveTo(0,-r*0.1); c.lineTo(0,-r*0.6); c.stroke();
    c.restore();
  }
  c.restore();
}
// A clover meadow, drifting shamrocks and a glowing four-leaf at each end.
function patMeadow(w, h) {
  const k = h/48;
  const meadow = Array.from({ length: Math.round(w/11) }, () => ({ x: rand(0,w), r: rand(4,7.5)*k, lift: rand(0,7)*k, p: rand(0,TAU), hue: rand(112,142) })).sort((a,b) => b.lift - a.lift);
  const drift = Array.from({ length: Math.round(w/75) }, () => ({ x: rand(0,w), y: rand(-h,h), v: rand(5,11)*k, r: rand(3.5,6.5)*k, rot: rand(0,TAU), spin: rand(-0.8,0.8) }));
  const { L, W } = stageOf(w);
  const lucky = [L + W*0.07, L + W*0.93];
  return (c, dt, t) => {
    for (const d of drift) { d.y += d.v*dt; d.rot += d.spin*dt; if (d.y > h+9) { d.y = -9; d.x = rand(0,w); } shamrock(c, d.x + Math.sin(t + d.rot)*7*k, d.y, d.r, d.rot); }
    for (const m of meadow) {
      const sway = Math.sin(t*1.2 + m.p + m.x*0.02)*2*k, y = h - 2*k - m.lift;
      c.strokeStyle = 'hsl(125,55%,28%)'; c.lineWidth = 1.1*k; c.beginPath(); c.moveTo(m.x, h); c.quadraticCurveTo(m.x, y + 4*k, m.x + sway, y); c.stroke();
      shamrock(c, m.x + sway, y, m.r, sway*0.08, 3, m.hue);
    }
    lucky.forEach((x, i) => {
      const y = h*0.42 + Math.sin(t*1.5 + i*3)*2*k, pulse = 0.5 + 0.5*Math.sin(t*2 + i*2);
      const g = c.createRadialGradient(x, y, 0, x, y, 24*k); g.addColorStop(0, `rgba(255,214,60,${0.45 + 0.3*pulse})`); g.addColorStop(1, 'rgba(255,214,60,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, 24*k, 0, TAU); c.fill();
      c.strokeStyle = 'hsl(125,55%,26%)'; c.lineWidth = 2*k; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x+5*k, y+12*k, x, h); c.stroke();
      shamrock(c, x, y, 14*k, 0.78 + Math.sin(t*0.8 + i)*0.15, 4);
      twinkle(c, x + 11*k, y - 10*k, 4.5*k*pulse, pulse);
    });
  };
}

// Adapts a time-based scene to the { init, draw } pair the component expects.
function timedScene(make) {
  return {
    init: (w, h) => ({ frame: make(w, h), last: null, time: 0 }),
    draw: (ctx, w, h, t, s) => {
      const ms = performance.now();
      const dt = s.last === null ? 0 : Math.min(0.05, (ms - s.last) / 1000);
      s.last = ms;
      s.time += dt;
      s.frame(ctx, dt, s.time);
    },
  };
}

// ─── Easter ───────────────────────────────────────────────────────────────────

const EGG_COLS = [['#ff8fb8','#fff'],['#7ec8ff','#ffe066'],['#b79cff','#fff'],['#ffd34d','#ff7a7a'],['#8be08b','#fff'],['#ffab6b','#7a5cff']];
function eggPath(c, rx, ry) { // centred, narrower at the top
  c.beginPath(); c.moveTo(0, -ry);
  c.bezierCurveTo(rx*0.75, -ry, rx*1.08, -ry*0.15, rx, ry*0.25);
  c.bezierCurveTo(rx*0.92, ry*0.78, rx*0.5, ry, 0, ry);
  c.bezierCurveTo(-rx*0.5, ry, -rx*0.92, ry*0.78, -rx, ry*0.25);
  c.bezierCurveTo(-rx*1.08, -ry*0.15, -rx*0.75, -ry, 0, -ry); c.closePath();
}
function paintedEgg(c, x, y, r, i, tilt = 0) {
  const [base, trim] = EGG_COLS[i % EGG_COLS.length], rx = r, ry = r*1.3;
  c.save(); c.translate(x, y); c.rotate(tilt);
  c.fillStyle = base; eggPath(c, rx, ry); c.fill();
  c.save(); eggPath(c, rx, ry); c.clip();
  c.strokeStyle = trim; c.fillStyle = trim; c.lineWidth = r*0.2;
  if (i % 3 === 0) { c.beginPath(); for (let j = 0; j <= 8; j++) { const px = -rx + j*rx/4, py = (j % 2 ? -1 : 1)*r*0.22; j ? c.lineTo(px,py) : c.moveTo(px,py); } c.stroke(); }
  else if (i % 3 === 1) { for (const [dx,dy] of [[-0.5,-0.5],[0.35,-0.65],[0.1,0],[-0.45,0.55],[0.55,0.45]]) { c.beginPath(); c.arc(dx*rx, dy*ry, r*0.17, 0, TAU); c.fill(); } }
  else { for (const dy of [-0.38, 0.32]) c.fillRect(-rx, dy*ry, rx*2, r*0.22); }
  const g = c.createRadialGradient(-rx*0.35, -ry*0.4, r*0.1, 0, 0, ry*1.15);
  g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,20,60,0.35)');
  c.fillStyle = g; c.fillRect(-rx, -ry, rx*2, ry*2); c.restore(); c.restore();
}
function grass(w, h, k, n) {
  const blades = Array.from({ length: n }, () => ({ x: rand(0,w), len: rand(5,12)*k, lean: rand(-3,3)*k, p: rand(0,TAU), col: `hsl(${rand(88,125)},${rand(45,65)}%,${rand(30,48)}%)` }));
  return (c, t, part) => {
    c.lineCap = 'round'; c.lineWidth = 1.3*k;
    blades.forEach((b, i) => {
      if (i % 2 !== part) return;
      const sway = Math.sin(t*1.4 + b.p + b.x*0.015)*1.6*k;
      c.strokeStyle = b.col; c.beginPath(); c.moveTo(b.x, h+1); c.quadraticCurveTo(b.x, h - b.len*0.6, b.x + b.lean + sway, h - b.len); c.stroke();
    });
  };
}
function flower(c, x, y, r, col) {
  c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i/5*TAU; c.beginPath(); c.arc(x + Math.cos(a)*r, y + Math.sin(a)*r, r*0.75, 0, TAU); c.fill(); }
  c.fillStyle = '#ffcf33'; c.beginPath(); c.arc(x, y, r*0.65, 0, TAU); c.fill();
}
// A side-on bunny, feet at (x, y). air: 0 sitting … 1 top of a hop. dir: 1 faces right.
function bunny(c, x, y, k, dir, air, t) {
  c.save(); c.translate(x, y); c.scale(dir*k, k);
  const fur = '#c9a583', dark = '#8a6a4e';
  c.strokeStyle = dark; c.lineWidth = 0.8;
  const oval = (cx,cy,rx,ry,rot,fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(cx,cy,rx,ry,rot,0,TAU); c.fill(); c.stroke(); };
  const tilt = -0.35*air;
  oval(9, -23 - air*1, 2.6, 8, 0.15 - air*0.9, '#b8926f');           // far ear
  oval(8 + air*3, -3 + air*1, 3, 2, 0, fur);                        // front paw
  oval(-1, -9, 11, 8, tilt, fur);                                    // body
  oval(-6 - air*3, -5 + air*2, 6.5, 5, 0.3 + air*0.7, fur);          // haunch
  oval(-5 - air*7, -1 + air*1, 6, 2.2, air*0.5, fur);                // back foot
  oval(-12, -11, 4, 4, 0, '#fff');                                   // tail
  oval(10, -15, 6.5, 6, 0, fur);                                     // head
  oval(12.5, -24, 2.8, 8.5, 0.35 - air*1.0 + Math.sin(t*3)*0.04, fur); // near ear
  c.fillStyle = '#f2a7b5'; c.beginPath(); c.ellipse(12.5, -24, 1.2, 6, 0.35 - air*1.0 + Math.sin(t*3)*0.04, 0, TAU); c.fill();
  c.fillStyle = '#2a1c12'; c.beginPath(); c.arc(12, -16.5, 1.3, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(12.4, -17, 0.45, 0, TAU); c.fill();
  c.fillStyle = '#e8798e'; c.beginPath(); c.arc(16.3, -14, 1.1, 0, TAU); c.fill();
  c.restore();
}
function butterfly(c, x, y, s, t, hue) {
  const flap = 0.25 + 0.75*Math.abs(Math.sin(t*9));
  c.save(); c.translate(x, y);
  for (const d of [-1,1]) { c.save(); c.scale(d*flap, 1); c.fillStyle = `hsl(${hue},85%,62%)`; c.beginPath(); c.ellipse(s*0.75, -s*0.35, s*0.75, s*0.55, -0.4, 0, TAU); c.fill(); c.fillStyle = `hsl(${hue},85%,74%)`; c.beginPath(); c.ellipse(s*0.55, s*0.4, s*0.5, s*0.4, 0.4, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = '#4a3428'; c.beginPath(); c.ellipse(0, 0, s*0.14, s*0.75, 0, 0, TAU); c.fill(); c.restore();
}
function chick(c, x, y, k, t) {
  c.save(); c.translate(x, y); c.scale(k, k);
  c.fillStyle = '#ffd93b'; c.strokeStyle = '#d99a10'; c.lineWidth = 0.8;
  c.beginPath(); c.ellipse(0, -6, 7, 6, 0, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.arc(2, -13, 4.8, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(-2, -6, 3.6, 2.4, -0.4 + Math.sin(t*12)*0.35, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#222'; c.beginPath(); c.arc(3.4, -14, 1, 0, TAU); c.fill();
  c.fillStyle = '#f5871f'; c.beginPath(); c.moveTo(6.2,-13.5); c.lineTo(10,-12); c.lineTo(6.2,-10.8); c.fill();
  c.restore();
}

// A meadow of painted eggs with a bunny hopping across it, butterflies, and
// an egg near the right end that rocks, cracks open and lets a chick peep out.
function easterScene(w, h) {
  const k = h/48, tufts = grass(w, h, k, Math.round(w/3.2));
  const { L, R, W } = stageOf(w);
  const hx = L + W*0.91;
  const eggs = [];
  for (let x = L + 30*k, i = 0; x < R - 20*k; x += rand(42,85)*k, i++) {
    if (Math.abs(x - hx) > 30*k) eggs.push({ x, r: rand(5,7)*k, tilt: rand(-0.35,0.35), i });
  }
  const flowers = Array.from({ length: Math.round(w/70) }, () => ({ x: rand(0,w), y: h - rand(5,11)*k, r: rand(1.6,2.6)*k, col: ['#fff','#ffb3d1','#cdb8ff'][Math.floor(rand(0,3))] }));
  const flies = [320, 205, 30].map((hue, i) => ({ x: rand(0,w), y: h*rand(0.25,0.55), v: rand(14,24)*k*(i % 2 ? -1 : 1), hue, p: rand(0,TAU) }));
  const bun = { x: -30*k };

  return (c, dt, t) => {
    tufts(c, t, 0);
    for (const e of eggs) paintedEgg(c, e.x, h - e.r*1.15 - 3*k, e.r, e.i, e.tilt);
    for (const f of flowers) flower(c, f.x, f.y, f.r, f.col);

    // the hatching egg: rocks, opens, the chick peeps out, then it closes
    const cyc = t % 7, open = cyc < 2 ? 0 : cyc < 2.4 ? (cyc-2)/0.4 : cyc < 5.6 ? 1 : cyc < 6 ? (6-cyc)/0.4 : 0;
    const rock = cyc > 0.8 && cyc < 2 ? Math.sin(t*24)*0.14 : 0;
    const shell = (top) => {
      c.save(); c.translate(hx, h - 14*k - (top ? open*15*k : 0)); c.rotate(top ? open*0.45 : rock);
      c.beginPath(); c.moveTo(-14*k, top ? -20*k : 20*k); c.lineTo(-14*k, 0);
      for (let j = 1; j <= 6; j++) c.lineTo((-14 + j*4.67)*k, (j % 2 ? -3 : 1)*k);
      c.lineTo(14*k, top ? -20*k : 20*k); c.closePath(); c.clip();
      paintedEgg(c, 0, 0, 10*k, 4, 0); c.restore();
    };
    if (open > 0) chick(c, hx, h - 9*k - open*5*k, k*1.05, t);
    shell(false); shell(true);

    tufts(c, t, 1);
    const cycle = (t % 1.25)/1.25, hopping = cycle < 0.55, air = hopping ? Math.sin(cycle/0.55*Math.PI) : 0;
    if (hopping) bun.x += 80*k*dt;
    if (bun.x > w + 40*k) bun.x = -40*k;
    bunny(c, bun.x, h - 2*k - air*13*k, k*0.95, 1, air, t);
    for (const f of flies) {
      f.x += f.v*dt; if (f.x > w+10) f.x = -10; if (f.x < -10) f.x = w+10;
      butterfly(c, f.x, f.y + Math.sin(t*2.3 + f.p)*7*k, 6*k, t + f.p, f.hue);
    }
  };
}

// ─── Mother's Day ─────────────────────────────────────────────────────────────

// A garden that grows: stems rise and flowers open one after another, then sway,
// while hummingbirds visit the blooms and butterflies drift past.
function bloomHead(c, x, y, r, kind, col, open) {
  c.save(); c.translate(x, y);
  if (kind === 'tulip') {
    const sp = 0.25 + open*0.75;
    const petal = (dx, lean, shade) => { c.save(); c.rotate(lean*sp); c.fillStyle = shade; c.beginPath(); c.moveTo(0, r*0.5);
      c.bezierCurveTo(-r*0.7 + dx, r*0.3, -r*0.6 + dx, -r*0.7, dx, -r*1.1); c.bezierCurveTo(r*0.6 + dx, -r*0.7, r*0.7 + dx, r*0.3, 0, r*0.5); c.fill(); c.restore(); };
    petal(-r*0.25, -0.35, col[1]); petal(r*0.25, 0.35, col[1]); petal(0, 0, col[0]);
  } else if (kind === 'rose') {
    const s = r*(0.55 + open*0.45);
    c.fillStyle = col[1]; for (let i = 0; i < 6; i++) { const a = i/6*TAU; c.beginPath(); c.arc(Math.cos(a)*s*0.55, Math.sin(a)*s*0.55, s*0.55, 0, TAU); c.fill(); }
    c.fillStyle = col[0]; c.beginPath(); c.arc(0, 0, s*0.78, 0, TAU); c.fill();
    c.strokeStyle = col[1]; c.lineWidth = s*0.14; for (const [rr, a] of [[0.55, 0.3], [0.36, 2.4], [0.18, 4.4]]) { c.beginPath(); c.arc(0, 0, s*rr, a, a + 4.1); c.stroke(); }
  } else {
    const n = 10, len = r*(0.35 + open*0.85);
    for (let i = 0; i < n; i++) { c.save(); c.rotate(i/n*TAU); c.fillStyle = i % 2 ? col[0] : col[1]; c.beginPath(); c.ellipse(0, -len*0.62, r*0.26, len*0.6, 0, 0, TAU); c.fill(); c.restore(); }
    c.fillStyle = '#f7b500'; c.beginPath(); c.arc(0, 0, r*0.38, 0, TAU); c.fill();
    c.fillStyle = '#c98700'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(Math.cos(i*1.26)*r*0.17, Math.sin(i*1.26)*r*0.17, r*0.07, 0, TAU); c.fill(); }
  }
  c.restore();
}
function hummer(c, x, y, k, dir, t) {
  c.save(); c.translate(x, y); c.scale(dir*k, k);
  const wing = Math.sin(t*55);
  const blur = (a, alpha) => { c.save(); c.rotate(a); c.fillStyle = `rgba(150,205,215,${alpha})`; c.beginPath(); c.ellipse(-1, -8, 3.2, 9, -0.35, 0, TAU); c.fill(); c.restore(); };
  blur(-0.5 + wing*0.7, 0.35); 
  c.fillStyle = '#0f6b4a'; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-15, 4); c.lineTo(-13, -1); c.closePath(); c.fill();   // tail
  const g = c.createLinearGradient(0, -5, 0, 5); g.addColorStop(0, '#1fbf82'); g.addColorStop(0.55, '#12966e'); g.addColorStop(1, '#e9f3ea');
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 8, 4.6, -0.25, 0, TAU); c.fill();
  c.fillStyle = '#149a72'; c.beginPath(); c.arc(7, -3.4, 3.7, 0, TAU); c.fill();
  c.fillStyle = '#d42a55'; c.beginPath(); c.ellipse(7.6, -1, 2.8, 1.9, -0.3, 0, TAU); c.fill();   // ruby throat
  c.strokeStyle = '#333'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(10, -3.6); c.lineTo(19, -2.6); c.stroke();
  c.fillStyle = '#111'; c.beginPath(); c.arc(8.2, -4.2, 0.85, 0, TAU); c.fill();
  blur(0.1 - wing*0.8, 0.6);
  c.restore();
}
function gardenScene(w, h) {
  const { L, R, W } = stageOf(w);
  const k = h/48;
  const tufts = grass(w, h, k, Math.round(w/4.5));
  const COLS = { tulip: [['#ff5c93','#e0316d'], ['#ffb02e','#ef8a00'], ['#c58bff','#9d5be8'], ['#ff6b5e','#e0372b']],
                 rose: [['#e8335d','#b01640'], ['#ff8fb0','#e4577f']],
                 daisy: [['#ffffff','#e4e6f5'], ['#ffc4dc','#ff9cc2'], ['#d6c2ff','#b99bf5']] };
  // beds: dense at the ends, a few low blooms through the middle so text stays clear
  const spots = [];
  for (let x = 8*k; x < w - 6*k; ) {
    const edge = Math.min(x - L, R - x) < W*0.17;
    spots.push({ x: x + rand(-3,3)*k, edge });
    x += (edge ? rand(24,32) : rand(42,75))*k;
  }
  const plants = spots.map((s) => {
    const kind = ['tulip','daisy','rose'][Math.floor(rand(0,3))];
    return { x: s.x, kind, col: COLS[kind][Math.floor(rand(0, COLS[kind].length))], tall: (s.edge ? rand(17,32) : rand(9,15))*k,
      r: (s.edge ? rand(5,7.5) : rand(3.8,5))*k, p: rand(0,TAU), delay: (Math.min(s.x, w - s.x)/w)*5 + rand(0,0.6), edge: s.edge, head: { x: s.x, y: h } };
  });
  const birds = [[0, 1], [1, -1]].map(([i, dir]) => ({ x: i ? w + 30*k : -30*k, y: h*0.3, dir, target: null, wait: 0, side: i }));
  const flies = [28, 275, 205].map((hue) => ({ x: rand(0,w), y: h*rand(0.2,0.5), v: rand(12,22)*k*(Math.random() < 0.5 ? -1 : 1), hue, p: rand(0,TAU) }));
  const petals = [];
  const pick = (side) => { const list = plants.filter((q) => q.edge && q.x > L + 12*k && q.x < R - 12*k && (side ? q.x > w/2 : q.x < w/2)); return list[Math.floor(rand(0,list.length))]; };

  return (c, dt, t) => {
    tufts(c, t, 0);
    for (const q of plants) {
      const g = Math.min(1, Math.max(0, (t - q.delay)/2.2)); if (g <= 0) continue;
      const grow = 1 - Math.pow(1 - Math.min(1, g/0.7), 3), open = Math.max(0, (g - 0.55)/0.45);
      const sway = Math.sin(t*1.1 + q.p)*2.2*k*grow, tx = q.x + sway, ty = h - q.tall*grow;
      q.head = { x: tx, y: ty };
      c.strokeStyle = '#3b8f3a'; c.lineWidth = 1.6*k; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x, h); c.quadraticCurveTo(q.x - sway*0.4, h - q.tall*grow*0.55, tx, ty); c.stroke();
      c.fillStyle = '#4aa844';
      for (const d of [-1, 1]) { c.save(); c.translate(q.x, h - q.tall*grow*(d > 0 ? 0.28 : 0.45)); c.rotate(d*0.7); c.beginPath(); c.ellipse(d*5*k*grow, 0, 5.5*k*grow, 1.9*k*grow, 0, 0, TAU); c.fill(); c.restore(); }
      bloomHead(c, tx, ty, q.r*(0.45 + 0.55*grow), q.kind, q.col, open);
    }
    tufts(c, t, 1);
    if (petals.length < 14 && Math.random() < dt*2.2) petals.push({ x: rand(0,w), y: -5, v: rand(7,13)*k, rot: rand(0,TAU), s: rand(1.8,3)*k, col: ['#ff9cc2','#ffd0e2','#d6c2ff'][Math.floor(rand(0,3))] });
    for (let i = petals.length-1; i >= 0; i--) { const q = petals[i]; q.y += q.v*dt; q.x += Math.sin(t + q.rot)*9*k*dt; q.rot += dt*1.5; if (q.y > h+5) { petals.splice(i,1); continue; } c.fillStyle = q.col; c.beginPath(); c.ellipse(q.x, q.y, q.s, q.s*0.6, q.rot, 0, TAU); c.fill(); }
    for (const f of flies) { f.x += f.v*dt; if (f.x > w+10) f.x = -10; if (f.x < -10) f.x = w+10; butterfly(c, f.x, f.y + Math.sin(t*2.1 + f.p)*8*k, 6.5*k, t + f.p, f.hue); }
    // each hummingbird darts to a bloom on its side, hovers, then picks another
    for (const b of birds) {
      if (t < 4) continue;
      if (!b.target) b.target = pick(b.side);
      if (!b.target) continue;
      const hd = b.target.head; b.dir = b.wait > 0 ? b.dir : (hd.x >= b.x ? 1 : -1);
      const gx = hd.x - b.dir*19*k, gy = Math.max(9*k, hd.y - 1*k), ease = 1 - Math.pow(0.04, dt);
      b.x += (gx - b.x)*ease; b.y += (gy - b.y)*ease;
      if (Math.hypot(gx - b.x, gy - b.y) < 4*k) { b.wait += dt; if (b.wait > 2.4) { b.target = pick(b.side); b.wait = 0; } }
      hummer(c, b.x, b.y + Math.sin(t*7 + b.side*2)*1.2*k, k*0.95, b.dir, t);
    }
  };
}

// ─── Memorial Day ─────────────────────────────────────────────────────────────

// A quiet poppy field: poppies sway together in a passing breeze, a few petals
// lift away, and a flag waves at each end.
function makeUSFlag(fw, fh) {
  const S = 6, c = document.createElement('canvas'); c.width = fw*S; c.height = fh*S;
  const x = c.getContext('2d'); x.scale(S, S);
  for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#c8202f'; x.fillRect(0, i*fh/13, fw, fh/13 + 0.2); }
  const cw = fw*0.42, ch = fh*7/13;
  x.fillStyle = '#23306b'; x.fillRect(0, 0, cw, ch);
  x.fillStyle = '#fff';
  for (let row = 0; row < 5; row++) for (let col = 0; col < (row % 2 ? 4 : 5); col++) {
    x.beginPath(); x.arc(cw*(col + (row % 2 ? 1 : 0.5))/5, ch*(row + 0.5)/5, fh*0.028, 0, TAU); x.fill();
  }
  return c;
}
function wavingFlag(c, img, px, k, t, fw, fh, phase) {
  const top = 4*k, x0 = px + 1.2*k;
  c.strokeStyle = '#9aa0a8'; c.lineWidth = 2*k; c.lineCap = 'round'; c.beginPath(); c.moveTo(px, 48*k); c.lineTo(px, top - k); c.stroke();
  c.fillStyle = '#e2b53e'; c.beginPath(); c.arc(px, top - k, 2*k, 0, TAU); c.fill();
  const n = 40, sw = img.width/n;
  for (let i = 0; i < n; i++) {
    const u = i/n, wave = t*4.2 - u*7 + phase;
    const dy = Math.sin(wave)*2.6*k*u + u*u*2*k;
    c.drawImage(img, i*sw, 0, sw, img.height, x0 + u*fw, top + dy, fw/n + 0.6, fh);
    const light = Math.cos(wave)*u;       // folds catch and lose the light
    c.fillStyle = light > 0 ? `rgba(255,255,255,${light*0.28})` : `rgba(0,0,20,${-light*0.30})`;
    c.fillRect(x0 + u*fw, top + dy, fw/n + 0.6, fh);
  }
}
function poppy(c, x, y, r, lean, face) {
  c.save(); c.translate(x, y); c.rotate(lean); c.scale(1, face);
  const petal = (a, col) => { c.save(); c.rotate(a); const g = c.createRadialGradient(0, -r*0.2, r*0.1, 0, -r*0.5, r); g.addColorStop(0, '#8f0f12'); g.addColorStop(0.45, col); g.addColorStop(1, '#ff5a3c');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-r*1.15, -r*0.25, -r*0.85, -r*1.2, 0, -r*0.98); c.bezierCurveTo(r*0.85, -r*1.2, r*1.15, -r*0.25, 0, 0); c.fill(); c.restore(); };
  petal(-Math.PI/2, '#d61f1f'); petal(Math.PI/2, '#d61f1f'); petal(Math.PI, '#c41a1d'); petal(0, '#e8302a');
  c.fillStyle = '#17131a'; c.beginPath(); c.arc(0, 0, r*0.3, 0, TAU); c.fill();
  c.fillStyle = '#5a5148'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(Math.cos(i/8*TAU)*r*0.34, Math.sin(i/8*TAU)*r*0.34, r*0.07, 0, TAU); c.fill(); }
  c.restore();
}
function poppyScene(w, h) {
  const k = h/48, fw = 46*k, fh = 25*k;
  const flag = makeUSFlag(46, 25);
  const { L, R, W } = stageOf(w);
  const poles = [L + W*0.035, L + W*0.935 - 8*k];
  const tufts = grass(w, h, k, Math.round(w/4));
  const flowers = [];
  for (let x = 12*k; x < w - 8*k; x += rand(20,36)*k) {
    const nearFlag = poles.some((p) => x > p - 4*k && x < p + fw + 6*k);
    const edge = Math.min(x - L, R - x) < W*0.2;
    flowers.push({ x, tall: (nearFlag ? rand(7,11) : edge ? rand(13,24) : rand(8,15))*k, r: (edge ? rand(4.6,6.4) : rand(3.4,4.8))*k, p: rand(0,TAU), face: rand(0.62,0.95), bud: Math.random() < 0.12 });
  }
  const petals = [];
  return (c, dt, t) => {
    tufts(c, t, 0);
    for (const x of poles) wavingFlag(c, flag, x, k, t, fw, fh, x*0.01);
    for (const f of flowers) {
      // a breeze that travels across the field
      const sway = (Math.sin(t*1.6 - f.x*0.012/k) * 2.6 + Math.sin(t*2.7 + f.p)*0.8)*k;
      const tx = f.x + sway, ty = h - f.tall;
      c.strokeStyle = '#4b7f34'; c.lineWidth = 1.1*k; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x, h); c.quadraticCurveTo(f.x - sway*0.3, h - f.tall*0.6, tx, ty); c.stroke();
      if (f.bud) { c.fillStyle = '#5c8c3a'; c.beginPath(); c.ellipse(tx, ty, f.r*0.4, f.r*0.62, sway*0.09, 0, TAU); c.fill(); c.fillStyle = '#d61f1f'; c.beginPath(); c.ellipse(tx, ty - f.r*0.45, f.r*0.2, f.r*0.28, sway*0.09, 0, TAU); c.fill(); }
      else poppy(c, tx, ty, f.r, sway*0.07/k, f.face);
    }
    tufts(c, t, 1);
    if (petals.length < 7 && Math.random() < dt*0.9) { const f = flowers[Math.floor(rand(0,flowers.length))]; petals.push({ x: f.x, y: h - f.tall, vx: rand(10,22)*k, vy: rand(-9,-3)*k, rot: rand(0,TAU), age: 0, s: rand(1.8,2.8)*k }); }
    for (let i = petals.length-1; i >= 0; i--) {
      const q = petals[i]; q.age += dt; q.x += q.vx*dt; q.y += (q.vy + Math.sin(q.age*4)*7*k)*dt; q.rot += dt*3;
      if (q.age > 4) { petals.splice(i,1); continue; }
      c.globalAlpha = Math.min(1, (4 - q.age)/1.2); c.fillStyle = '#e0302a'; c.beginPath(); c.ellipse(q.x, q.y, q.s, q.s*0.65, q.rot, 0, TAU); c.fill(); c.globalAlpha = 1;
    }
  };
}

// ─── Father's Day ─────────────────────────────────────────────────────────────

// Dad's Saturday: mowing stripes into the lawn, burgers on the grill, and a
// golf putt that finds the cup.
function yardScene(w, h) {
  const k = h/48, ground = h - 9*k;
  const { L, W } = stageOf(w);
  const from = L + W*0.03, to = L + W*0.62;
  const blades = Array.from({ length: Math.round((to - from)/(2.2*k)) }, (_, i) => ({ x: from + i*2.2*k + rand(-1,1)*k, len: rand(4,9)*k, lean: rand(-2,2)*k, cut: false }));
  const clippings = [], smoke = [];
  let x = from, dir = 1, pass = 0;
  const stripes = [];   // mown segments: [start, end, shade]

  function line(c, x1, y1, x2, y2, width, col) { c.strokeStyle = col; c.lineWidth = width*k; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function disc(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }

  function dad(c, mx, t) {      // on a riding mower, facing right in local space
    c.save(); c.translate(mx, ground); c.scale(dir*k*0.9, k*0.9); c.translate(0, Math.sin(t*24)*0.35);
    const green = '#367c2b', dark = '#285d20', yellow = '#ffde00';
    const L = (x1,y1,x2,y2,wd,col) => { c.strokeStyle = col; c.lineWidth = wd; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke(); };
    const box = (x, y, bw, bh, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, bw, bh, r); c.fill(); };
    const wheel = (x, r) => { const y = 2 - r; disc(c, x, y, r, '#222'); disc(c, x, y, r*0.58, yellow); disc(c, x, y, r*0.18, '#8a7a00');
      const a = t*42/r*0.7; L(x - Math.cos(a)*r*0.5, y - Math.sin(a)*r*0.5, x + Math.cos(a)*r*0.5, y + Math.sin(a)*r*0.5, 0.9, '#c9ae00'); };
    L(-8, -19, -10, -28, 4, yellow);                                                       // seat back
    box(-11, -20, 11, 3.6, 1.6, yellow);                                                   // seat
    L(-4, -20, 5, -19, 4, '#3d5a80'); L(5, -19, 8, -11, 3.6, '#3d5a80'); L(8, -11, 11, -11, 2.6, '#5a3a22');   // leg
    L(-4, -21, -3, -30, 7, '#e0663f');                                                     // shirt
    L(-3, -28, 4, -24, 2.6, '#e8b48f'); L(4, -24, 8, -25, 2.4, '#e8b48f');                 // arm
    disc(c, -1.5, -35.5, 4.8, '#e8b48f'); c.fillStyle = green; c.beginPath(); c.arc(-1.5, -37, 4.8, Math.PI, 0); c.fill(); L(1.5, -37.1, 6, -36.7, 1.8, green);   // head and cap
    L(12, -16, 8, -24, 1.4, '#333'); L(5.5, -26, 10.5, -23.5, 2, '#222');                  // steering wheel
    box(-15, -17, 17, 9, 3.5, green);                                                      // rear fender
    box(-3, -11, 17, 5, 1.5, dark);                                                        // footwell
    c.fillStyle = green; c.beginPath(); c.moveTo(11, -7); c.lineTo(11, -18); c.quadraticCurveTo(22, -18, 26, -13); c.lineTo(26, -7); c.closePath(); c.fill();   // hood
    L(-13, -12.5, 25, -10.5, 1.5, yellow);                                                 // side stripe
    disc(c, 24.6, -13, 1.3, '#fff6b0');                                                    // headlight
    box(-5, -5, 19, 4.2, 2, dark);                                                         // cutting deck
    wheel(-9, 8.5); wheel(20, 5.2);
    c.restore();
  }

  return (c, dt, t) => {
    // lawn
    c.fillStyle = '#4f9a37'; c.fillRect(0, ground, w, h - ground);
    for (const [a, b, shade] of stripes) { c.fillStyle = shade ? '#8ed05e' : '#63ad42'; c.fillRect(a, ground, b - a, h - ground); }
    // mow: each pass lays its own stripe behind the mower, alternating shade
    x += dir*42*k*dt;
    const deck = x + dir*8*k;
    let st = stripes[stripes.length - 1];
    if (!st || st.pass !== pass) { st = Object.assign([deck, deck, pass % 2 === 0], { pass }); stripes.push(st); if (stripes.length > 2) stripes.shift(); }
    st[0] = Math.min(st[0], deck); st[1] = Math.max(st[1], deck);
    for (const b of blades) {
      if (!b.cut && Math.abs(b.x - deck) < 7*k) { b.cut = true; clippings.push({ x: b.x, y: ground - 3*k, vx: -dir*rand(8,26)*k, vy: -rand(14,34)*k, age: 0 }); }
      const len = b.cut ? 1.6*k : b.len;
      line(c, b.x, ground + k, b.x + (b.cut ? 0 : b.lean + Math.sin(t*1.5 + b.x*0.05)*k), ground - len, 1.1, b.cut ? '#5aa23a' : '#3f8a2c');
    }
    if ((dir > 0 && x > to) || (dir < 0 && x < from)) { dir = -dir; pass++; for (const b of blades) { b.cut = false; b.len = rand(4,8)*k; } }
    for (let i = clippings.length - 1; i >= 0; i--) { const p = clippings[i]; p.age += dt; p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 80*k*dt; if (p.age > 0.7) { clippings.splice(i,1); continue; } line(c, p.x, p.y, p.x + 2*k, p.y - k, 1, '#7cc04f'); }
    dad(c, x, t);

    // grill
    const gx = L + W*0.73, gy = ground - 12*k;
    line(c, gx - 7*k, gy + 6*k, gx - 11*k, h - 2*k, 1.8, '#444'); line(c, gx + 7*k, gy + 6*k, gx + 11*k, h - 2*k, 1.8, '#444');
    for (let i = 0; i < 6; i++) { const fx = gx - 10*k + i*4*k, tall = (4 + 3*Math.abs(Math.sin(t*9 + i*2.1)))*k; c.fillStyle = i % 2 ? '#ffb020' : '#ff6a1a'; c.beginPath(); c.moveTo(fx - 2.4*k, gy); c.quadraticCurveTo(fx, gy - tall*1.6, fx + 2.4*k, gy); c.fill(); }
    for (const dx of [-8, 0, 8]) { c.fillStyle = '#7a3f1f'; c.beginPath(); c.roundRect(gx + (dx - 3.2)*k, gy - 4*k, 6.4*k, 3*k, 1.4*k); c.fill(); }
    line(c, gx - 14*k, gy - k, gx + 14*k, gy - k, 1, '#999');
    c.fillStyle = '#2a2a2e'; c.beginPath(); c.arc(gx, gy, 14*k, 0, Math.PI); c.fill();
    line(c, gx - 14*k, gy, gx + 14*k, gy, 1.6, '#55555c');
    if (smoke.length < 14 && Math.random() < dt*5) smoke.push({ x: gx + rand(-8,8)*k, y: gy - 8*k, age: 0, p: rand(0,TAU) });
    for (let i = smoke.length - 1; i >= 0; i--) { const s = smoke[i]; s.age += dt; s.y -= 11*k*dt; s.x += (5 + Math.sin(s.age*2 + s.p)*5)*k*dt; if (s.age > 2.6) { smoke.splice(i,1); continue; } disc(c, s.x, s.y, (2 + s.age*2.4)*k, `rgba(150,155,165,${0.38*(1 - s.age/2.6)})`); }

    // putting green
    const hx = L + W*0.955, bx = L + W*0.85;
    c.fillStyle = '#7fd05c'; c.beginPath(); c.ellipse((hx + bx)/2, ground + 2.5*k, (hx - bx)/2 + 16*k, 4*k, 0, 0, TAU); c.fill();
    c.fillStyle = '#14300f'; c.beginPath(); c.ellipse(hx, ground + 2*k, 3.4*k, 1.3*k, 0, 0, TAU); c.fill();
    line(c, hx, ground + 2*k, hx, ground - 26*k, 1.3, '#8a8f98');
    c.fillStyle = '#d7322b'; c.beginPath(); c.moveTo(hx, ground - 26*k); c.quadraticCurveTo(hx + 8*k, ground - 25*k + Math.sin(t*5)*1.5*k, hx + 14*k, ground - 22*k + Math.sin(t*5 - 1)*2*k); c.lineTo(hx, ground - 18*k); c.fill();
    const cyc = t % 6;
    const swing = cyc < 1 ? 0 : cyc < 1.5 ? -(cyc - 1)*1.4 : cyc < 1.7 ? -0.7 + (cyc - 1.5)*5.5 : cyc < 2.6 ? 0.4 : Math.max(0, 0.4 - (cyc - 2.6));
    // the golfer: feet either side, arms following the putter
    const gxp = bx - 13*k, sy = ground - 25*k;
    line(c, gxp - k, ground - 13*k, gxp - 4*k, ground + 2*k, 3.2, '#3d5a80'); line(c, gxp - k, ground - 13*k, gxp + 3*k, ground + 2*k, 3.2, '#2f4766');
    line(c, gxp - k, ground - 14*k, gxp + 2*k, sy, 7, '#3f9d6e');
    line(c, gxp + 2*k, sy + 2*k, bx - 5*k - swing*4*k, ground - 19*k, 2.4, '#e8b48f');
    disc(c, gxp + 4*k, sy - 6*k, 5*k, '#e8b48f');
    c.fillStyle = '#d7322b'; c.beginPath(); c.arc(gxp + 4*k, sy - 7.5*k, 5*k, Math.PI, 0); c.fill(); line(c, gxp + 7*k, sy - 7.6*k, gxp + 11*k, sy - 7.2*k, 1.8, '#d7322b');
    c.save(); c.translate(bx - 6*k, ground - 24*k); c.rotate(-swing*0.8);
    line(c, 0, 0, 4*k, 24*k, 1.3, '#888'); line(c, 2.5*k, 24.5*k, 6.5*k, 24.5*k, 3, '#666'); c.restore();
    const roll = cyc < 1.6 ? 0 : Math.min(1, (cyc - 1.6)/2.2), ease = 1 - (1 - roll)*(1 - roll);
    const sink = cyc > 3.8 ? Math.max(0, 1 - (cyc - 3.8)/0.25) : 1;
    if (sink > 0) disc(c, bx + (hx - bx)*ease, ground + 0.5*k + (1 - sink)*2*k, 2.3*k*sink, '#fff');
    if (cyc > 4 && cyc < 5) for (let i = 0; i < 7; i++) { const a = Math.PI + i/6*Math.PI, u = cyc - 4; disc(c, hx + Math.cos(a)*u*18*k, ground + Math.sin(a)*u*22*k + u*u*10*k, 1.3*k, `rgba(255,200,40,${1 - u})`); }
  };
}

// ─── Fourth of July ───────────────────────────────────────────────────────────

// Red, white and blue rockets (the New Year's show) under swags of bunting, with sparklers at the ends.
const JULY_COLORS = [[355, 90, 52], [220, 90, 56], [215, 35, 68], [355, 90, 52], [220, 90, 56]];
// bunting: swags of red, white and blue fans along the top
function bunting(c, w, k, t) {
  const span = 62*k;
  for (let x = 0, i = 0; x < w; x += span, i++) {
    const drop = 9*k + Math.sin(t*1.3 + i)*0.7*k;
    [['#c8202f', 1], ['#ffffff', 0.66], ['#23428f', 0.34]].forEach(([col, f]) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + span/2, drop*2*f, x + span, 0); c.closePath(); c.fill();
    });
    c.fillStyle = '#e2b53e'; c.beginPath(); c.arc(x, 1.5*k, 2*k, 0, TAU); c.fill();
  }
}
// a hand sparkler: a stick with a spitting, crackling tip
function sparkler(c, x, base, k, lean) {
  const tx = x + lean*k, ty = base - 26*k;
  c.strokeStyle = '#8b8f96'; c.lineCap = 'round'; c.lineWidth = 1.3*k; c.beginPath(); c.moveTo(x, base); c.lineTo(tx, ty); c.stroke();
  const g = c.createRadialGradient(tx, ty, 0, tx, ty, 13*k); g.addColorStop(0, 'rgba(255,205,70,0.85)'); g.addColorStop(1, 'rgba(255,170,30,0)');
  c.fillStyle = g; c.beginPath(); c.arc(tx, ty, 13*k, 0, TAU); c.fill();
  for (let i = 0; i < 22; i++) {
    const a = rand(0, TAU), r0 = rand(1,4)*k, r1 = r0 + rand(3,13)*k;
    c.strokeStyle = ['#ff9d00','#ffc52e','#ff7a00'][i % 3]; c.lineWidth = 0.8*k;
    c.beginPath(); c.moveTo(tx + Math.cos(a)*r0, ty + Math.sin(a)*r0); c.lineTo(tx + Math.cos(a)*r1, ty + Math.sin(a)*r1); c.stroke();
  }
  c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(tx, ty, 2*k, 0, TAU); c.fill();
}
function julyBunting(w, h) {
  const { L, W } = stageOf(w);
  const k = h/48, show = makeShow(JULY_COLORS);
  return (c, dt, t) => {
    stepShow(c, show, w, h, dt, t, true);
    bunting(c, w, k, t);
    for (const [fx, lean] of [[0.035, -7], [0.065, 8], [0.935, -8], [0.965, 7]]) sparkler(c, L + W*fx, h, k, lean);
  };
}

// ─── Thanksgiving ─────────────────────────────────────────────────────────────

// Harvest time: autumn leaves tumble down, a turkey struts across and stops to
// fan its tail, and each end holds a little harvest of pumpkins, corn and apples.
const LEAF_COLS = ['#d9480f', '#f08c00', '#c92a2a', '#e8b006', '#a65a1e'];
function fallLeaf(c, x, y, s, rot, flip, col) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(flip, 1); c.fillStyle = col;
  c.beginPath(); c.moveTo(0, -s);
  for (const [px, py] of [[0.24,-0.52],[0.62,-0.66],[0.54,-0.26],[1,-0.18],[0.58,0.14],[0.74,0.52],[0.2,0.4],[0,0.68],[-0.2,0.4],[-0.74,0.52],[-0.58,0.14],[-1,-0.18],[-0.54,-0.26],[-0.62,-0.66],[-0.24,-0.52]]) c.lineTo(px*s, py*s);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(80,35,5,0.55)'; c.lineWidth = s*0.11; c.beginPath(); c.moveTo(0, -s*0.6); c.lineTo(0, s); c.stroke();
  c.restore();
}
function gourd(c, x, base, r, col, dark) {
  const y = base - r*0.8;
  c.fillStyle = '#5c7f2b'; c.beginPath(); c.moveTo(x - r*0.12, y - r*0.7); c.lineTo(x + r*0.02, y - r*1.15); c.lineTo(x + r*0.24, y - r*1.08); c.lineTo(x + r*0.14, y - r*0.7); c.fill();
  for (const [dx, rx] of [[-0.52, 0.52], [0.52, 0.52], [-0.26, 0.56], [0.26, 0.56], [0, 0.46]]) { c.fillStyle = col; c.beginPath(); c.ellipse(x + dx*r, y, rx*r, r*0.8, 0, 0, TAU); c.fill(); c.strokeStyle = dark; c.lineWidth = r*0.07; c.stroke(); }
}
function cornEar(c, x, y, k, a) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k);
  c.fillStyle = '#f2c230'; c.beginPath(); c.ellipse(0, -10, 4.6, 11, 0, 0, TAU); c.fill();
  for (let row = 0; row < 6; row++) for (let col = -1; col <= 1; col++) { c.fillStyle = (row*3 + col) % 4 === 0 ? '#b5561d' : (row + col) % 3 === 0 ? '#8c2f16' : '#ffdc55'; c.beginPath(); c.arc(col*2.7, -18 + row*3.1, 1.25, 0, TAU); c.fill(); }
  for (const d of [-1, 1]) { c.fillStyle = d < 0 ? '#c9a95a' : '#b7964a'; c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(d*10, -5, d*5.5, -16); c.quadraticCurveTo(d*3, -5, 0, -1); c.fill(); }
  c.restore();
}
function apple(c, x, y, r, col) {
  c.fillStyle = col; c.beginPath(); c.arc(x - r*0.3, y, r*0.8, 0, TAU); c.arc(x + r*0.3, y, r*0.8, 0, TAU); c.fill();
  c.strokeStyle = '#5a3a1a'; c.lineWidth = r*0.2; c.beginPath(); c.moveTo(x, y - r*0.6); c.lineTo(x + r*0.2, y - r*1.25); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.arc(x - r*0.45, y - r*0.3, r*0.22, 0, TAU); c.fill();
}
function harvestPile(c, x, h, k, dir) {   // dir: which way the pile spreads from the edge
  const at = (d) => x + dir*d*k;
  cornEar(c, at(30), h - 3*k, k, dir*0.5); cornEar(c, at(36), h - 2*k, k, dir*0.95);
  gourd(c, at(15), h, 12.5*k, '#e8710f', '#a94a06');
  gourd(c, at(45), h, 8*k, '#e9e2cc', '#b5aa86');
  gourd(c, at(61), h, 6*k, '#f29d18', '#b86c05');
  apple(c, at(30), h - 3.6*k, 3.8*k, '#c92a2a'); apple(c, at(72), h - 3.2*k, 3.3*k, '#d9480f'); apple(c, at(4), h - 3*k, 3.2*k, '#8fae2a');
}
function strutTurkey(c, x, ground, k, dir, t, fan, walking) {
  c.save(); c.translate(x, ground); c.scale(dir*k, k);
  const step = walking ? Math.sin(t*9) : 0, bob = walking ? Math.abs(Math.sin(t*9))*1.2 : Math.sin(t*2)*0.4;
  c.strokeStyle = '#d98a1c'; c.lineWidth = 1.6; c.lineCap = 'round';
  for (const [lx, s] of [[-2, step], [4, -step]]) { const fx = lx + s*4, fy = -Math.max(0, s)*2.5; c.beginPath(); c.moveTo(lx, -9); c.lineTo(fx, fy); c.lineTo(fx + 3.2, fy); c.stroke(); }
  c.translate(0, -bob);
  // tail: feathers spread from a folded bunch to a full fan
  const n = 11;
  for (const [len, cols] of [[23, ['#7a3416', '#a8481a']], [15, ['#c96a1e', '#e39b2c']]]) for (let i = 0; i < n; i++) {
    const a = -0.75 + (i/(n - 1) - 0.5)*(0.7 + fan*2.1) - (1 - fan)*0.6;
    c.save(); c.translate(-5, -16); c.rotate(a); c.fillStyle = cols[i % 2]; c.beginPath(); c.ellipse(0, -len*0.62, 3.4, len*0.55, 0, 0, TAU); c.fill();
    if (len > 20) { c.fillStyle = '#f4e3c1'; c.beginPath(); c.ellipse(0, -len*1.04, 2.7, 2.6, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  c.fillStyle = '#6b3a1c'; c.beginPath(); c.ellipse(0, -15, 11, 9, -0.15, 0, TAU); c.fill();
  c.fillStyle = '#8a4e25'; c.beginPath(); c.ellipse(-2, -14, 7, 5, 0.25 + (walking ? step*0.05 : 0), 0, TAU); c.fill();
  c.strokeStyle = '#8c5a3c'; c.lineWidth = 4.4; c.beginPath(); c.moveTo(7, -18); c.quadraticCurveTo(12, -21, 11, -27); c.stroke();
  c.fillStyle = '#9b6a48'; c.beginPath(); c.arc(11.5, -28, 3.9, 0, TAU); c.fill();
  c.fillStyle = '#f0a01c'; c.beginPath(); c.moveTo(14.6, -29.4); c.lineTo(19.4, -27.6); c.lineTo(14.6, -26.2); c.fill();
  c.fillStyle = '#d42a2a'; c.beginPath(); c.ellipse(14.4, -23.8, 1.5, 3, -0.15 + (walking ? step*0.2 : 0), 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(12.4, -29.2, 1.4, 0, TAU); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(12.7, -29.1, 0.8, 0, TAU); c.fill();
  c.restore();
}
function harvestScene(w, h) {
  const k = h/48;
  const leaf = (y) => ({ x: rand(0,w), y, v: rand(9,18)*k, s: rand(4.4,7)*k, p: rand(0,TAU), spin: rand(-1.4,1.4), rot: rand(0,TAU), col: LEAF_COLS[Math.floor(rand(0, LEAF_COLS.length))] });
  const leaves = Array.from({ length: Math.round(w/55) }, () => leaf(rand(-h, h)));
  const ground = Array.from({ length: Math.round(w/22) }, () => ({ x: rand(0,w), y: h - rand(0.5,2.6)*k, s: rand(2.4,4)*k, rot: rand(1.1,2.1), col: LEAF_COLS[Math.floor(rand(0, LEAF_COLS.length))] }));
  const { L, R, W } = stageOf(w);
  const spill = [];
  for (let x = 12*k; x < L - 4*k; x += 18*k) spill.push(x);
  for (let x = w - 12*k; x > R + 4*k; x -= 18*k) spill.push(x);
  let x = L + W*0.2, dir = 1, fan = 0, walking = true, clock = 0;
  return (c, dt, t) => {
    for (const l of ground) fallLeaf(c, l.x, l.y, l.s, l.rot, 0.45, l.col);
    spill.forEach((sx, i) => gourd(c, sx, h, (i % 2 ? 7 : 9)*k, ...(i % 3 === 2 ? ['#f29d18', '#b86c05'] : ['#e8710f', '#a94a06'])));
    harvestPile(c, L, h, k, 1); harvestPile(c, R, h, k, -1);
    // walk for 6s, stop and fan for 3.5s
    clock += dt; walking = clock % 9.5 < 6;
    fan += ((walking ? 0 : 1) - fan)*Math.min(1, dt*5);
    if (walking) { x += dir*26*k*dt; if (x > L + W*0.86) dir = -1; if (x < L + W*0.14) dir = 1; }
    strutTurkey(c, x, h - 2*k, k*1.05, dir, t, fan, walking);
    for (const l of leaves) {
      l.y += l.v*dt; l.rot += l.spin*dt;
      if (l.y > h + 8*k) Object.assign(l, leaf(-8*k));
      fallLeaf(c, l.x + Math.sin(t*1.2 + l.p)*12*k, l.y, l.s, l.rot, 0.35 + 0.65*Math.abs(Math.cos(t*1.7 + l.p)), l.col);
    }
  };
}

// ─── Masters ──────────────────────────────────────────────────────────────────

// A spring course: far tree line, striped fairway, tall pines, azalea banks, a stone arch
// bridge over a creek, a green with a yellow flag, and a shot that finds the cup now and then.
function golfScene(w, h) {
  const T = Math.PI * 2, k = h/48, S = 3;
  const { L, W } = stageOf(w);
  const at = (f) => L + W*f;   // across the stage
  const BRIDGE = at(0.64), HOLE = at(0.83);
  const ground = (x) => h*0.76 + Math.sin(x/w*T*1.7 + 0.6)*h*0.045 + Math.sin(x/w*T*4.1)*h*0.015;
  const bg = document.createElement('canvas'); bg.width = w*S; bg.height = h*S;
  const b = bg.getContext('2d'); b.scale(S, S);
  const dot = (x, y, r, col) => { b.fillStyle = col; b.beginPath(); b.arc(x, y, r, 0, T); b.fill(); };
  const hill = (fn) => { b.beginPath(); b.moveTo(0, h); for (let x = 0; x <= w+4; x += 4) b.lineTo(x, fn(x)); b.lineTo(w, h); b.closePath(); };

  // distant woods, soft and pale
  for (const [col, base, amp] of [['rgba(92,132,108,0.38)', 0.60, 4.5], ['rgba(62,112,78,0.55)', 0.67, 3.5]]) {
    b.fillStyle = col;
    for (let x = -5; x < w+8; x += rand(4,8)*k) { b.beginPath(); b.ellipse(x, h*base + rand(-2,2)*k, rand(4,7)*k, rand(amp, amp*2)*k, 0, 0, T); b.fill(); }
    b.fillRect(0, h*base, w, h);
  }
  // fairway with mowing stripes
  const turf = b.createLinearGradient(0, h*0.70, 0, h); turf.addColorStop(0, '#62b447'); turf.addColorStop(1, '#2f7d2c');
  b.fillStyle = turf; hill(ground); b.fill();
  b.save(); hill(ground); b.clip(); b.fillStyle = 'rgba(255,255,255,0.09)';
  for (let x = -h; x < w; x += 22*k) { b.beginPath(); b.moveTo(x, h); b.lineTo(x + 20*k, h*0.6); b.lineTo(x + 31*k, h*0.6); b.lineTo(x + 11*k, h); b.fill(); }
  b.restore();

  // tall pines: thin bare trunks, clumps of needles up top
  const pine = (x, th) => {
    const base = ground(x) + 2*k, top = base - th;
    b.strokeStyle = '#6b4630'; b.lineCap = 'round'; b.lineWidth = 2*k; b.beginPath(); b.moveTo(x, base); b.quadraticCurveTo(x + rand(-2,2)*k, base - th*0.5, x, top + 3*k); b.stroke();
    const clumps = [[0, 0.02, 5.5], [-5, 0.15, 6], [5.5, 0.20, 6.5], [-3.5, 0.32, 7], [4, 0.40, 5]];
    for (const [dx, fy, r] of clumps) {
      const cx = x + (dx + rand(-1,1))*k, cy = top + th*fy;
      for (let i = 0; i < 46; i++) {
        const a = rand(0,T), d = Math.sqrt(Math.random()), px = cx + Math.cos(a)*d*r*k, py = cy + Math.sin(a)*d*r*0.48*k;
        b.strokeStyle = py < cy - r*0.12*k ? '#3f8a45' : py > cy + r*0.15*k ? '#17462a' : '#256536';
        b.lineWidth = 0.8*k; b.beginPath(); b.moveTo(px, py); b.lineTo(px + rand(-2.4,2.4)*k, py + rand(-1.4,0.9)*k); b.stroke();
      }
    }
  };
  for (const [f, th] of [[0.012,40],[0.035,33],[0.060,42],[0.155,28],[0.46,30],[0.485,38],[0.73,26],[0.905,37],[0.935,43],[0.97,32],[0.99,40]]) pine(f*w, th*k);

  // azalea banks: low mounds packed with blooms
  const bank = (x, wide, tall, cols) => {
    const base = ground(x) + 3*k;
    for (let i = 0; i < wide*0.55; i++) { const u = rand(-1,1); dot(x + u*wide*k, base - rand(0, tall*(1 - u*u))*k, rand(2.2,3.6)*k, ['#1f5b2a','#2c7235'][i % 2]); }
    for (let i = 0; i < wide*3.2; i++) {
      const u = rand(-1,1), y = base - (Math.sqrt(Math.random())*tall*(1 - u*u) + 1)*k;
      dot(x + u*wide*k, y, rand(0.8,1.6)*k, cols[Math.floor(rand(0,cols.length))]);
    }
  };
  bank(at(0.10), 34, 14, ['#ec2f7b','#ff67a6','#ff9cc4']);
  bank(at(0.135), 20, 9, ['#ffffff','#ffe3ee']);
  bank(at(0.50), 26, 11, ['#d61f5f','#f5427f','#ff8fb5']);
  bank(at(0.945), 36, 15, ['#ec2f7b','#ff67a6','#ffffff']);

  // creek with a stone arch bridge
  const cy = h*0.92;
  const water = b.createLinearGradient(0, cy - 4*k, 0, h); water.addColorStop(0, '#8ec9ea'); water.addColorStop(1, '#3d7fb4');
  b.fillStyle = water; b.beginPath(); b.moveTo(at(0.53), h); b.bezierCurveTo(at(0.56), cy - 6*k, at(0.60), cy - 3*k, BRIDGE, cy - 4*k); b.bezierCurveTo(at(0.69), cy - 5*k, at(0.71), cy - 2*k, at(0.75), h); b.fill();
  const bx = BRIDGE, half = 46*k, deck = (u) => h - 9*k - Math.cos(u*Math.PI/2)*11*k;
  b.fillStyle = '#a99c8b'; b.beginPath(); b.moveTo(bx - half, h);
  for (let i = -20; i <= 20; i++) b.lineTo(bx + i/20*half, deck(i/20));
  b.lineTo(bx + half, h); b.lineTo(bx + 25*k, h); b.ellipse(bx, h, 25*k, 13*k, 0, 0, Math.PI, true); b.closePath(); b.fill();
  for (let i = 0; i < 150; i++) { const u = rand(-0.97,0.97), x = bx + u*half, y = rand(deck(u) + 1.5*k, h); if (((x-bx)/(27*k))**2 + ((y-h)/(15*k))**2 < 1) continue; b.fillStyle = ['rgba(90,80,68,0.35)','rgba(235,226,210,0.40)'][i % 2]; b.fillRect(x, y, rand(2.5,5)*k, 1.6*k); }
  b.strokeStyle = '#d9cdb8'; b.lineWidth = 2*k; b.beginPath(); b.ellipse(bx, h, 26*k, 14*k, 0, Math.PI, 0); b.stroke();
  b.strokeStyle = '#e6dccb'; b.lineWidth = 2.6*k; b.beginPath(); for (let i = -20; i <= 20; i++) { const x = bx + i/20*half, y = deck(i/20); i === -20 ? b.moveTo(x,y) : b.lineTo(x,y); } b.stroke();

  // green, bunkers, cup
  const hx = HOLE, gy = ground(hx) + 2*k;
  b.fillStyle = '#4ea23c'; b.beginPath(); b.ellipse(hx, gy + k, 52*k, 7*k, 0, 0, T); b.fill();
  b.fillStyle = '#86d466'; b.beginPath(); b.ellipse(hx, gy + k, 44*k, 5.2*k, 0, 0, T); b.fill();
  for (const [dx, rw] of [[-55, 14], [50, 11]]) { b.fillStyle = '#efe0ae'; b.beginPath(); b.ellipse(hx + dx*k, gy + 5*k, rw*k, 3.6*k, -0.1, 0, T); b.fill(); b.strokeStyle = '#c4ae74'; b.lineWidth = 0.8*k; b.stroke(); }
  b.fillStyle = '#10300f'; b.beginPath(); b.ellipse(hx, gy, 3.4*k, 1.3*k, 0, 0, T); b.fill();

  const petals = Array.from({ length: Math.round(w/60) }, () => ({ x: rand(0,w), y: rand(-h,h), v: rand(6,12)*k, drift: rand(-6,3)*k, s: rand(1.6,2.8)*k, rot: rand(0,T), spin: rand(-2,2), col: ['#ff6fa8','#ffb1cd','#ffffff'][Math.floor(rand(0,3))] }));
  const glints = Array.from({ length: 7 }, () => ({ x: at(rand(0.565,0.715)), p: rand(0,T) }));
  let shot = null, next = 1.2;

  return (c, dt, t) => {
    c.drawImage(bg, 0, 0, w, h);
    c.lineWidth = 0.8*k; c.lineCap = 'round';
    for (const g of glints) { const a = Math.max(0, Math.sin(t*2 + g.p)); if (Math.abs(g.x - BRIDGE) < 26*k || a < 0.2) continue; c.strokeStyle = `rgba(255,255,255,${a*0.8})`; c.beginPath(); c.moveTo(g.x, h - 2.5*k); c.lineTo(g.x + 5*k, h - 2.5*k); c.stroke(); }
    // flag
    const top = gy - 27*k;
    c.strokeStyle = '#f4f4f0'; c.lineWidth = 1.3*k; c.beginPath(); c.moveTo(hx, gy); c.lineTo(hx, top); c.stroke();
    c.fillStyle = '#ffdc1f'; c.strokeStyle = '#c59a00'; c.lineWidth = 0.6*k; c.beginPath(); c.moveTo(hx, top);
    for (let i = 1; i <= 8; i++) c.lineTo(hx + i*1.7*k, top + i*0.5*k + Math.sin(t*6 - i*0.8)*i*0.18*k);
    for (let i = 8; i >= 1; i--) c.lineTo(hx + i*1.7*k, top + (9 - i*0.55)*k + Math.sin(t*6 - i*0.8)*i*0.18*k);
    c.lineTo(hx, top + 9*k); c.closePath(); c.fill(); c.stroke();
    // the shot: high arc, two bounces, roll, drop
    if (!shot && t > next) shot = { t: 0, from: at(0.30) };
    if (shot) {
      shot.t += dt;
      const p = shot.t, land = hx - 70*k;
      let x, y, r = 2.2*k;
      if (p < 2.0) { const u = p/2; x = shot.from + (land - shot.from)*u; y = gy + (ground(shot.from) - gy)*(1-u) - Math.sin(u*Math.PI)*(h*0.66); }
      else if (p < 2.9) { const u = (p-2)/0.9; x = land + 34*k*u; y = gy - Math.abs(Math.sin(u*Math.PI*2))*(1-u)*14*k; }
      else if (p < 4.1) { const u = (p-2.9)/1.2, e = 1 - (1-u)*(1-u); x = land + 34*k + 36*k*e; y = gy; }
      else { x = hx; y = gy; r *= Math.max(0, 1 - (p-4.1)/0.25); }
      if (p < 2.0) for (let i = 1; i <= 7; i++) { const u = Math.max(0, (p - i*0.05)/2); c.fillStyle = `rgba(255,255,255,${0.5 - i*0.065})`; c.beginPath(); c.arc(shot.from + (land - shot.from)*u, gy + (ground(shot.from) - gy)*(1-u) - Math.sin(u*Math.PI)*h*0.66 - r*0.8, r*(1 - i*0.09), 0, T); c.fill(); }
      if (r > 0.2) { c.fillStyle = '#fff'; c.strokeStyle = 'rgba(60,70,60,0.7)'; c.lineWidth = 0.6*k; c.beginPath(); c.arc(x, y - r*0.8, r, 0, T); c.fill(); c.stroke(); }
      if (p > 4.2) { const u = (p-4.2)/1.0; for (let i = 0; i < 9; i++) { const a = Math.PI + i/8*Math.PI; c.fillStyle = `rgba(255,${i % 2 ? 220 : 110},${i % 2 ? 40 : 170},${Math.max(0, 1-u)})`; c.beginPath(); c.arc(hx + Math.cos(a)*u*20*k, gy + Math.sin(a)*u*22*k + u*u*12*k, 1.4*k, 0, T); c.fill(); } }
      if (p > 5.3) { shot = null; next = t + rand(5,9); }
    }
    for (const q of petals) {
      q.y += q.v*dt; q.x += (q.drift + Math.sin(t + q.rot)*5*k)*dt; q.rot += q.spin*dt;
      if (q.y > h+4) { q.y = -4; q.x = rand(0,w); } if (q.x < -4) q.x = w+4;
      c.fillStyle = q.col; c.beginPath(); c.ellipse(q.x, q.y, q.s, q.s*0.55*(0.4 + Math.abs(Math.sin(q.rot))), q.rot, 0, T); c.fill();
    }
  };
}

// ─── component ────────────────────────────────────────────────────────────────

const DRAW_MAP = {
  masters:      timedScene(golfScene),
  halloween:    timedScene(spookyScene),
  christmas:    { init: initChristmas,    draw: drawChristmas },
  newyears:     { init: initNewYears,     draw: drawNewYears },
  valentines:   timedScene(valArrow),
  stpatricks:   timedScene(patMeadow),
  easter:       timedScene(easterScene),
  mothersday:   timedScene(gardenScene),
  memorialday:  timedScene(poppyScene),
  fathersday:   timedScene(yardScene),
  july4:        timedScene(julyBunting),
  thanksgiving: timedScene(harvestScene),
};

export default function HolidayNavCanvas({ holiday, isTest }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!holiday || !DRAW_MAP[holiday]) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { init, draw } = DRAW_MAP[holiday];

    let animId, t = 0, state = null, w = 0, h = 0, k = 1;

    function resize() {
      ({ w, h, k } = fitCanvas(canvas));
      insets = measureInsets(canvas, w);
      state = init(w, h);
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement || canvas);

    function loop() {
      t++;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (state) draw(ctx, w, h, t, state, isTest);
      animId = requestAnimationFrame(loop);
    }

    loop();
    return () => { cancelAnimationFrame(animId); ro.disconnect(); };
  }, [holiday]);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    />
  );
}
