# Prism exploration

Run `npm test` for game rules, assets, the bridge, islands, vehicles and saved positions. Serve `arcade/` over HTTP. The Windows and Android hosts bundle that same directory. Keep asset paths and version 1 storage keys stable.

## Modules

- `game.js` assembles the scene and platform hooks. `rendering.js` applies the low, balanced and high presets. Balanced remains the stored name for medium. BC1 grain has a canvas fallback.
- `explorer.js` owns pedestrian input and state. `collision.js` indexes static solids. Surface queries return a world-space height or null. Pass the full surface to fleet movement, including the bridge profile.
- `fleet.js` adapts models to the ride interface. `movement.js` advances arcade poses in seconds. `ride-camera.js` interpolates views. E boards or exits, M starts or parks, V switches views, R resets and T selects overhead. Drag to orbit. Touch buttons use the same handlers. Stop on open ground to land.
- `bay.js` returns the gate fraction and leaf angle. `landscape.js` applies opposite rotations at fixed hinges. `coast.js` follows the active boat with the water plane. Only the atlas marker is clamped. The return ring is for disembarking.
- `woodland.js` controls distance detail and wind. `vapor.js` batches decorative plumes. Weather supplies daylight and rain. Audio starts after a gesture.
- `explore-save.js` validates storage. `explore-ui.js` manages settings and map markers. During a ride save the last pedestrian position. The hosts and update verifier remain unchanged.

## Release checks

Test both directions on the bridge and tunnel, both vehicles in each yard, blocked landing recovery, camera and touch controls, mobile landscape and a version 1 resume. Test the installer on Windows and WebView on a physical Android device before distributing binaries. A temporary signing certificate must never replace the Android release certificate. Browser software rendering is a correctness check and cannot establish UHD 620 frame rates.
