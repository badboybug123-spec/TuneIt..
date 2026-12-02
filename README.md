# Tuneingit

A free, installable mobile-first music studio web app (PWA). It runs in modern mobile and desktop browsers and can be added to the iPhone or Android home screen.

## Included
- Responsive dark/neon studio UI
- 16-step drum sequencer with kick, snare, hi-hat and clap lanes
- Locally synthesized drum sounds using Web Audio
- Tempo controls and simple waveform synth notes
- Offline lyric starter tool with editable output
- Local project saving and JSON backup export
- PWA manifest and service worker for offline use

## Run locally
You can open `index.html` directly for most features, but the install prompt and offline cache require a local web server.

With Python installed:
```bash
python -m http.server 8000
```
Then visit `http://localhost:8000`.

Or use any static file host.

## Free public preview using GitHub Pages
1. Open this repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, select the default branch and `/ (root)`, then Save.
3. Wait for GitHub Pages to publish. Your public preview URL will appear in Pages settings.

## Install on a phone
- Android: open the published site in Chrome, menu → Install app / Add to Home screen.
- iPhone: open the published site in Safari, Share → Add to Home Screen.

## Honest limitations
This is a functional first release, not a full DAW. It generates simple drum sounds and synth tones in the browser and saves projects locally on the current device/browser. The lyric starter uses local templates; it is not connected to a generative AI model. Multi-track audio recording, cloud accounts/sync, MP3/WAV export, and full AI music generation are not included and need additional implementation and/or external services. No API keys or paid services are required for the included features.