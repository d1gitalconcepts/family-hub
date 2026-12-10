// TV mode: a display-only layout for a screen across the room (cast with
// `catt cast_site https://<hub>/?tv=1`). It hides controls nobody can click,
// and scales the whole page so the full week fits without scrolling.
//
// The flag comes from the URL, so it survives the page's own reloads and
// never sticks to a phone or laptop that opens the plain address.

export const isTvMode = new URLSearchParams(window.location.search).get('tv') === '1';

// Cast receivers report a small viewport (about 960x540 on a 1080p TV), too
// narrow for the week's fixed minimum column and sidebar widths. So instead of
// resizing text, the page is laid out at 1/scale of the screen size and then
// scaled by `scale` to fill it exactly (html.tv #root in index.css). Below 1
// that gives the layout more room; above 1 it enlarges everything on a TV
// that reports its full resolution.
const MAX_SCALE = 1.6;
const MIN_SCALE = 0.45;

// Finds the largest scale at which the week grid fits without scrolling.
// Transforms don't affect layout measurements, so each try is just setting
// the variable and comparing scroll vs client size.
function fitToScreen() {
  const body = document.querySelector('.sections-body');
  if (!body) return;
  const root = document.documentElement;
  const fitsAt = (scale) => {
    root.style.setProperty('--tv-scale', scale.toFixed(3));
    return body.scrollHeight <= body.clientHeight + 1 && body.scrollWidth <= body.clientWidth + 1;
  };

  if (fitsAt(MAX_SCALE)) return;
  let lo = MIN_SCALE, hi = MAX_SCALE; // invariant: hi doesn't fit
  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) / 2;
    if (fitsAt(mid)) lo = mid; else hi = mid;
  }
  fitsAt(lo);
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
