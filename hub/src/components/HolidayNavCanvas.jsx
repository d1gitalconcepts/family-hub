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

function pumpkin(ctx, cx, cy, r) {
  const segs = [[-r * 0.38, r * 0.88, r * 0.62], [0, r, r * 0.78], [r * 0.38, r * 0.88, r * 0.62]];
  ctx.fillStyle = 'rgba(230,100,20,0.88)';
  for (const [dx, rx, ry] of segs) {
    ctx.beginPath(); ctx.ellipse(cx + dx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(60,100,30,0.9)';
  ctx.beginPath(); ctx.roundRect(cx - r * 0.08, cy - r - r * 0.18, r * 0.16, r * 0.22, 2); ctx.fill();
  ctx.fillStyle = 'rgba(30,15,5,0.85)';
  ctx.beginPath(); ctx.moveTo(cx - r*0.32, cy - r*0.18); ctx.lineTo(cx - r*0.16, cy - r*0.38); ctx.lineTo(cx - r*0.06, cy - r*0.18); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx + r*0.06, cy - r*0.18); ctx.lineTo(cx + r*0.22, cy - r*0.38); ctx.lineTo(cx + r*0.38, cy - r*0.18); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - r*0.35, cy + r*0.2); ctx.lineTo(cx - r*0.22, cy + r*0.38); ctx.lineTo(cx - r*0.08, cy + r*0.22); ctx.lineTo(cx + r*0.08, cy + r*0.38); ctx.lineTo(cx + r*0.22, cy + r*0.22); ctx.lineTo(cx + r*0.35, cy + r*0.38); ctx.lineTo(cx + r*0.42, cy + r*0.2); ctx.fill();
}

function ghost(ctx, cx, cy, r, alpha) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(240,240,255,0.92)';
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.2, r, Math.PI, 0); ctx.lineTo(cx + r, cy + r * 0.5);
  for (let i = 3; i >= 0; i--) {
    ctx.lineTo(cx + r - (2 * r / 3) * i, cy + r * 0.5 + (i % 2 === 0 ? r * 0.22 : -r * 0.22));
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(30,20,60,0.8)';
  ctx.beginPath(); ctx.arc(cx - r * 0.3, cy - r * 0.15, r * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.3, cy - r * 0.15, r * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function bat(ctx, cx, cy, r, flapPhase) {
  const flap = Math.sin(flapPhase) * 0.4;
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(25,10,45,0.85)';
  ctx.beginPath(); ctx.moveTo(0,0); ctx.bezierCurveTo(-r,-r*(0.5+flap),-r*2.2,-r*(0.2+flap),-r*2.5,r*0.2); ctx.bezierCurveTo(-r*1.8,r*0.1,-r*0.8,r*0.3,0,0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0,0); ctx.bezierCurveTo( r,-r*(0.5+flap), r*2.2,-r*(0.2+flap), r*2.5,r*0.2); ctx.bezierCurveTo( r*1.8,r*0.1, r*0.8,r*0.3,0,0); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0,0,r*0.5,r*0.65,0,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-r*0.2,-r*0.4); ctx.lineTo(-r*0.35,-r*0.75); ctx.lineTo(-r*0.05,-r*0.45); ctx.fill();
  ctx.beginPath(); ctx.moveTo( r*0.2,-r*0.4); ctx.lineTo( r*0.35,-r*0.75); ctx.lineTo( r*0.05,-r*0.45); ctx.fill();
  ctx.restore();
}

function turkey(ctx, cx, cy, r) {
  const fanColors = ['#c84000','#e06000','#c86000','#a03000','#e08000'];
  for (let i = 0; i < 5; i++) {
    const a = (i / 4) * Math.PI - Math.PI * 0.9;
    ctx.fillStyle = fanColors[i];
    ctx.beginPath(); ctx.ellipse(cx + Math.cos(a)*r*1.1, cy - r*0.4 + Math.sin(a)*r*1.1, r*0.35, r*0.8, a + Math.PI/2, 0, Math.PI*2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(80,45,20,0.92)';
  ctx.beginPath(); ctx.ellipse(cx, cy, r*0.8, r*0.65, 0, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r*0.65, cy - r*0.55, r*0.28, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = 'rgba(200,150,20,0.9)';
  ctx.beginPath(); ctx.moveTo(cx+r*0.88,cy-r*0.56); ctx.lineTo(cx+r*1.05,cy-r*0.48); ctx.lineTo(cx+r*0.88,cy-r*0.46); ctx.fill();
  ctx.fillStyle = 'rgba(200,30,30,0.9)';
  ctx.beginPath(); ctx.ellipse(cx+r*0.72, cy-r*0.38, r*0.08, r*0.18, 0.2, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,180,0.95)'; ctx.beginPath(); ctx.arc(cx+r*0.71,cy-r*0.58,r*0.07,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(cx+r*0.72,cy-r*0.58,r*0.04,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,100,20,0.85)'; ctx.lineWidth = r*0.1;
  ctx.beginPath(); ctx.moveTo(cx-r*0.15,cy+r*0.62); ctx.lineTo(cx-r*0.15,cy+r); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx+r*0.18,cy+r*0.62); ctx.lineTo(cx+r*0.18,cy+r); ctx.stroke();
}

function fireworkBurst(ctx, cx, cy, r, progress, hue) {
  const alpha = Math.max(0, 1 - progress * 1.2);
  const sparkLen = r * progress;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = `hsla(${hue},100%,65%,${alpha.toFixed(2)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(a)*sparkLen, cy+Math.sin(a)*sparkLen); ctx.stroke();
    if (progress > 0.3) {
      ctx.fillStyle = `hsla(${hue+30},100%,80%,${(alpha*0.6).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(cx+Math.cos(a)*sparkLen*0.7, cy+Math.sin(a)*sparkLen*0.7, 2, 0, Math.PI*2); ctx.fill();
    }
  }
  ctx.fillStyle = `hsla(${hue},100%,90%,${(alpha*0.8).toFixed(2)})`;
  ctx.beginPath(); ctx.arc(cx, cy, r*0.08*(1-progress), 0, Math.PI*2); ctx.fill();
}

function lawnmower(ctx, cx, cy, r) {
  ctx.fillStyle = 'rgba(30,30,30,0.88)';
  ctx.beginPath(); ctx.arc(cx-r*0.6, cy+r*0.45, r*0.28, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx+r*0.6, cy+r*0.45, r*0.28, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = 'rgba(160,160,160,0.8)';
  ctx.beginPath(); ctx.arc(cx-r*0.6, cy+r*0.45, r*0.14, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx+r*0.6, cy+r*0.45, r*0.14, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = 'rgba(180,30,30,0.88)';
  ctx.beginPath(); ctx.roundRect(cx-r*0.85, cy-r*0.1, r*1.7, r*0.6, r*0.12); ctx.fill();
  ctx.fillStyle = 'rgba(130,20,20,0.9)';
  ctx.beginPath(); ctx.roundRect(cx-r*0.5, cy-r*0.42, r, r*0.38, r*0.1); ctx.fill();
  ctx.strokeStyle = 'rgba(60,60,60,0.85)'; ctx.lineWidth = r*0.1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx+r*0.5,cy-r*0.35); ctx.lineTo(cx+r*0.85,cy-r*1.0); ctx.lineTo(cx+r*1.3,cy-r*1.0); ctx.stroke();
  ctx.strokeStyle = 'rgba(80,80,80,0.8)'; ctx.lineWidth = r*0.08;
  ctx.beginPath(); ctx.moveTo(cx-r*0.42,cy-r*0.38); ctx.lineTo(cx-r*0.42,cy-r*0.62); ctx.stroke();
}

function grill(ctx, cx, cy, r) {
  ctx.strokeStyle = 'rgba(60,60,60,0.8)'; ctx.lineWidth = r*0.1;
  ctx.beginPath(); ctx.moveTo(cx-r*0.5,cy+r*0.5); ctx.lineTo(cx-r*0.7,cy+r*1.1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx+r*0.5,cy+r*0.5); ctx.lineTo(cx+r*0.7,cy+r*1.1); ctx.stroke();
  ctx.fillStyle = 'rgba(30,30,30,0.88)';
  ctx.beginPath(); ctx.arc(cx,cy,r*0.7,0,Math.PI); ctx.lineTo(cx-r*0.7,cy); ctx.fill();
  ctx.beginPath(); ctx.arc(cx,cy,r*0.7,Math.PI,0); ctx.fill();
  ctx.fillStyle = 'rgba(100,100,100,0.8)';
  ctx.beginPath(); ctx.roundRect(cx-r*0.15,cy-r*0.8,r*0.3,r*0.15,4); ctx.fill();
}

function drawFlower(ctx, cx, cy, r, col) {
  ctx.fillStyle = col;
  for (let i = 0; i < 6; i++) {
    const a = (i/6)*Math.PI*2;
    ctx.beginPath(); ctx.ellipse(cx+Math.cos(a)*r*0.6, cy+Math.sin(a)*r*0.6, r*0.4, r*0.28, a, 0, Math.PI*2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,230,60,0.95)'; ctx.beginPath(); ctx.arc(cx,cy,r*0.32,0,Math.PI*2); ctx.fill();
}

function drawButterfly(ctx, cx, cy, r, flapPhase, hue) {
  const wa = Math.abs(Math.sin(flapPhase)*0.65+0.1);
  ctx.save(); ctx.translate(cx, cy);
  // Upper wings
  ctx.fillStyle=`hsla(${hue},82%,58%,0.87)`;
  ctx.beginPath(); ctx.ellipse(-r*wa*0.62,-r*0.1,r*wa*0.68,r*0.46,-0.22,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse( r*wa*0.62,-r*0.1,r*wa*0.68,r*0.46, 0.22,0,Math.PI*2); ctx.fill();
  // Lower wings
  ctx.fillStyle=`hsla(${hue+15},76%,54%,0.82)`;
  ctx.beginPath(); ctx.ellipse(-r*wa*0.52,r*0.22,r*wa*0.52,r*0.34, 0.28,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse( r*wa*0.52,r*0.22,r*wa*0.52,r*0.34,-0.28,0,Math.PI*2); ctx.fill();
  // Wing spots
  if (wa>0.18) {
    ctx.fillStyle=`hsla(${hue-30},55%,22%,0.55)`;
    for (const [dx,dy] of [[-wa*r*0.58,-r*0.04],[wa*r*0.58,-r*0.04],[-wa*r*0.38,r*0.14],[wa*r*0.38,r*0.14]]) {
      ctx.beginPath(); ctx.arc(dx,dy,r*0.1,0,Math.PI*2); ctx.fill();
    }
  }
  // Body
  ctx.fillStyle=`hsla(${hue+40},60%,18%,0.92)`;
  ctx.beginPath(); ctx.ellipse(0,0,r*0.1,r*0.5,0,0,Math.PI*2); ctx.fill();
  // Antennae
  ctx.strokeStyle=`hsla(${hue+40},50%,18%,0.7)`; ctx.lineWidth=r*0.04;
  ctx.beginPath(); ctx.moveTo(-r*0.06,-r*0.42); ctx.bezierCurveTo(-r*0.18,-r*0.62,-r*0.28,-r*0.76,-r*0.14,-r*0.88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo( r*0.06,-r*0.42); ctx.bezierCurveTo( r*0.18,-r*0.62, r*0.28,-r*0.76, r*0.14,-r*0.88); ctx.stroke();
  ctx.fillStyle=`hsla(${hue},72%,46%,0.82)`;
  ctx.beginPath(); ctx.arc(-r*0.14,-r*0.90,r*0.07,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc( r*0.14,-r*0.90,r*0.07,0,Math.PI*2); ctx.fill();
  ctx.restore();
}

function drawHummingbird(ctx, cx, cy, r, t) {
  ctx.save(); ctx.translate(cx, cy);
  // Blurry wings (3 overlapping semi-transparent ellipses per side)
  for (let j=0; j<3; j++) {
    const wAngle = Math.sin(t*0.45+j*0.4)*0.55;
    ctx.fillStyle='rgba(80,190,100,0.18)';
    ctx.save(); ctx.rotate(-wAngle);
    ctx.beginPath(); ctx.ellipse(-r*0.58,-r*0.08,r*0.72,r*0.22,-0.3,0,Math.PI*2); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.rotate(wAngle);
    ctx.beginPath(); ctx.ellipse( r*0.58,-r*0.08,r*0.72,r*0.22, 0.3,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
  // Body (iridescent green)
  ctx.fillStyle='rgba(35,175,75,0.92)';
  ctx.beginPath(); ctx.ellipse(0,0,r*0.26,r*0.55,0.12,0,Math.PI*2); ctx.fill();
  // Tail
  ctx.fillStyle='rgba(25,130,55,0.85)';
  ctx.beginPath(); ctx.moveTo(-r*0.14,r*0.5); ctx.lineTo(-r*0.24,r*0.88); ctx.lineTo(r*0.06,r*0.85); ctx.lineTo(r*0.1,r*0.5); ctx.closePath(); ctx.fill();
  // Ruby throat
  ctx.fillStyle='rgba(210,30,30,0.88)';
  ctx.beginPath(); ctx.ellipse(0,r*0.18,r*0.17,r*0.24,0,0,Math.PI*2); ctx.fill();
  // Head
  ctx.fillStyle='rgba(30,140,60,0.94)';
  ctx.beginPath(); ctx.arc(0,-r*0.42,r*0.22,0,Math.PI*2); ctx.fill();
  // Eye
  ctx.fillStyle='#111'; ctx.beginPath(); ctx.arc(r*0.1,-r*0.44,r*0.07,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(r*0.13,-r*0.46,r*0.03,0,Math.PI*2); ctx.fill();
  // Bill
  ctx.strokeStyle='rgba(35,45,18,0.88)'; ctx.lineWidth=r*0.07; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(r*0.07,-r*0.5); ctx.lineTo(r*0.38,-r*0.84); ctx.stroke();
  ctx.restore();
}

function drawPoppy(ctx, cx, cy, r) {
  ctx.fillStyle = 'rgba(210,35,35,0.88)';
  for (let i = 0; i < 4; i++) {
    const a = (i/4)*Math.PI*2;
    ctx.beginPath(); ctx.ellipse(cx+Math.cos(a)*r*0.45, cy+Math.sin(a)*r*0.45, r*0.52, r*0.38, a, 0, Math.PI*2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(20,20,20,0.88)'; ctx.beginPath(); ctx.arc(cx,cy,r*0.25,0,Math.PI*2); ctx.fill();
}

function drawFlag(ctx, cx, cy, fw, fh, wavePhase) {
  ctx.strokeStyle = 'rgba(120,100,60,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx,cy-fh*1.6); ctx.stroke();
  const sh = fh / 13;
  const redRows = new Set([0,2,4,6,8,10,12]);
  for (let i = 0; i < 13; i++) {
    const sy = cy - fh*1.58 + i*sh;
    ctx.fillStyle = redRows.has(i) ? 'rgba(180,25,25,0.88)' : 'rgba(240,240,240,0.88)';
    ctx.beginPath(); ctx.moveTo(cx, sy);
    for (let x = 0; x <= fw; x += 4) { const wy = Math.sin(x/fw*Math.PI*1.5+wavePhase)*sh*0.3; ctx.lineTo(cx+x, sy+wy); }
    for (let x = fw; x >= 0; x -= 4) { const wy = Math.sin(x/fw*Math.PI*1.5+wavePhase)*sh*0.3; ctx.lineTo(cx+x, sy+sh+wy); }
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(25,40,130,0.9)'; ctx.fillRect(cx, cy-fh*1.58, fw*0.4, sh*7);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let row = 0; row < 5; row++) for (let col = 0; col < (row%2===0?3:2); col++) {
    ctx.beginPath(); ctx.arc(cx+fw*0.06+col*fw*0.13+(row%2===0?0:fw*0.065), cy-fh*1.52+row*sh*1.2, 1.5, 0, Math.PI*2); ctx.fill();
  }
}

// ─── Halloween ────────────────────────────────────────────────────────────────

function initHalloween(w, h) {
  return {
    pumpkins: [
      { x: w*0.08, y: h*0.72, r: h*0.34, rock: 0,    rockDir:  1, speed: 0.002 },
      { x: w*0.18, y: h*0.78, r: h*0.26, rock: 0.3,  rockDir: -1, speed: 0.003 },
      { x: w*0.91, y: h*0.74, r: h*0.31, rock: -0.2, rockDir:  1, speed: 0.0025 },
    ],
    ghosts: [
      { x: w*0.42, baseY: h*0.42, r: h*0.28, dx: 0.18, phase: 0,   alpha: 0.88 },
      { x: w*0.72, baseY: h*0.38, r: h*0.22, dx: -0.14, phase: 1.8, alpha: 0.75 },
    ],
    bats: [
      { x: w*0.3,  y: h*0.35, r: h*0.10, dx:  0.9, flapPhase: 0.0 },
      { x: w*0.6,  y: h*0.25, r: h*0.08, dx: -0.7, flapPhase: 1.2 },
      { x: -h*0.3, y: h*0.40, r: h*0.09, dx:  0.6, flapPhase: 0.6 },
    ],
  };
}

function drawHalloween(ctx, w, h, t, s) {
  for (const b of s.bats) {
    b.x += b.dx; b.flapPhase += 0.12;
    if (b.x > w + h*0.3) b.x = -h*0.3;
    if (b.x < -h*0.3)    b.x =  w + h*0.3;
    bat(ctx, b.x, b.y, b.r, b.flapPhase);
  }
  for (const g of s.ghosts) {
    g.x += g.dx;
    if (g.x > w + g.r*2) g.x = -g.r*2;
    if (g.x < -g.r*2)    g.x =  w + g.r*2;
    ghost(ctx, g.x, g.baseY + Math.sin(t*0.022 + g.phase)*h*0.14, g.r, g.alpha);
  }
  for (const p of s.pumpkins) {
    p.rock += p.speed * p.rockDir;
    if (Math.abs(p.rock) > 0.18) p.rockDir *= -1;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rock);
    pumpkin(ctx, 0, 0, p.r);
    ctx.restore();
  }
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
  const trees = [w * 0.07, w * 0.93].map((x) => {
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
    ...left.map((p) => ({ ...p, x: w * 0.07 + p.dx * h })),
    ...right.map((p) => ({ ...p, x: w * 0.93 + p.dx * h })),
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
function makeShow() { return { rockets: [], sparks: [], flashes: [], next: 0 }; }
// `launch` false lets what's in the air finish without sending up more.
function stepShow(ctx, s, w, h, dt, time, launch) {
  const k = h / 48;
  if (launch && time > s.next) {
    s.next = time + rand(0.45, 1.1);
    s.rockets.push({ x: rand(w*0.08, w*0.92), y: h, ty: rand(h*0.22, h*0.55), v: rand(70, 100)*k, hue: NY_HUES[Math.floor(rand(0, NY_HUES.length))] });
  }
  ctx.lineCap = 'round';
  for (const r of s.rockets) {
    r.y -= r.v * dt;
    ctx.strokeStyle = `hsla(${r.hue},90%,60%,0.8)`; ctx.lineWidth = 1.2*Math.sqrt(k);
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x, r.y + 7*k); ctx.stroke();
    if (r.y <= r.ty) {
      r.done = true;
      s.flashes.push({ x: r.x, y: r.y, age: 0, hue: r.hue });
      const n = 54, hue2 = (r.hue + 40) % 360;
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI*2), inner = i % 3 === 0;
        const sp = (inner ? rand(14, 32) : rand(50, 66)) * k;
        s.sparks.push({ x: r.x, y: r.y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, hue: inner ? hue2 : r.hue, age: 0,
          life: rand(0.9, 1.4), trail: [] });
      }
    }
  }
  s.rockets = s.rockets.filter(r => !r.done);
  for (const f of s.flashes) {
    f.age += dt; const a = Math.max(0, 1 - f.age / 0.35), R = 22*k;
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
    g.addColorStop(0, `hsla(${f.hue},100%,75%,${a*0.7})`); g.addColorStop(1, `hsla(${f.hue},100%,60%,0)`);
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
    ctx.strokeStyle = `hsla(${p.hue},95%,55%,${a*0.55})`; ctx.lineWidth = 1.1*Math.sqrt(k);
    ctx.beginPath(); p.trail.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    ctx.fillStyle = `hsla(${p.hue},100%,60%,${a})`;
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

function initNewYears() {
  return { show: makeShow(), paper: null, last: null, time: 0 };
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
  const bx = w*(0.05 + prog*0.90), by = h*0.5;
  const now = new Date();
  const isMidnight = !isTest && now.getMonth()===0 && now.getDate()===1 && now.getHours()===0 && now.getMinutes()<10;

  // Cable from start to ball
  ctx.strokeStyle='rgba(140,130,110,0.50)'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(w*0.05,h*0.5); ctx.lineTo(bx,by); ctx.stroke();

  // Starting pole
  ctx.strokeStyle='rgba(130,120,100,0.65)'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(w*0.05,h*0.15); ctx.lineTo(w*0.05,h*0.85); ctx.stroke();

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
    for (const x of [w*0.08, w*0.92]) { glossHeart(c, x - 8*k, h*0.48, 13*k*beat, 350); glossHeart(c, x + 9*k, h*0.56, 11*k*beat, 335); }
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
  const lucky = [w*0.07, w*0.93];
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
  const hx = w*0.91;
  const eggs = [];
  for (let x = 30*k, i = 0; x < w - 20*k; x += rand(42,85)*k, i++) {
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

function initMothersDay(w, h) {
  const cols=['#f080c8','#e040a0','#c060d8','#f0a0e0','#d870c0'];
  return {
    flowers: Array.from({length:10},(_,i)=>({x:rand(0,w),baseY:rand(h*0.3,h*0.75),r:rand(h*0.12,h*0.22),col:cols[i%cols.length],phase:rand(0,Math.PI*2),sway:rand(0.008,0.018)})),
    butterflies: Array.from({length:4},()=>({x:rand(0,w),y:rand(0,h),dx:rand(-0.35,0.35),dy:rand(-0.2,0.2),r:h*0.14,phase:rand(0,Math.PI*2),hue:rand(260,340)})),
    hummingbirds: Array.from({length:2},()=>({
      x:rand(0,w), baseY:rand(h*0.2,h*0.75), r:h*0.2,
      dx:rand(-0.4,0.4), phase:rand(0,Math.PI*2), hue:rand(120,160),
    })),
  };
}

function drawMothersDay(ctx, w, h, t, s) {
  for (const f of s.flowers) drawFlower(ctx, f.x, f.baseY+Math.sin(t*f.sway+f.phase)*h*0.05, f.r, f.col);
  for (const b of s.butterflies) {
    b.x+=b.dx+Math.sin(t*0.02+b.phase)*0.3; b.y+=b.dy+Math.sin(t*0.028+b.phase+1)*0.2;
    if (b.x>w+b.r) b.x=-b.r; if (b.x<-b.r) b.x=w+b.r;
    if (b.y>h+b.r) b.y=-b.r; if (b.y<-b.r) b.y=h+b.r;
    drawButterfly(ctx,b.x,b.y,b.r,t*0.18+b.phase,b.hue);
  }
  for (const hb of s.hummingbirds) {
    hb.x += hb.dx + Math.sin(t*0.022+hb.phase)*0.4;
    const hy = hb.baseY + Math.sin(t*0.035+hb.phase)*h*0.08;
    if (hb.x>w+hb.r) hb.x=-hb.r; if (hb.x<-hb.r) hb.x=w+hb.r;
    drawHummingbird(ctx, hb.x, hy, hb.r, t);
  }
}

// ─── Memorial Day ─────────────────────────────────────────────────────────────

function initMemorialDay(w, h) {
  return {
    poppies: Array.from({length:12},()=>({x:rand(0,w),baseY:rand(h*0.35,h*0.8),r:rand(h*0.1,h*0.2),phase:rand(0,Math.PI*2)})),
    flags:[{x:w*0.12,phase:0},{x:w*0.88,phase:1.2}],
  };
}

function drawMemorialDay(ctx, w, h, t, s) {
  for (const p of s.poppies) drawPoppy(ctx, p.x, p.baseY+Math.sin(t*0.015+p.phase)*h*0.04, p.r);
  for (const f of s.flags) drawFlag(ctx, f.x, h*0.94, h*0.65, h*0.5, t*0.04+f.phase);
}

// ─── Father's Day ─────────────────────────────────────────────────────────────

function initFathersDay(w, h) {
  return { mower:{x:-h*0.8,dx:0.45}, smokePuffs:[], golfBall:{x:w*0.72} };
}

function drawFathersDay(ctx, w, h, t, s) {
  ctx.fillStyle='rgba(40,140,40,0.55)'; ctx.fillRect(0,h*0.88,w,h*0.12);
  grill(ctx, w*0.9, h*0.65, h*0.28);

  if (t%40===0) s.smokePuffs.push({x:w*0.9,y:h*0.35,r:h*0.06,alpha:0.45,vy:-0.3,vx:rand(-0.1,0.1)});
  s.smokePuffs = s.smokePuffs.filter(p=>p.alpha>0.02);
  for (const p of s.smokePuffs) {
    p.y+=p.vy; p.x+=p.vx; p.r+=0.18; p.alpha*=0.985;
    ctx.fillStyle=`rgba(160,155,150,${p.alpha.toFixed(2)})`; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill();
  }

  s.golfBall.x -= 0.12;
  if (s.golfBall.x < w*0.5) s.golfBall.x = w*0.72;
  ctx.fillStyle='rgba(245,245,245,0.95)'; ctx.beginPath(); ctx.arc(s.golfBall.x,h*0.9,h*0.06,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='rgba(180,180,180,0.4)';
  for (let i=0; i<6; i++) {
    const a=(i/6)*Math.PI*2+t*0.01;
    ctx.beginPath(); ctx.arc(s.golfBall.x+Math.cos(a)*h*0.04,h*0.9+Math.sin(a)*h*0.04,h*0.012,0,Math.PI*2); ctx.fill();
  }

  s.mower.x += s.mower.dx;
  if (s.mower.x > w+h*0.8) s.mower.x = -h*0.8;
  ctx.fillStyle='rgba(55,160,55,0.3)'; ctx.fillRect(0,h*0.88,s.mower.x,h*0.12);
  lawnmower(ctx, s.mower.x, h*0.88 - h*0.38*0.45, h*0.38);
}

// ─── Fourth of July ───────────────────────────────────────────────────────────

function initJuly4(w, h) {
  return {
    bursts: Array.from({length:5},(_,i)=>({
      x:rand(w*0.1,w*0.9), y:rand(h*0.15,h*0.75),
      startT:i*60, period:200+Math.floor(rand(0,80)), hue:[0,45,200,280,30][i],
    })),
    stars: Array.from({length:20},()=>({x:rand(0,w),y:rand(0,h),r:rand(1,2.5),alpha:rand(0.3,0.8),phase:rand(0,Math.PI*2)})),
  };
}

function drawJuly4(ctx, w, h, t, s) {
  for (const st of s.stars) {
    ctx.fillStyle=`rgba(255,255,255,${(st.alpha*(0.6+0.4*Math.sin(t*0.03+st.phase))).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(st.x,st.y,st.r,0,Math.PI*2); ctx.fill();
  }
  for (const b of s.bursts) {
    const phase=(t-b.startT+b.period*10)%b.period;
    if (phase/b.period<0.7) fireworkBurst(ctx,b.x,b.y,h*0.72,(phase/b.period)/0.7,b.hue);
  }
}

// ─── Thanksgiving ─────────────────────────────────────────────────────────────

function drawCornucopia(ctx, cx, cy, r) {
  // Horn body
  ctx.fillStyle='rgba(155,95,28,0.88)';
  ctx.beginPath();
  ctx.moveTo(cx-r,    cy-r*0.38);
  ctx.quadraticCurveTo(cx+r*0.15, cy-r*0.58, cx+r*0.88, cy-r*0.08);
  ctx.quadraticCurveTo(cx+r,      cy+r*0.05,  cx+r*0.88, cy+r*0.18);
  ctx.quadraticCurveTo(cx+r*0.5,  cy+r*0.28,  cx-r,      cy+r*0.22);
  ctx.closePath(); ctx.fill();
  // Horn shading
  ctx.fillStyle='rgba(110,68,18,0.35)';
  ctx.beginPath();
  ctx.moveTo(cx-r*0.5,cy-r*0.18); ctx.quadraticCurveTo(cx+r*0.4,cy-r*0.3,cx+r*0.88,cy-r*0.04);
  ctx.lineTo(cx+r*0.88,cy+r*0.04); ctx.quadraticCurveTo(cx+r*0.4,cy-r*0.1,cx-r*0.5,cy+r*0.04); ctx.closePath(); ctx.fill();
  // Fruits/veggies spilling out
  const items=[
    {dx:-r*0.62,dy:-r*0.28,r:r*0.24,col:'rgba(215,55,30,0.92)'},
    {dx:-r*0.32,dy:-r*0.42,r:r*0.2, col:'rgba(240,185,30,0.92)'},
    {dx:-r*0.85,dy:-r*0.05,r:r*0.22,col:'rgba(220,95,20,0.90)'},
    {dx:-r*0.52,dy: r*0.08,r:r*0.18,col:'rgba(70,155,40,0.88)'},
    {dx:-r*1.05,dy:-r*0.18,r:r*0.16,col:'rgba(195,145,25,0.90)'},
  ];
  for (const it of items) { ctx.fillStyle=it.col; ctx.beginPath(); ctx.arc(cx+it.dx,cy+it.dy,it.r,0,Math.PI*2); ctx.fill(); }
}

function drawPilgrimHat(ctx, cx, cy, r) {
  const brimW=r*1.3, brimH=r*0.22;
  ctx.fillStyle='rgba(14,11,11,0.93)';
  ctx.beginPath(); ctx.ellipse(cx,cy,brimW,brimH,0,0,Math.PI*2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx-r*0.68,cy); ctx.lineTo(cx-r*0.60,cy-r*1.8); ctx.lineTo(cx+r*0.60,cy-r*1.8); ctx.lineTo(cx+r*0.68,cy); ctx.closePath(); ctx.fill();
  // White band
  ctx.fillStyle='rgba(232,225,210,0.92)';
  ctx.fillRect(cx-r*0.66,cy-r*0.36,r*1.32,r*0.27);
  // Buckle
  ctx.fillStyle='rgba(195,165,38,0.90)'; ctx.fillRect(cx-r*0.2,cy-r*0.32,r*0.4,r*0.19);
  ctx.fillStyle='rgba(28,22,22,0.92)';   ctx.fillRect(cx-r*0.11,cy-r*0.28,r*0.22,r*0.11);
}

function initThanksgiving(w, h) {
  const cols=['#c84000','#e06010','#d04000','#c07010','#a03000'];
  return {
    leaves: Array.from({length:20},()=>({
      x:rand(0,w), y:rand(-h,h), vx:rand(-0.5,0.5), vy:rand(0.3,0.8),
      r:rand(h*0.06,h*0.14), col:cols[Math.floor(rand(0,cols.length))],
      rot:rand(0,Math.PI*2), spin:rand(-0.02,0.02), alpha:rand(0.6,0.9),
    })),
    turkeys:[{x:-h*0.8,dx:0.38},{x:w*0.55,dx:0.28}],
    cornucopia: { x: w*0.15, y: h*0.6 },
    pilgrimHat: { x: w*0.88, y: h*0.55 },
  };
}

function drawThanksgiving(ctx, w, h, t, s) {
  drawCornucopia(ctx, s.cornucopia.x, s.cornucopia.y, h*0.38);
  drawPilgrimHat(ctx, s.pilgrimHat.x, s.pilgrimHat.y, h*0.28);
  for (const l of s.leaves) {
    l.x+=l.vx+Math.sin(t*0.015+l.x)*0.25; l.y+=l.vy; l.rot+=l.spin;
    if (l.y>h+l.r) { l.y=-l.r; l.x=rand(0,w); }
    ctx.save(); ctx.translate(l.x,l.y); ctx.rotate(l.rot); ctx.globalAlpha=l.alpha;
    ctx.fillStyle=l.col; ctx.beginPath(); ctx.ellipse(0,0,l.r,l.r*0.6,0,0,Math.PI*2); ctx.fill(); ctx.restore();
  }
  ctx.globalAlpha=1;
  for (const tk of s.turkeys) {
    tk.x+=tk.dx; if (tk.x>w+h*0.8) tk.x=-h*0.8;
    turkey(ctx, tk.x, h*0.72+Math.sin(t*0.06+tk.x*0.01)*h*0.04, h*0.32);
  }
}

// ─── Masters ──────────────────────────────────────────────────────────────────

// Y-coordinate of the rolling fairway at a given x fraction
function mastersGroundY(xFrac, h) {
  return h * 0.62 + Math.sin(xFrac * Math.PI * 3 + 1.8) * h * 0.065
               + Math.sin(xFrac * Math.PI * 6 + 2.1) * h * 0.028;
}

function drawAzaleaBloom(ctx, cx, cy, r) {
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(218,25,110,0.84)' : 'rgba(235,52,128,0.80)';
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a)*r*0.44, cy + Math.sin(a)*r*0.44, r*0.54, r*0.34, a, 0, Math.PI*2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,218,42,0.95)';
  ctx.beginPath(); ctx.arc(cx, cy, r*0.28, 0, Math.PI*2); ctx.fill();
}

function drawAugustaPine(ctx, cx, groundY, treeH) {
  const trunkH = treeH * 0.62;
  const trunkW = Math.max(treeH * 0.026, 1.5);
  const crownW = treeH * 0.27;
  const crownH = treeH * 0.44;
  const crownTop = groundY - treeH;
  const crownBot = groundY - trunkH + crownH * 0.12;
  const crownCy  = (crownTop + crownBot) / 2;

  // Tapered trunk with gradient
  const tg = ctx.createLinearGradient(cx - trunkW, 0, cx + trunkW, 0);
  tg.addColorStop(0, 'rgba(48,28,10,0.88)');
  tg.addColorStop(0.45, 'rgba(70,46,20,0.82)');
  tg.addColorStop(1, 'rgba(48,28,10,0.88)');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(cx - trunkW * 1.15, groundY);
  ctx.lineTo(cx - trunkW * 0.80, groundY - trunkH);
  ctx.lineTo(cx + trunkW * 0.80, groundY - trunkH);
  ctx.lineTo(cx + trunkW * 1.15, groundY);
  ctx.fill();

  // Short branch stubs along trunk (longleaf pine style — bare trunk, sparse branches)
  ctx.strokeStyle = 'rgba(42,24,8,0.55)';
  ctx.lineWidth = Math.max(trunkW * 0.45, 0.8); ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const by = groundY - trunkH * (0.38 + i * 0.17);
    const bl = crownW * (0.16 - i * 0.02);
    const side = i % 2 === 0 ? 1 : -1;
    ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx + side * bl, by + bl * 0.35); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx - side * bl * 0.60, by + bl * 0.28); ctx.stroke();
  }

  // Crown — 3 layers for depth
  // Back/shadow layer (widest, darkest)
  ctx.fillStyle = 'rgba(8,40,8,0.90)';
  ctx.beginPath();
  ctx.moveTo(cx, crownTop - crownH * 0.04);
  ctx.bezierCurveTo(cx+crownW*1.12, crownTop+crownH*0.22, cx+crownW*0.94, crownBot+crownH*0.08, cx, crownBot+crownH*0.12);
  ctx.bezierCurveTo(cx-crownW*0.94, crownBot+crownH*0.08, cx-crownW*1.12, crownTop+crownH*0.22, cx, crownTop-crownH*0.04);
  ctx.fill();

  // Main crown (mid-green)
  ctx.fillStyle = 'rgba(16,58,14,0.86)';
  ctx.beginPath();
  ctx.moveTo(cx, crownTop);
  ctx.bezierCurveTo(cx+crownW*0.90, crownTop+crownH*0.25, cx+crownW*0.76, crownBot, cx, crownBot+crownH*0.08);
  ctx.bezierCurveTo(cx-crownW*0.76, crownBot, cx-crownW*0.90, crownTop+crownH*0.25, cx, crownTop);
  ctx.fill();

  // Highlight layer (lightest, upper-center)
  ctx.fillStyle = 'rgba(26,74,20,0.60)';
  ctx.beginPath();
  ctx.moveTo(cx, crownTop + crownH * 0.09);
  ctx.bezierCurveTo(cx+crownW*0.50, crownTop+crownH*0.34, cx+crownW*0.40, crownBot-crownH*0.06, cx, crownBot-crownH*0.02);
  ctx.bezierCurveTo(cx-crownW*0.40, crownBot-crownH*0.06, cx-crownW*0.50, crownTop+crownH*0.34, cx, crownTop+crownH*0.09);
  ctx.fill();

  // Wispy needle clumps extending past crown edge
  ctx.strokeStyle = 'rgba(12,50,12,0.52)';
  ctx.lineWidth = Math.max(crownW * 0.040, 0.8); ctx.lineCap = 'round';
  const wisps = [[-1, 0.15], [1, 0.18], [-1, 0.48], [1, 0.44], [-1, 0.72], [1, 0.70]];
  for (const [side, vpos] of wisps) {
    const wy = crownTop + crownH * vpos;
    const wx = cx + side * crownW * (0.80 + Math.abs(vpos - 0.45) * 0.25);
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + side * crownW * 0.22, wy + crownH * 0.06);
    ctx.stroke();
  }
}

function drawPuttingGreen(ctx, cx, gY, w, h) {
  const rX = w * 0.062, rY = h * 0.028;
  const g = ctx.createRadialGradient(cx, gY, rX * 0.1, cx, gY, rX);
  g.addColorStop(0, 'rgba(46,160,40,0.88)');
  g.addColorStop(0.7, 'rgba(34,128,28,0.80)');
  g.addColorStop(1, 'rgba(22,96,18,0.40)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(cx, gY, rX, rY, 0, 0, Math.PI * 2); ctx.fill();
  // Subtle fringe edge
  ctx.strokeStyle = 'rgba(20,80,16,0.30)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(cx, gY, rX, rY, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawSandBunker(ctx, cx, cy, w, h) {
  const rX = w * 0.038, rY = h * 0.018;
  // Sand fill — kidney-ish via slight x-skew
  const sg = ctx.createRadialGradient(cx, cy, rX * 0.05, cx + rX * 0.2, cy - rY * 0.3, rX);
  sg.addColorStop(0, 'rgba(240,224,170,0.95)');
  sg.addColorStop(0.6, 'rgba(210,190,130,0.88)');
  sg.addColorStop(1, 'rgba(180,158,100,0.50)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.ellipse(cx, cy, rX, rY, -0.25, 0, Math.PI * 2); ctx.fill();
  // Thin lip shadow
  ctx.strokeStyle = 'rgba(100,80,30,0.28)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(cx, cy, rX, rY, -0.25, 0, Math.PI * 2); ctx.stroke();
}

function drawMastersFlag(ctx, cx, groundY, h, t) {
  // poleH sized so the flag tip sits ~12% from canvas top regardless of groundY
  const poleH = groundY - h * 0.12;

  // Hole cup
  ctx.fillStyle = 'rgba(8,6,6,0.72)';
  ctx.beginPath(); ctx.ellipse(cx, groundY, Math.max(poleH*0.06,3), Math.max(poleH*0.025,1.5), 0, 0, Math.PI*2); ctx.fill();

  // Pole (white, like Augusta)
  ctx.strokeStyle = 'rgba(240,240,238,0.94)';
  ctx.lineWidth = Math.max(poleH * 0.022, 1.5); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, groundY - 1); ctx.lineTo(cx, groundY - poleH); ctx.stroke();

  // Waving red flag
  const fw = poleH * 0.38, fh = poleH * 0.26, wp = t * 0.042;
  ctx.fillStyle = 'rgba(200,28,28,0.94)';
  ctx.beginPath();
  ctx.moveTo(cx, groundY - poleH);
  ctx.quadraticCurveTo(
    cx + fw*0.55, groundY - poleH + fh*0.44 + Math.sin(wp)*fh*0.22,
    cx + fw,      groundY - poleH + fh      + Math.sin(wp*1.3+0.4)*fh*0.18
  );
  ctx.lineTo(cx, groundY - poleH + fh);
  ctx.closePath(); ctx.fill();
}

function drawStoneBridge(ctx, cx, creekY, bw, h) {
  // Segmental arch bridge — lower half extends below canvas bottom.
  // Visible: road deck + parapet walls, stonework spandrel, and the arch curve.
  // Arch span ties directly to bw so proportions hold at any width.

  const roadY    = creekY - h * 0.20;   // road surface above creek
  const sH       = Math.max(h * 0.052, 3);
  const wallH    = Math.max(h * 0.060, 3.5);
  const copH     = Math.max(h * 0.016, 1.2);
  const vW       = Math.max(h * 0.054, 2.8);
  const topY     = roadY - wallH - copH;  // top of parapet coping
  const bL       = cx - bw * 0.5;
  const bR       = cx + bw * 0.5;

  // Arch geometry: place spring points below canvas so only the top of the arch is visible.
  // archR solved from: chord = 2*halfSpan, rise = springY - apexY.
  const halfSpan = bw * 0.43;            // clear half-span of arch opening
  const apexY    = creekY + h * 0.01;   // arch top sits just inside bridge body at creek level
  const springY  = h + 6;               // spring points below canvas
  const d        = springY - apexY;
  const archR    = (d * d + halfSpan * halfSpan) / (2 * d);
  const archCy   = apexY + archR;       // circle centre (well below canvas)
  const startA   = Math.atan2(springY - archCy, -halfSpan);  // left spring angle
  const endA     = Math.atan2(springY - archCy,  halfSpan);  // right spring angle

  const sB = 'rgba(168,160,148,0.94)';
  const sM = 'rgba(148,140,128,0.92)';
  const sD = 'rgba(112,104,92,0.93)';
  const sL = 'rgba(190,184,172,0.88)';
  const sJ = 'rgba(65,55,42,0.30)';
  const cols = [sB, sM, sL, sM, sD, sB, sM];

  const course = (x1, x2, y, col, row) => {
    if (x2 - x1 < 1) return;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.rect(x1, y, x2 - x1, sH); ctx.fill();
    ctx.strokeStyle = sJ; ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
    const jW = sH * 2.5, off = (row % 2) * jW * 0.5;
    for (let jx = x1 + off; jx < x2; jx += jW) {
      ctx.beginPath(); ctx.moveTo(jx, y); ctx.lineTo(jx, y + sH); ctx.stroke();
    }
  };

  // 1. Solid stone fill from parapet top to below canvas
  ctx.fillStyle = sM;
  ctx.beginPath(); ctx.rect(bL, topY, bw, h + 8 - topY); ctx.fill();

  // 2. Stone courses across full bridge width
  let row = 0;
  for (let y = topY; y < h + 8; y += sH, row++) {
    course(bL, bR, y, cols[row % cols.length], row);
  }

  // 3. Arch opening — dark interior
  ctx.fillStyle = 'rgba(10,15,6,0.90)';
  ctx.beginPath();
  ctx.moveTo(cx - halfSpan, springY);
  ctx.arc(cx, archCy, archR, startA, endA, false);  // upper arc: upper-left → apex → upper-right
  ctx.lineTo(cx + halfSpan, h + 8);
  ctx.lineTo(cx - halfSpan, h + 8);
  ctx.closePath(); ctx.fill();

  // 4. Water shimmer visible at canvas bottom through arch
  const wHalf = halfSpan * 0.78;
  ctx.fillStyle = 'rgba(48,128,192,0.38)';
  ctx.beginPath();
  ctx.moveTo(cx - wHalf, h - 4);
  for (let x = cx - wHalf; x <= cx + wHalf; x += 4) ctx.lineTo(x, h - 4 + Math.sin((x - cx) * 0.10) * 2);
  ctx.lineTo(cx + wHalf, h + 8); ctx.lineTo(cx - wHalf, h + 8);
  ctx.closePath(); ctx.fill();

  // 5. Voussoir arch ring (thick stroke centred on archR)
  ctx.strokeStyle = sD; ctx.lineWidth = vW; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.arc(cx, archCy, archR, startA, endA, false); ctx.stroke();

  // 6. Radial voussoir joint lines
  const sweep = endA - startA;   // positive: startA (upper-left) → endA (upper-right) clockwise
  ctx.strokeStyle = sJ; ctx.lineWidth = 0.9;
  for (let i = 1; i < 11; i++) {
    const a = startA + (i / 11) * sweep;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (archR - vW * 0.40), archCy + Math.sin(a) * (archR - vW * 0.40));
    ctx.lineTo(cx + Math.cos(a) * (archR + vW * 0.62), archCy + Math.sin(a) * (archR + vW * 0.62));
    ctx.stroke();
  }

  // 7. Crown highlight on keystone zone
  const midA = (startA + endA) / 2;
  ctx.strokeStyle = 'rgba(196,188,174,0.38)'; ctx.lineWidth = vW * 0.20;
  ctx.beginPath(); ctx.arc(cx, archCy, archR + vW * 0.12, midA - sweep * 0.28, midA + sweep * 0.28, false); ctx.stroke();

  // 8. Parapet wall courses (full width) + coping capstones
  let pr = 0;
  for (let y = topY + copH; y < roadY; y += sH, pr++) {
    course(bL, bR, y, cols[(pr + 4) % cols.length], pr + 20);
  }
  ctx.fillStyle = sL;
  ctx.beginPath(); ctx.rect(bL - 1.5, topY, bw + 3, copH); ctx.fill();
  ctx.strokeStyle = sJ; ctx.lineWidth = 0.75;
  ctx.beginPath(); ctx.moveTo(bL - 1.5, topY);        ctx.lineTo(bR + 1.5, topY);        ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bL - 1.5, topY + copH); ctx.lineTo(bR + 1.5, topY + copH); ctx.stroke();
  for (let jx = bL; jx < bR; jx += sH * 2.2) {
    ctx.beginPath(); ctx.moveTo(jx, topY); ctx.lineTo(jx, topY + copH); ctx.stroke();
  }

  // 9. Road crown
  const crownPeak = h * 0.020;
  ctx.fillStyle = sL;
  ctx.beginPath();
  ctx.moveTo(bL, roadY);
  ctx.quadraticCurveTo(cx, roadY - crownPeak, bR, roadY);
  ctx.lineTo(bR, roadY + sH * 0.4);
  ctx.quadraticCurveTo(cx, roadY + sH * 0.4 - crownPeak, bL, roadY + sH * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = sJ; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(bL, roadY); ctx.quadraticCurveTo(cx, roadY - crownPeak, bR, roadY); ctx.stroke();
}

function initMasters(w, h) {
  // Dense clusters with tight spacing (~0.03–0.05 apart within cluster)
  // Gaps around bridge centre (0.31) and flagstick (0.40)
  const treeData = [
    // Cluster A — far left (4 trees)
    { xFrac: 0.01, hFrac: 0.56 }, { xFrac: 0.05, hFrac: 0.48 },
    { xFrac: 0.09, hFrac: 0.54 }, { xFrac: 0.13, hFrac: 0.50 },
    // Cluster B — left (3 trees)
    { xFrac: 0.18, hFrac: 0.52 }, { xFrac: 0.22, hFrac: 0.46 }, { xFrac: 0.26, hFrac: 0.55 },
    // [bridge at 0.31, gap ~0.28–0.35]
    // Cluster C — just right of bridge (3 trees)
    { xFrac: 0.37, hFrac: 0.50 }, { xFrac: 0.41, hFrac: 0.54 }, { xFrac: 0.45, hFrac: 0.47 },
    // [flagstick at 0.40 — trees cluster around it, flag reads through]
    // Cluster D — centre-right (4 trees)
    { xFrac: 0.51, hFrac: 0.53 }, { xFrac: 0.55, hFrac: 0.46 },
    { xFrac: 0.59, hFrac: 0.55 }, { xFrac: 0.63, hFrac: 0.49 },
    // Cluster E — right (3 trees)
    { xFrac: 0.68, hFrac: 0.52 }, { xFrac: 0.72, hFrac: 0.57 }, { xFrac: 0.76, hFrac: 0.47 },
    // Cluster F — right (3 trees)
    { xFrac: 0.81, hFrac: 0.54 }, { xFrac: 0.85, hFrac: 0.50 }, { xFrac: 0.89, hFrac: 0.56 },
    // Cluster G — far right (4 trees)
    { xFrac: 0.93, hFrac: 0.48 }, { xFrac: 0.96, hFrac: 0.54 },
    { xFrac: 0.99, hFrac: 0.51 }, { xFrac: 1.02, hFrac: 0.57 },
  ];

  const azaleaSeeds = [
    { xFrac: 0.07, rFrac: 0.30, phase: 0.0 },
    { xFrac: 0.28, rFrac: 0.25, phase: 1.5 },
    { xFrac: 0.52, rFrac: 0.32, phase: 2.8 },
    { xFrac: 0.76, rFrac: 0.26, phase: 0.9 },
    { xFrac: 0.93, rFrac: 0.28, phase: 3.2 },
  ];

  // Phyllotaxis (golden angle) spiral for natural-looking bloom placement
  const azaleas = azaleaSeeds.map((az) => ({
    ...az,
    blooms: Array.from({ length: 18 }, (_, i) => ({
      r:     Math.sqrt((i + 0.5) / 18) * 0.88,
      theta: i * 2.3998 + az.phase,
    })),
  }));

  const petals = Array.from({ length: 24 }, (_, i) => ({
    x:    (i * 139.4) % w,
    y:    ((i * 107) % (h * 2)) - h * 0.5,
    vx:   ((i % 7) - 3) * 0.16,
    vy:   0.24 + (i % 8) * 0.065,
    rot:  (i * 59) % (Math.PI * 2),
    rotV: ((i % 5) - 2) * 0.030,
    r:    2.4 + (i % 5) * 0.7,
    pink: i % 4 !== 0,
    alpha: 0.50 + (i % 6) * 0.08,
  }));

  return { trees: treeData, azaleas, petals, ballTimer: 0, ballActive: false, ballStartT: 0, ballTotalF: 215, ballFromLeft: true };
}

function drawMasters(ctx, w, h, t, s, isTest) {
  const T = isTest ? t * 2.5 : t;

  // ── rolling fairway — back layer ──
  ctx.fillStyle = 'rgba(38,98,28,0.52)';
  ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 5) {
    ctx.lineTo(x, h*0.42 + Math.sin(x/w*Math.PI*2.5+0.8)*h*0.10 + Math.sin(x/w*Math.PI*5+1.5)*h*0.04);
  }
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();

  // ── rolling fairway — front layer ──
  const fg = ctx.createLinearGradient(0, h*0.58, 0, h);
  fg.addColorStop(0, 'rgba(30,126,26,0.70)');
  fg.addColorStop(1, 'rgba(14,80,14,0.84)');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 5) ctx.lineTo(x, mastersGroundY(x/w, h));
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();

  // ── Rae's Creek ──
  ctx.strokeStyle = 'rgba(62,144,208,0.28)';
  ctx.lineWidth = h * 0.030; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.moveTo(0, h * 0.775);
  for (let x = 0; x <= w; x += 6) ctx.lineTo(x, h*0.775 + Math.sin(x*0.022 + T*0.010)*h*0.015);
  ctx.stroke();

  // ── stone bridge over creek ──
  drawStoneBridge(ctx, w * 0.31, h * 0.775, w * 0.24, h);

  // ── putting green + sand bunker near hole ──
  const greenGY = mastersGroundY(0.40, h);
  drawPuttingGreen(ctx, w * 0.40, greenGY, w, h);
  drawSandBunker(ctx, w * 0.345, greenGY + h * 0.008, w, h);

  // ── pine trees ──
  for (const tr of s.trees) drawAugustaPine(ctx, tr.xFrac*w, mastersGroundY(tr.xFrac, h), h*tr.hFrac);

  // ── azalea bushes ──
  for (const az of s.azaleas) {
    const bx = az.xFrac * w;
    const br = h * az.rFrac;
    const gY = mastersGroundY(az.xFrac, h);
    const cy = gY - br * 0.48;
    const sway = Math.sin(T * 0.011 + az.phase) * 0.04;

    // Foliage base
    ctx.fillStyle = 'rgba(18,72,14,0.86)';
    ctx.beginPath(); ctx.arc(bx, cy, br, 0, Math.PI*2); ctx.fill();

    // Blooms (only on upper portion)
    for (const bl of az.blooms) {
      const bx2 = bx + Math.cos(bl.theta + sway) * bl.r * br;
      const by2 = cy + Math.sin(bl.theta + sway) * bl.r * br;
      if (by2 < gY - br * 0.05) drawAzaleaBloom(ctx, bx2, by2, br * 0.17);
    }
  }

  // ── flagstick — positioned on a clearing between trees ──
  const flagGY = mastersGroundY(0.40, h);
  drawMastersFlag(ctx, w * 0.40, flagGY, h, T);

  // ── golf ball: arc → roll on green → drop into cup ──
  // Phase 0–0.50: aerial arc from edge, landing near hole
  // Phase 0.50–0.80: roll along green toward cup (easeOut)
  // Phase 0.80–1.00: shrink into cup
  s.ballTimer++;
  if (s.ballTimer >= (isTest ? 240 : 700) && !s.ballActive) {
    s.ballActive = true; s.ballStartT = t; s.ballFromLeft = !s.ballFromLeft;
  }
  if (s.ballActive) {
    const prog = (t - s.ballStartT) / s.ballTotalF;
    if (prog >= 1) { s.ballActive = false; s.ballTimer = 0; }
    else {
      const holeX = w * 0.40;
      const holeY = mastersGroundY(0.40, h);
      // Landing spot just short of hole
      const landX = s.ballFromLeft ? holeX - w * 0.06 : holeX + w * 0.06;
      const landY = mastersGroundY(landX / w, h);

      let bx, by, br;

      if (prog < 0.50) {
        // Aerial phase
        const p = prog / 0.50;
        const fromX = s.ballFromLeft ? w * 0.04 : w * 0.96;
        bx = fromX + (landX - fromX) * p;
        const apex = h * 0.07;
        by = landY - (landY - apex) * Math.sin(p * Math.PI);
        br = h * 0.038;

        // Shadow
        const sA = 0.08 * (1 - Math.sin(p * Math.PI) * 0.65);
        ctx.fillStyle = `rgba(0,0,0,${sA.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(bx, mastersGroundY(bx / w, h) + br * 0.2, br * (0.35 + Math.sin(p * Math.PI) * 0.55), br * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (prog < 0.80) {
        // Roll phase — easeOut toward cup
        const p = (prog - 0.50) / 0.30;
        const ease = 1 - (1 - p) * (1 - p);
        bx = landX + (holeX - landX) * ease;
        by = mastersGroundY(bx / w, h) - h * 0.012;
        br = h * 0.038;

        // Rolling shadow
        ctx.fillStyle = 'rgba(0,0,0,0.10)';
        ctx.beginPath();
        ctx.ellipse(bx, by + br * 0.9, br * 0.9, br * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Drop phase — shrink into cup
        const p = (prog - 0.80) / 0.20;
        bx = holeX;
        by = holeY - h * 0.012 * (1 - p);
        br = h * 0.038 * (1 - p);
      }

      if (br > 0.5) {
        // Ball
        const bg = ctx.createRadialGradient(bx - br * 0.30, by - br * 0.30, br * 0.04, bx, by, br);
        bg.addColorStop(0, 'rgba(255,255,255,0.98)');
        bg.addColorStop(0.55, 'rgba(238,238,238,0.95)');
        bg.addColorStop(1, 'rgba(198,198,198,0.90)');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();

        // Dimples
        ctx.fillStyle = 'rgba(170,170,170,0.42)';
        for (let i = 0; i < 5; i++) {
          const da = (i / 5) * Math.PI * 2 + T * 0.07;
          ctx.beginPath(); ctx.arc(bx + Math.cos(da) * br * 0.48, by + Math.sin(da) * br * 0.48, br * 0.14, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  // ── falling azalea & dogwood petals ──
  for (const p of s.petals) {
    p.x += p.vx + Math.sin(T*0.015 + p.x*0.003) * 0.20;
    p.y += p.vy; p.rot += p.rotV;
    if (p.y > h+8) { p.y = -8; p.x = Math.random()*w; }
    if (p.x > w+8) p.x = -8; if (p.x < -8) p.x = w+8;
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = p.pink ? 'rgba(220,30,108,0.82)' : 'rgba(248,236,248,0.80)';
    ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r*1.80, 0, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ─── component ────────────────────────────────────────────────────────────────

const DRAW_MAP = {
  masters:      { init: initMasters,      draw: drawMasters },
  halloween:    { init: initHalloween,    draw: drawHalloween },
  christmas:    { init: initChristmas,    draw: drawChristmas },
  newyears:     { init: initNewYears,     draw: drawNewYears },
  valentines:   timedScene(valArrow),
  stpatricks:   timedScene(patMeadow),
  easter:       timedScene(easterScene),
  mothersday:   { init: initMothersDay,   draw: drawMothersDay },
  memorialday:  { init: initMemorialDay,  draw: drawMemorialDay },
  fathersday:   { init: initFathersDay,   draw: drawFathersDay },
  july4:        { init: initJuly4,        draw: drawJuly4 },
  thanksgiving: { init: initThanksgiving, draw: drawThanksgiving },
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
