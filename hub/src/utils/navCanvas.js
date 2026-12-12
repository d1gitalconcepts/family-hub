// Helpers shared by the decorated-bar canvases (weather, twilight, holiday).

// Size a canvas to its parent. Scenes draw in CSS pixels (w x h); the
// backing store is k times larger so they stay sharp on high-DPI screens and
// on the TV, which scales the whole app up with a CSS transform (--tv-scale).
// Call ctx.setTransform(k, 0, 0, k, 0, 0) before drawing each frame.
export function fitCanvas(canvas) {
  const w = canvas.parentElement?.clientWidth  || canvas.offsetWidth  || 300;
  const h = canvas.parentElement?.clientHeight || canvas.offsetHeight || 48;
  const shown = canvas.getBoundingClientRect().width;
  const zoom  = shown > 0 ? shown / w : 1;
  const k = Math.min(4, Math.max(1, (window.devicePixelRatio || 1) * zoom));
  canvas.width  = Math.round(w * k);
  canvas.height = Math.round(h * k);
  return { w, h, k };
}

// Frame pacing: returns a function that, called once per frame, gives how
// many 60fps frames have passed since the last call. Scenes tuned in
// "per frame" steps multiply by it, so they move at the same speed on a
// 60Hz TV and a 120Hz laptop. Capped so a backgrounded tab doesn't jump.
export function framePacer() {
  let last = null;
  return () => {
    const now = performance.now();
    const f = last === null ? 1 : Math.min(6, (now - last) / (1000 / 60));
    last = now;
    return f;
  };
}

// A soft round glow in one colour ([r, g, b]), drawn once and then stamped
// with drawImage, which is far cheaper than shadowBlur on a TV stick. It
// fades to the same colour at zero alpha: fading to transparent black would
// leave a grey halo.
export function glowSprite([r, g, b], size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  const grad = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0,    `rgba(${r},${g},${b},0.95)`);
  grad.addColorStop(0.25, `rgba(${r},${g},${b},0.75)`);
  grad.addColorStop(1,    `rgba(${r},${g},${b},0)`);
  x.fillStyle = grad;
  x.fillRect(0, 0, size, size);
  return c;
}
