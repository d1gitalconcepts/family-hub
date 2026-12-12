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
