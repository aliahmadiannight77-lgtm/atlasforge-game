# AtlasForge Prism Windows desktop app
Since version 1.0.1, Prism ships as a dedicated desktop application. Windows users run
**AtlasForge-Prism-Windows-x64.exe**, follow the per-user setup screen and launch
**AtlasForge Prism** from Start or Desktop. No Edge/Chrome installation, separate
console or web browser is required. The game window includes its own Chromium
renderer and all arcade game assets locally. The game can be played offline;
network access is needed only to check and fetch updates.

The download is an x64 Windows GUI bootstrap containing a verified NSIS setup
package. It launches the normal installer (no silent or administrator install)
and automatically opens the installed version when rerun from the default
installation path. The installed game is a separate Electron GUI executable.
The application binds its private static asset host solely to 127.0.0.1:39873,
never to a network interface. Closing the window shuts down its own host.
A previous portable launcher must not be running on the same port.

## Save migration and updates
The new dedicated profile is at
`%LOCALAPPDATA%\AtlasForge\Prism\DesktopProfile`. The app attempts a one-time,
stable snapshot of the dedicated old `BrowserProfile\Default\Local Storage\leveldb`
database before initializing the new renderer. The original remains untouched.
Close the old browser game before starting the new app so the database is not
being changed; an unstable snapshot is rejected. If the new profile already
contains saves, it is never overwritten by the automatic import. Uninstalling
the game does not delete these saves.

The in-game update button uses the existing canonical release manifest and
requires user confirmation. The host independently validates the release
version, exact repository URL, SHA-256 and Windows executable format before
opening setup. The x64 GUI wrapper also satisfies the prior Go launcher's
x64-only validation and 256 MiB download limit if the packaged artifact is
smaller than that cap. It verifies its embedded installer before extraction,
and setup remains interactive. The installer stages a complete replacement and retains the previous installation as a recovery backup. The running game closes only after the verified
installer is launched. Canceling setup leaves the previous installed app and
profile intact; the user can reopen it from Start. The initial portable
launcher remains documented in the legacy source and is not used by the new app.

## Build
From the repository root, with Node/npm, official Go and NSIS (makensis) installed:

```bash
./desktop/build-windows.sh /path/to/output
```

The script stages only the safe bundled arcade game content and pinned desktop
dependencies, runs the host/profile test, produces a native per-user NSIS setup (no Wine required) and
builds a Windows GUI x64 executable embedding its SHA-256-verified bytes.
It prints the outer release artifact's SHA-256 for the GitHub manifest. The
package's version and `electron/desktop-version.txt` must match before build.
The release's canonical hash is added to the repository manifest **after**
building; do not rebuild with a self-referencing hash.

For a non-installing preview, unpack the app directory and run the game
executable with `--prism-preview`; this uses a separate preview profile and
disables native update installation. Do not run preview concurrently with the
normal app because they intentionally share the stable local port.

The unsigned setup may display a Windows SmartScreen prompt; do not disable
Windows security. Validate the official release SHA-256 before installing.
Linux host tests do not substitute for a Windows installation/restart test.
