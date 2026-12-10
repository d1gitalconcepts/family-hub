# One-tap cast to the TV

A tiny web server for the HTPC. Open `http://<htpc-ip>:8765/` on a phone on
the home Wi-Fi and it casts the hub's TV view (`?tv=1`) to the Chromecast with
`catt`. The page it shows has buttons to cast again or stop. Save the address
to your phone's home screen for a one-tap shortcut.

It only runs two fixed `catt` commands (cast and stop) and only standard-library
Python, so there's nothing to install beyond `catt` itself.

## Setup (on the HTPC)

1. **Get the code** (skip if the repo is already cloned there):
   ```bash
   git clone <repo-url> ~/family-hub
   ```
   The service file below assumes `~/family-hub`; adjust `ExecStart` if yours
   lives elsewhere.

2. **Try it by hand first:**
   ```bash
   HUB_URL=https://your-hub-url CATT_DEVICE="Living Room TV" python3 ~/family-hub/tv-cast/cast_server.py
   ```
   Use the device name exactly as `catt scan` prints it. Open
   `http://<htpc-ip>:8765/` on your phone — the hub should appear on the TV.
   Find the HTPC's IP with `hostname -I`. Stop it with Ctrl+C.

3. **Run it at boot** as a systemd user service:
   ```bash
   mkdir -p ~/.config/systemd/user
   cp ~/family-hub/tv-cast/hub-cast.service ~/.config/systemd/user/
   nano ~/.config/systemd/user/hub-cast.service   # set HUB_URL and CATT_DEVICE
   systemctl --user daemon-reload
   systemctl --user enable --now hub-cast
   sudo loginctl enable-linger "$USER"            # keep it running without a login
   ```
   Check on it with `systemctl --user status hub-cast` and
   `journalctl --user -u hub-cast -f`.

4. **Phone shortcut:** open `http://<htpc-ip>:8765/` in the phone's browser and
   use "Add to Home screen". Tapping it casts straight away.

## Notes

- Reserve the HTPC's IP in your router so the shortcut keeps working.
- If the firewall is on (`sudo ufw status`), allow the port on the home
  network: `sudo ufw allow from 192.168.0.0/16 to any port 8765 proto tcp`
  (adjust to your network's range).
- Optional settings: `CATT_PATH` (default `~/.local/bin/catt`) and `PORT`
  (default `8765`) — add more `Environment=` lines to the service.
- After `git pull` brings changes to `cast_server.py`, restart it with
  `systemctl --user restart hub-cast`.
