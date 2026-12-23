# BUZZ OFF CAKE – Playgama package

Ready-to-publish build of the game for [Playgama](https://playgama.com) using **Playgama Bridge SDK v2** (`@playgama/bridge`).

| File / folder | What it is |
| --- | --- |
| `buzz-off-cake-playgama.zip` | **Upload this** (index.html is at the zip root, 3.4 MB) |
| `build/` | The same files, unzipped (for local testing: serve the folder with any static server) |
| `build.mjs` | Rebuilds `build/` + the zip from `src/`: `node platforms/playgama/build.mjs` |
| `playgama-bridge-config.json` | Bridge config (ad placements). Copied next to `index.html` by the build |
| `poster/` | Store artwork: `19201080.png` (landscape), `10801920.png` (portrait), `8008001.png` (square) |

Needs `npm i -D @playgama/bridge` once (it is only used by the build script; the game itself loads the bundled `playgama-bridge.js`).

## What the Playgama build does (the mandatory Bridge checklist)

1. **Initialisation first** – `src/main.tsx` awaits `platformBridge.init()` (`bridge.initialize()`, 7 s safety timeout so the game still starts offline) before React renders.
2. **Language** – `bridge.platform.language` is read after init and set on `<html lang>` (the UI is English).
3. **Saves through Bridge storage** – in this build progress and the tutorial flag go through `bridge.storage` (loaded into memory at boot, written back debounced). `localStorage` is never touched.
4. **Pause + audio events** – `PAUSE_STATE_CHANGED` pauses the stage, `AUDIO_STATE_CHANGED` (and the initial `isAudioEnabled`) mutes the game; ads, tab switches and system pauses all go through these two handlers.
5. **`game_ready`** is sent when the first frame of the title scene is on screen. `level_started`, `level_completed`, `level_failed`, `level_paused` and `level_resumed` are sent too.
6. **Interstitials** only at natural pauses: when leaving the result screen (next stage / retry / home). Never during gameplay or the tutorial; Bridge's `minimumDelayBetweenInterstitial` (60 s) paces them.
7. **Rewarded ad = "DOUBLE YOUR COINS"** – an animated gold button on the result screen. Coins are granted **only** when the rewarded state is `rewarded` (closing the ad early gives nothing). The button is hidden if the platform reports rewarded ads as unsupported.

Single-file inlining is disabled for this build (multi-file output with relative paths), audio files are loaded relatively (`audio/...`), no CDN or external request is made (`playgama-bridge.js` is bundled locally).

## Publishing

1. Playgama Developer Console → *Add game* → upload `buzz-off-cake-playgama.zip`.
2. Orientation: both (landscape recommended on desktop). Fullscreen canvas, touch + mouse supported.
3. Upload the three posters from `poster/`.
4. Test with the Bridge DevTools / "Test" mode, then submit for moderation.
