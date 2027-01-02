# OPERATION PRISM · AtlasForge Game

**Version 1.0.4 — fictional coastal exploration update.** A fictional three-dimensional
world and arcade exploration game using original AtlasForge 3D visual models.

- [Play in your browser](https://atlasforge-game.codebox-lab.workers.dev/)
- [Windows 1.0.4 download](https://github.com/aliahmadiannight77-lgtm/atlasforge-game/releases/tag/v1.0.4)
- [Android 1.0.2 (latest signed APK)](https://github.com/aliahmadiannight77-lgtm/atlasforge-game/releases/tag/v1.0.2). Android 1.0.4 has not been published; the original signing key is required for compatible updates.
- [Visual asset library and documentation](https://atlasforge-3d.codebox-lab.workers.dev/)

## Features
- First-person exploration with city, forests, mountains, a suspension bridge,
  large bay, two harbors, a fictional airfield exhibit and underground art gallery.
- Continuous bridge ramps, connected streets, road curbs and traffic signs, mixed woodland, walkable public waterfront and a scenic road tunnel.
- North Prism seaside district, animated ocean swell, and pedestrian/car recovery after immersion.
- Fictional scenic rides aboard visual ship exhibits: E interaction, M movement toggle, low rear chase camera, independent full orbit, zoom and return marker. Decorative wake fades when motion stops.
- Three additional static museum display pavilions with original AtlasForge Dune, Arden and Boreal artwork.
- Civilian pedestrians, decorative vehicle traffic, weather and a 36-minute automatic time-of-day cycle,
  procedural environmental sounds, minimap, local progress and accessibility/UI settings.
- Optional fictional arcade missions, independent from exploration.
- Local save data; in-app update checks and user-approved updates from verified
  release artifacts. Android installation prompts are handled by the OS.
- Military-themed assets are visual exhibits; scenic movement is purely fictional, with no real weapon
  control, targeting, launch-system or operational military simulation.

## Controls
WASD or arrow keys to move, Shift to run, click to enable mouse look, Esc to release the mouse; touch drag on mobile. Press E near the gallery entrance or a scenic ride to enter or exit.
Select a region from the exploration menu. Change the weather, audio and
graphics in Settings, or pause the scene for a screenshot.

## Platforms
- **Web:** HTML, CSS, JavaScript and WebGL. Served from `arcade/` on Cloudflare.
- **Windows:** installable 64-bit standalone Electron desktop application with a local bundled WebGL world, Start menu and desktop shortcuts, Apps uninstall entry, dedicated game profile and verified update installer. No external browser, console window or remote gameplay server required. The installer is unsigned; the operating system may show a publisher warning. See [desktop build notes](desktop/README.md).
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
