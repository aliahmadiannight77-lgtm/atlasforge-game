# Operation Prism Windows x64

The Windows launcher is a self-contained Go executable with the website assets
embedded from `arcade/`. Start **AtlasForge-Prism-Windows-x64.exe**. It binds a
local-only TCP4 host at `http://127.0.0.1:39873/` and opens the game in the
installed Edge or Chrome browser's app-window mode. If the browser is not found,
open that local address manually. Keep the launcher running while playing;
Ctrl+C in its console stops it. The same stable origin and persistent dedicated
browser profile at `%LOCALAPPDATA%\AtlasForge\Prism\BrowserProfile` preserve
the game's existing localStorage settings and saves across normal launches.
If the port is occupied, close the other instance; the launcher does not
silently switch to another origin.

## Desktop updates

The in-game update button checks the canonical GitHub project release manifest.
A user-confirmed update requests the local host, which independently checks the
release version, exact project release download URL, SHA-256 and Windows x64
executable format. The existing launcher is not modified during the download.
A verified copy is staged in a temporary sibling folder, and a helper waits for
the original process to exit before replacing the executable and reopening the
game. Installation uses only the current user's permissions, so the location
must be writable (no elevation or shell script). The old executable is retained
as `previous.exe` in the staging folder as a recovery fallback. If a file move
or start fails, the helper attempts to restore the old executable and writes
its result to `update.log` in that folder. The embedded first-release manifest
is intentionally a placeholder: published checksums are generated after the
binaries are compiled and fetched from the project repository at runtime.

## Build

Use an official Go toolchain and build the complete package, including
the platform-specific updater helper:

```powershell
$env:CGO_ENABLED = "0"
$env:GOOS = "windows"
$env:GOARCH = "amd64"
go build -trimpath -ldflags="-s -w -X main.version=1.0.0" -o AtlasForge-Prism-Windows-x64.exe .
```

`--version` prints the compiled version. `--no-open` serves locally without
opening a browser. `go test ./...` checks version, URL/checksum validation,
same-origin guards, token verification and request handling. A Linux build of the
same package can exercise the local static host and API; it intentionally returns
501 for Windows-specific update installation. The Windows executable runs on
Windows x64; Linux loopback testing is not a substitute for a Windows-host
installation/restart smoke test.
