# Egg Mama

[Play Egg Mama on GitHub Pages](https://benlambm.github.io/egg-mama-astra/).

Open **Egg Mama.html** in a modern browser to play the complete game offline. The file includes the 13 landscape paintings, game code, Meadow story captions and synthesized soundtrack. Keeping it at the same file path and using the same browser gives it the best chance of retaining its checkpoint. Private browsing and browser storage settings can affect saves.

Mama rolls forward on her own. Tap, swipe up, or press Space to jump. Swipe sideways or hold the arrow keys to steer. A golden egg hatches a duckling, and a duckling can save Mama from a fall. Flags save the journey. The summit beacon opens a fresh circuit with the flock and totals carried forward.

Meadow takes about 42 seconds at the default roll. Mama tells you what happened as you gather the first eggs. Frogs hop, horn beetles charge, and kingfishers dive. Raised banks, moving ferries and elevated egg trails give you a choice of crossings. Later chapters keep their original lengths. A clean circuit is about 56 minutes.

During playtesting, choose **Trail journal** from the title or pause menu, then **Play** beside any of the 13 landscapes. Practice starts at the chapter entrance with an empty flock. Its retry checkpoints last for that session. Return to **Main title → Continue journey** to pick up your regular save. Choose **How to play** for controls. Press P to pause and M to toggle sound.

## Web edition

Every push to `main` triggers GitHub Actions to refresh the offline cache version and publish `docs/` to GitHub Pages. Serve that directory locally to test the installable web edition. On HTTPS or localhost, a service worker caches the web edition for offline play. A previous-release checkpoint migrates when both editions use the same browser origin.

```sh
python3 -m http.server 8764 --bind 127.0.0.1 --directory docs
```

Open [the local game](http://127.0.0.1:8764/). Local files, localhost and a public website have separate browser storage.

## Development

The source uses native JavaScript modules, Canvas and Web Audio. Run these from the project folder.

```sh
node --test
FULL=1 node --test
python3 tools/package.py
```

The full test runs a planner using the player’s jump and steering gestures through every checkpoint stretch on two generated circuits. The packaging command refreshes the service worker’s cache version and rebuilds the standalone file. It needs only Python 3.

The landscape paintings, chapter text, art helpers and simulation come from the Egg Mama project. The continuous route generator, illustrated actors, scene renderer, interface, soundtrack and browser integration were built for this edition.

## Project files

All paths below are relative to this project folder.

| Location | Files |
| --- | --- |
| Project root | `Egg Mama.html`, `README.md` |
| `docs/` | `index.html`, `style.css`, `manifest.webmanifest`, `sw.js`, `.nojekyll` |
| `.github/workflows/` | `pages.yml` |
| `docs/icons/` | `icon-192.png`, `icon-512.png` |
| `docs/assets/` | `meadow.webp`, `clover-mill.webp`, `reedwater.webp`, `orchard.webp`, `amber-quarry.webp`, `fogwood.webp`, `canyon.webp`, `glass-coast.webp`, `lantern-caverns.webp`, `frostline.webp`, `ridge.webp`, `dawnbridge.webp`, `beacon-summit.webp` |
| `docs/js/` | `art-actors.mjs`, `art-terrain.mjs`, `artkit.mjs`, `audio.mjs`, `chapters.mjs`, `input.mjs`, `levelgen.mjs`, `main.mjs`, `music.mjs`, `render.mjs`, `rng.mjs`, `save.mjs`, `sim.mjs`, `tuning.mjs`, `ui.mjs` |
| `tests/` | `journey.test.mjs`, `sim.test.mjs` |
| `tools/` | `package.py` |
