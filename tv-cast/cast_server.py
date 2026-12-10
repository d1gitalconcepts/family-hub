#!/usr/bin/env python3
"""One-tap "put the hub on the TV" for phones on the home Wi-Fi.

Runs on the HTPC. Opening http://<htpc-ip>:8765/ in any browser casts the
hub's TV view to the Chromecast with catt, then shows a page with buttons to
cast again or stop. Save that address to your phone's home screen.

It only ever runs the two fixed catt commands below; nothing from the request
is passed to them. Standard library only, so nothing to install.

Settings come from environment variables (see tv-cast/README.md):
  HUB_URL       hub address, e.g. https://hub.example.com  (required)
  CATT_DEVICE   Chromecast name as `catt scan` shows it   (required)
  CATT_PATH     path to catt (default ~/.local/bin/catt)
  PORT          port to listen on (default 8765)
"""

import html
import os
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# Accept the address with or without "?tv=1" (or a trailing slash); the TV
# view's query is added below.
HUB_URL = os.environ.get("HUB_URL", "").split("?")[0].rstrip("/")
DEVICE = os.environ.get("CATT_DEVICE", "")
CATT = os.path.expanduser(os.environ.get("CATT_PATH", "~/.local/bin/catt"))
PORT = int(os.environ.get("PORT", "8765"))

if not HUB_URL or not DEVICE:
    sys.exit("Set HUB_URL and CATT_DEVICE (see tv-cast/README.md).")

TV_URL = f"{HUB_URL}/?tv=1"
COMMANDS = {
    "/cast": [CATT, "-d", DEVICE, "cast_site", TV_URL],
    "/stop": [CATT, "-d", DEVICE, "stop"],
}

# One catt at a time: a double tap shouldn't start two casts.
lock = threading.Lock()


def run(cmd):
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired) as err:
        return False, str(err)
    return out.returncode == 0, (out.stderr or out.stdout).strip()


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
  .status {{ font-size: 1.4rem; }}
  .detail {{ font-size: 0.85rem; opacity: 0.7; max-width: 30em; overflow-wrap: anywhere; }}
  a {{ display: block; width: min(320px, 100%); padding: 18px; border-radius: 14px;
       font-size: 1.2rem; font-weight: 600; text-decoration: none; color: #fff; background: #1a73e8; }}
  a.stop {{ background: #5f6368; }}
</style>
</head><body>
  <div class="status">{status}</div>
  {detail}
  <a href="/cast">📺 Cast hub to TV</a>
  <a class="stop" href="/stop">Stop casting</a>
</body></html>
"""


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/":
            path = "/cast"  # the home-screen link casts straight away
        if path not in COMMANDS:
            self.send_error(404)
            return

        if not lock.acquire(blocking=False):
            ok, detail, status = True, "", "Already working on it…"
        else:
            try:
                ok, detail = run(COMMANDS[path])
            finally:
                lock.release()
            if path == "/cast":
                status = "✅ The hub is on the TV" if ok else "⚠️ Couldn't cast"
            else:
                status = "⏹ Stopped" if ok else "⚠️ Couldn't stop"

        body = PAGE.format(
            status=status,
            detail=f'<div class="detail">{html.escape(detail)}</div>' if detail and not ok else "",
        ).encode()
        self.send_response(200 if ok else 500)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        sys.stderr.write(f"{self.address_string()} {fmt % args}\n")


if __name__ == "__main__":
    print(f"Casting {TV_URL} to '{DEVICE}' — open http://<this machine's IP>:{PORT}/", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
