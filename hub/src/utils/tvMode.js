// TV mode: a display-only view for a screen across the room (cast with
// `catt cast_site https://<hub>/?tv=1`). Instead of the week grid it rotates
// through big, single-topic screens (TvRotator), configured in Settings → TV.
//
// The flag comes from the URL, so it survives the page's own reloads and
// never sticks to a phone or laptop that opens the plain address.

export const isTvMode = new URLSearchParams(window.location.search).get('tv') === '1';

// Every TV screen is designed on a fixed 1280x720 canvas, which is then
// scaled to fill whatever the TV reports (cast receivers report anything
// from ~960x540 up). Text therefore takes up the same share of the screen on
// every TV, and screens show less rather than shrink when content grows.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

function applyScale() {
  const scale = Math.min(window.innerWidth / CANVAS_W, window.innerHeight / CANVAS_H);
  document.documentElement.style.setProperty('--tv-scale', scale.toFixed(4));
}

export function startTvMode() {
  if (!isTvMode) return;
  document.documentElement.classList.add('tv');
  applyScale();
  window.addEventListener('resize', applyScale);
}
