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

// Sign-in for TVs with no keyboard: the cast server opens
// `/?tv=1#login=<password>` for a dedicated TV account. The part after "#" is
// never sent to the server, and it's taken out of the address as soon as the
// page loads so it isn't left visible or saved. Only honored in TV mode, so a
// normal hub link can't be used to sign someone in.
const tvLoginPassword = (() => {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  if (!hash.has('login')) return null;
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return isTvMode ? hash.get('login') : null;
})();

// Returns the #login= password once; later calls get null.
let tvLoginTaken = false;
export function takeTvLoginPassword() {
  if (tvLoginTaken) return null;
  tvLoginTaken = true;
  return tvLoginPassword;
}
