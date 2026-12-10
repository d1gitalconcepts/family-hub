// TV mode: a display-only layout for a screen across the room (cast with
// `catt cast_site https://<hub>/?tv=1`). It hides controls nobody can click,
// enlarges everything, and sizes the week so it fits without scrolling.
//
// The flag comes from the URL, so it survives the page's own reloads and
// never sticks to a phone or laptop that opens the plain address.

export const isTvMode = new URLSearchParams(window.location.search).get('tv') === '1';

const MAX_SCALE = 1.6;
const MIN_SCALE = 0.85;
const STEP      = 0.05;

// Picks the largest scale at which the week grid fits the screen. Everything
// in TV mode is sized from --tv-scale (see the html.tv rules in index.css),
// so trying a scale is just setting the variable and measuring.
function fitToScreen() {
  const body = document.querySelector('.sections-body');
  if (!body) return;
  const root = document.documentElement;
  const fits = () =>
    body.scrollHeight <= body.clientHeight + 1 && body.scrollWidth <= body.clientWidth + 1;

  let scale = MAX_SCALE;
  for (; scale > MIN_SCALE; scale -= STEP) {
    root.style.setProperty('--tv-scale', scale.toFixed(2));
    if (fits()) return;
  }
  root.style.setProperty('--tv-scale', MIN_SCALE.toFixed(2));
}

export function startTvMode() {
  if (!isTvMode) return;
  document.documentElement.classList.add('tv');

  let timer = null;
  const refit = () => {
    clearTimeout(timer);
    timer = setTimeout(fitToScreen, 300);
  };

  // Refit whenever the content changes (events or list items arrive) or the
  // screen size changes. Setting --tv-scale only touches <html>'s style
  // attribute, which isn't observed, so fitting can't retrigger itself.
  new MutationObserver(refit).observe(document.getElementById('root'), {
    childList: true, subtree: true, characterData: true,
  });
  window.addEventListener('resize', refit);
  document.fonts?.ready.then(refit);
}
