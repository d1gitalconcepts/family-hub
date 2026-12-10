// Reloads the page when a new build has been deployed.
//
// A page left open (the TV, a pinned tab) otherwise keeps running whatever
// code it loaded until someone refreshes it. Each build's entry script has a
// content hash in its name (/assets/index-<hash>.js), so fetching index.html
// and comparing that name against the running one tells us a deploy happened.
//
// To avoid yanking the page out from under someone mid-edit, a visible page
// only reloads once nobody has touched it for a while and no text field has
// focus. A hidden page reloads straight away.

const CHECK_EVERY_MS = 10 * 60_000;
const IDLE_BEFORE_RELOAD_MS = 5 * 60_000;
const ENTRY_RE = /\/assets\/index-[\w-]+\.js/;

function runningEntry() {
  for (const s of document.querySelectorAll('script[type="module"][src]')) {
    const m = new URL(s.src, location.href).pathname.match(ENTRY_RE);
    if (m) return m[0];
  }
  return null;
}

async function deployedEntry() {
  const res = await fetch('/', { cache: 'no-store' });
  if (!res.ok) return null;
  return (await res.text()).match(ENTRY_RE)?.[0] ?? null;
}

export function startAutoUpdate() {
  const current = runningEntry();
  if (!current) return; // dev server, or an unexpected build layout

  let lastActivity = Date.now();
  let updateReady = false;
  const markActive = () => { lastActivity = Date.now(); };
  for (const evt of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    window.addEventListener(evt, markActive, { passive: true });
  }

  function isEditing() {
    const el = document.activeElement;
    return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
  }

  function maybeReload() {
    if (!updateReady) return;
    const hidden = document.visibilityState === 'hidden';
    const idle = Date.now() - lastActivity > IDLE_BEFORE_RELOAD_MS;
    if (hidden || (idle && !isEditing())) location.reload();
  }

  async function check() {
    if (updateReady) return maybeReload();
    try {
      const deployed = await deployedEntry();
      if (deployed && deployed !== current) updateReady = true;
    } catch {
      // Offline or the host hiccuped — try again next round.
    }
    maybeReload();
  }

  setInterval(check, CHECK_EVERY_MS);
  // Re-checking every minute once an update is waiting lets it land soon after
  // the page goes idle, without re-fetching index.html each time.
  setInterval(() => updateReady && maybeReload(), 60_000);
  document.addEventListener('visibilitychange', check);
}
