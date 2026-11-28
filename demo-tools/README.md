# Demo recording tools

These scripts produced `../demo.mp4`, a real screen recording of the production build in `../dist/`.

- `serve.py`: serves `dist/` on 127.0.0.1:4173.
- `rec.py`: Playwright (Python) drives headless Chromium at 1280×720 with video recording on. It clicks through the real UI (Bo3 Fearless series, three drafts, summary) and injects a caption bar and a pointer as page overlays. The overlays are not part of the app.
- `ddproxy.py`: sandbox-only workaround. The recording sandbox's Chromium could not authenticate to its egress proxy, so requests to `ddragon.leagueoflegends.com` were fetched with Python and handed back to the page unchanged. On a normal machine you can drop `ddproxy.install(...)`.
- `encode.sh`: trims the loading frames, encodes H.264 (CRF 20, yuv420p, faststart), and mixes in a quiet generated sine-pad tone.

Paths in the scripts point to the sandbox (`/workspace/work/...`). Adjust them before running elsewhere.

Run order: `npm run build`, then `python3 demo-tools/rec.py`, then `bash demo-tools/encode.sh`.
