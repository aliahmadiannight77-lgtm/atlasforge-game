#!/usr/bin/env bash
# Requires official Node/npm/Go and NSIS (makensis) on the build machine.
set -euo pipefail
src="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$src/.." && pwd)"
build="$(mktemp -d)"
trap 'rm -rf "$build"' EXIT
dest="${1:-$repo/desktop-out}"
mkdir -p "$dest"
dest="$(cd "$dest" && pwd)"
cp "$src/electron/"{package.json,package-lock.json,*.cjs,prism.png,prism.ico,desktop-version.txt} "$build/"
cp -a "$repo/arcade" "$build/arcade"
# The online manifest includes the installer hash and must stay external.
rm -f "$build/arcade/release.json"
cd "$build"
ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci --ignore-scripts --no-audit --no-fund
node host-test.cjs
CSC_IDENTITY_AUTO_DISCOVERY=false ./node_modules/.bin/electron-builder --win --x64 --dir --publish never
cp prism.ico out/win-unpacked/resources/
"${MAKENSIS:-makensis}" -DAPP_DIR="$build/out/win-unpacked" -DSETUP_OUTPUT="$build/setup.exe" -DPRISM_ICON="$build/prism.ico" "$src/nsis/prism.nsi"
cp "$src/bootstrap/"{go.mod,main_windows.go} "$build/"
hash="$(sha256sum setup.exe | cut -d' ' -f1)"
version="$(tr -d '\r\n' < desktop-version.txt)"
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -buildvcs=false -trimpath -ldflags="-s -w -H windowsgui -X main.installerSHA=$hash -X main.version=$version" -o "$dest/AtlasForge-Prism-Windows-x64.exe" .
sha256sum "$dest/AtlasForge-Prism-Windows-x64.exe"
