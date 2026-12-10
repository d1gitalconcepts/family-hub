#!/usr/bin/env python3
"""One-tap "put the hub on the TV" for phones on the home Wi-Fi.

Runs on the HTPC. Opening http://<htpc-ip>:8765/ in any browser shows a page
with a TV dropdown and Cast / Stop buttons; nothing happens until a button is
pressed. Save that address to your phone's home screen.

The dropdown starts on the TV this browser picked last (remembered in a
cookie), or the first TV in the list. /cast?device=Deck+TV casts straight
away, for a per-TV shortcut. Only TVs named in CATT_DEVICES can be
used; anything else in the request is ignored. Standard library only, so
nothing to install.

Settings come from environment variables (see tv-cast/README.md):
  HUB_URL       hub address, e.g. https://hub.example.com           (required)
  CATT_DEVICES  comma-separated Chromecast names as `catt scan` shows
                them, e.g. "Deck TV, Living Room TV"                (required;
                CATT_DEVICE with a single name also works)
  HUB_TV_PASSWORD  password of the hub's TV account (optional). Added to
                the cast address after "#" so TVs with no keyboard sign in
                by themselves; it never reaches the phone.
  CATT_PATH     path to catt (default ~/.local/bin/catt)
  PORT          port to listen on (default 8765)
"""

import html
import os
import subprocess
import sys
import threading
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote, unquote, urlencode, urlsplit

# Accept the address with or without "?tv=1" (or a trailing slash); the TV
# view's query is added below.
HUB_URL = os.environ.get("HUB_URL", "").split("?")[0].rstrip("/")
DEVICES = [d.strip() for d in os.environ.get("CATT_DEVICES", os.environ.get("CATT_DEVICE", "")).split(",") if d.strip()]
CATT = os.path.expanduser(os.environ.get("CATT_PATH", "~/.local/bin/catt"))
PORT = int(os.environ.get("PORT", "8765"))

if not HUB_URL or not DEVICES:
    sys.exit("Set HUB_URL and CATT_DEVICES (see tv-cast/README.md).")

TV_URL = f"{HUB_URL}/?tv=1"
TV_PASSWORD = os.environ.get("HUB_TV_PASSWORD", "")
# The hub signs in from "#login=…" (never sent to the web server) and then
# removes it from the address.
CAST_URL = TV_URL + (f"#{urlencode({'login': TV_PASSWORD})}" if TV_PASSWORD else "")
COOKIE = "tv_device"


def command(action, device):
    if action == "cast":
        return [CATT, "-d", device, "cast_site", CAST_URL]
    return [CATT, "-d", device, "stop"]


# One catt at a time: a double tap shouldn't start two casts.
lock = threading.Lock()


def run(cmd):
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired) as err:
        return False, str(err).replace(TV_PASSWORD, "…") if TV_PASSWORD else str(err)
    detail = (out.stderr or out.stdout).strip()
    if TV_PASSWORD:
        detail = detail.replace(quote(TV_PASSWORD), "…").replace(TV_PASSWORD, "…")
    return out.returncode == 0, detail


PAGE = """<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hub → TV</title>
<style>
  :root {{ color-scheme: light dark; }}
  body {{ font-family: system-ui, sans-serif; margin: 0; min-height: 100vh;
         display: flex; flex-direction: column; align-items: center; justify-content: center;
         gap: 18px; padding: 24px; box-sizing: border-box; text-align: center; }}
  form {{ display: flex; flex-direction: column; gap: 14px; width: min(320px, 100%); }}
  .status {{ font-size: 1.4rem; }}
  .detail {{ font-size: 0.85rem; opacity: 0.7; max-width: 30em; overflow-wrap: anywhere; }}
  select, button {{ font: inherit; font-size: 1.15rem; padding: 16px; border-radius: 14px; }}
  select {{ border: 1px solid #888; background: transparent; }}
  button {{ border: 0; font-weight: 600; color: #fff; background: #1a73e8; cursor: pointer; }}
  button.stop {{ background: #5f6368; }}
</style>
</head><body>
  <div class="status">{status}</div>
  {detail}
  <form method="get" action="/cast">
    <select name="device" aria-label="TV">{options}</select>
    <button type="submit">📺 Cast hub to TV</button>
    <button type="submit" class="stop" formaction="/stop">Stop casting</button>
  </form>
</body></html>
"""


class Handler(BaseHTTPRequestHandler):
    def remembered_device(self):
        cookie = SimpleCookie(self.headers.get("Cookie", ""))
        name = unquote(cookie[COOKIE].value) if COOKIE in cookie else None
        return name if name in DEVICES else None

    def do_GET(self):
        url = urlsplit(self.path)
        action = {"/": None, "/cast": "cast", "/stop": "stop"}.get(url.path, "404")
        if action == "404":
            self.send_error(404)
            return

        # Requested TV if it's on the list, else this browser's last pick,
        # else the first TV.
        requested = parse_qs(url.query).get("device", [None])[0]
        device = requested if requested in DEVICES else (self.remembered_device() or DEVICES[0])

        if action is None:
            # Just the page: opening it must never turn a TV on.
            ok, detail, status = True, "", "Pick a TV"
        elif not lock.acquire(blocking=False):
            ok, detail, status = True, "", "Already working on it…"
        else:
            try:
                ok, detail = run(command(action, device))
            finally:
                lock.release()
            if action == "cast":
                status = f"✅ The hub is on {html.escape(device)}" if ok else f"⚠️ Couldn't cast to {html.escape(device)}"
            else:
                status = f"⏹ Stopped {html.escape(device)}" if ok else f"⚠️ Couldn't stop {html.escape(device)}"

        options = "".join(
            f'<option value="{html.escape(d)}"{" selected" if d == device else ""}>{html.escape(d)}</option>'
            for d in DEVICES
        )
        body = PAGE.format(
            status=status,
            detail=f'<div class="detail">{html.escape(detail)}</div>' if detail and not ok else "",
            options=options,
        ).encode()
        self.send_response(200 if ok else 500)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Set-Cookie", f"{COOKIE}={quote(device)}; Max-Age=31536000; Path=/; SameSite=Lax")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        sys.stderr.write(f"{self.address_string()} {fmt % args}\n")


if __name__ == "__main__":
    login = " (with TV sign-in)" if TV_PASSWORD else ""
    print(f"Casting {TV_URL}{login} to {', '.join(DEVICES)} — open http://<this machine's IP>:{PORT}/", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
