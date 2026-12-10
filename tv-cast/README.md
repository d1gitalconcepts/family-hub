# One-tap cast to the TV

A tiny web server for the HTPC. Open `http://<htpc-ip>:8765/` on a phone on
the home Wi-Fi for a page with a TV dropdown and Cast / Stop buttons that cast
the hub's TV view (`?tv=1`) with `catt`. Opening the page does nothing by
itself; the dropdown starts on the TV that phone picked last. For a shortcut
that casts straight away, use `http://<htpc-ip>:8765/cast?device=Deck+TV`
(spaces as `+`, name exactly as in `CATT_DEVICES`).

It only runs `catt` cast/stop for the TVs you list (anything else in a request
is ignored) and uses only standard-library Python, so there's nothing to
install beyond `catt` itself.

## Setup (on the HTPC)

1. **Get the code** (skip if the repo is already cloned there):
   ```bash
   git clone <repo-url> ~/family-hub
   ```
   The service file below assumes `~/family-hub`; adjust `ExecStart` if yours
   lives elsewhere.

2. **Try it by hand first:**
   ```bash
   HUB_URL=https://your-hub-url CATT_DEVICES="Deck TV, Living Room TV" python3 ~/family-hub/tv-cast/cast_server.py
   ```
   List the TVs separated by commas, each exactly as `catt scan` prints it. Open
   `http://<htpc-ip>:8765/` on your phone and press Cast — the hub should
   appear on the TV.
   Find the HTPC's IP with `hostname -I`. Stop it with Ctrl+C.

3. **Run it at boot** as a systemd user service:
   ```bash
   mkdir -p ~/.config/systemd/user
   cp ~/family-hub/tv-cast/hub-cast.service ~/.config/systemd/user/
   nano ~/.config/systemd/user/hub-cast.service   # set HUB_URL and CATT_DEVICES
   systemctl --user daemon-reload
   systemctl --user enable --now hub-cast
   sudo loginctl enable-linger "$USER"            # keep it running without a login
   ```
   Check on it with `systemctl --user status hub-cast` and
   `journalctl --user -u hub-cast -f`.

4. **Phone shortcut:** open `http://<htpc-ip>:8765/` in the phone's browser and
   use "Add to Home screen". For a one-tap cast to a specific TV, save
   `http://<htpc-ip>:8765/cast?device=Deck+TV` instead.

## TVs with no keyboard

Create a separate family member in the hub (Settings → admin) for the TV, with
its own long password and the fewest permissions, then add its password to the
service file:

```
Environment=HUB_TV_PASSWORD=the-tv-account-password
```

The cast server adds it to the address after `#login=`. That part is never sent
to the web server; the hub (in TV mode only) signs in with it and removes it
from the address straight away. The phone never sees it. A TV that's already
signed in stays signed in as whoever it is. The service file holds the
password, so keep it readable only by you: `chmod 600 ~/.config/systemd/user/hub-cast.service`.

## Notes

- Reserve the HTPC's IP in your router so the shortcut keeps working.
- If the firewall is on (`sudo ufw status`), allow the port on the home
  network: `sudo ufw allow from 192.168.0.0/16 to any port 8765 proto tcp`
  (adjust to your network's range).
- Optional settings: `CATT_PATH` (default `~/.local/bin/catt`) and `PORT`
  (default `8765`) — add more `Environment=` lines to the service.
- To add or remove a TV, edit `CATT_DEVICES` in the service file, then
  `systemctl --user daemon-reload && systemctl --user restart hub-cast`.
- After `git pull` brings changes to `cast_server.py`, restart it with
  `systemctl --user restart hub-cast`.
