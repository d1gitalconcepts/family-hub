import { useEffect, useRef } from 'react';
import { fitCanvas, framePacer, glowSprite } from '../utils/navCanvas';
import { getMoonPhase, drawMoon, makeStars, drawStars } from '../utils/sky';

function makeFogLayers(w, h) {
  return Array.from({ length: 4 }, () => ({
    x:     Math.random() * w * 1.2 - w * 0.1,
    baseY: h * (0.2 + Math.random() * 0.6),
    r:     Math.max(w, h) * (0.55 + Math.random() * 0.55),
    dx:    (Math.random() < 0.5 ? 1 : -1) * (0.03 + Math.random() * 0.05),
    phase: Math.random() * Math.PI * 2,
    alpha: 0.045 + Math.random() * 0.035,
  }));
}

export default function TwilightNavCanvas() {
  const canvasRef = useRef(null);
  const phase = getMoonPhase();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let animId, t = 0, w = 0, h = 0, k = 1;
    const pace = framePacer();
    const starGlow = glowSprite([255, 255, 255], 32);
    let fogLayers = [], stars = [];

    function resize() {
      ({ w, h, k } = fitCanvas(canvas));
      fogLayers = makeFogLayers(w, h);
      stars     = makeStars(w, h);
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement || canvas);

    function draw() {
      const fr = pace();
      t += fr;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Slow violet fog wisps
      for (const f of fogLayers) {
        f.x += f.dx * fr;
        if (f.x > w + f.r) f.x = -f.r;
        if (f.x < -f.r)    f.x =  w + f.r;
        const fy = f.baseY + Math.sin(t * 0.004 + f.phase) * h * 0.18;
        const g = ctx.createRadialGradient(f.x, fy, 0, f.x, fy, f.r);
        g.addColorStop(0, `rgba(110,65,210,${f.alpha})`);
        g.addColorStop(1, 'rgba(80,40,180,0)');
        ctx.beginPath();
        ctx.arc(f.x, fy, f.r, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }

      // Twinkling stars
      drawStars(ctx, stars, t, starGlow);

      // Moon — right side of bar, vertically centered
      drawMoon(ctx, w * 0.84, h * 0.5, h * 0.28, phase);

      animId = requestAnimationFrame(draw);
    }

    draw();
    return () => { cancelAnimationFrame(animId); ro.disconnect(); };
  }, [phase]);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    />
  );
}
