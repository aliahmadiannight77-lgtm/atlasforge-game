# OPERATION PRISM · AtlasForge Game

**Version 1.0.0 — first public preview.** A fictional three-dimensional
world and arcade exploration game using original AtlasForge 3D visual models.

- [Play in your browser](https://atlasforge-game.codebox-lab.workers.dev/)
- [Windows and Android downloads](https://github.com/aliahmadiannight77-lgtm/atlasforge-game/releases)
- [Visual asset library and documentation](https://atlasforge-3d.codebox-lab.workers.dev/)

## Features
- First-person exploration with city, forests, mountains, a suspension bridge,
  large bay, two harbors, a fictional airfield exhibit and underground art gallery.
- Civilian pedestrians, decorative vehicle traffic, weather and time-of-day,
  procedural environmental sounds, minimap, local progress and accessibility/UI settings.
- Optional fictional arcade missions, independent from exploration.
- Local save data; in-app update checks and user-approved updates from verified
  release artifacts. Android installation prompts are handled by the OS.
- All military-themed assets are stylized static exhibits; no real weapon
  control, targeting, launch-system or operational military simulation.

## Controls
WASD or arrow keys to move, Shift to run, mouse/touch drag to look.
Select a region from the exploration menu. Change the weather, audio and
graphics in Settings, or pause the scene for a screenshot.

## Platforms
- **Web:** HTML, CSS, JavaScript and WebGL. Served from `arcade/` on Cloudflare.
- **Windows:** local Go executable with embedded WebGL game and dedicated
  browser profile. No remote gameplay server required.
- **Android:** Kotlin native app host with hardware-accelerated WebView
  rendering the same bundled WebGL game. Native Android installation
  confirmation is required for APK upgrades.

## Develop
Run a local static server from the repository, then open `/arcade/`.
For example: `python -m http.server 8080`.
Run `npm test` to verify the original arcade rules and bundled visual
asset checksums. Production deployment: `npm run deploy`.

## Attribution
Original artwork by AtlasForge 3D, CC BY 4.0. Model-level license and SHA-256
metadata are in `arcade/assets.json`, `arcade/scenery.json`,
`arcade/base-assets.json` and `arcade/exhibit-assets.json`. See
[asset credits](arcade/ART-CREDITS.md). Three.js is MIT licensed.
