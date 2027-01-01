# AtlasForge Prism Android v1.0.3
- Package: `com.atlasforge.prism`; Android 7+ (API 24), target SDK 35; landscape; WebGL through a **native Kotlin Android WebView host**, not a native 3D engine.
- The packaged `arcade/` is served from a confined synthetic HTTPS origin (`appassets.androidplatform.net`) and persists its own DOM storage. Network navigation and arbitrary remote scripts/pages are blocked. Static public gallery GLB art can be fetched solely from the official AtlasForge art host.
- The legacy experimental native renderer is archived in `experimental/`; not compiled or used.
- Update check reads the pinned GitHub HTTPS `arcade/release.json` and only accepts APKs from this repository's official Releases, matching SHA-256, strictly newer version code, package name, exact version name and installed signer. Android user must explicitly approve the installer. The APK cache provider exposes only the verified update via a temporary read grant.
- Build: SDK 35, JDK 17+, Gradle 8.9, AGP 8.7.3 and Kotlin 2.0.21. The build copies the current `../arcade` to APK assets.
- Signed release: set `PRISM_KEYSTORE` to the secure external PKCS12 keystore and `PRISM_KEYSTORE_PASS_FILE` to a private password file. Run `gradle :app:assembleRelease`. Never publish the keystore or password.

If AGP cannot resolve, the documented direct fallback uses the installed Android
SDK build-tools and verified Kotlin compiler jars (no Gradle daemon):
```bash
export PRISM_KOTLIN_DIR=/path/to/kotlin-2.0.21-jars
export ANDROID_HOME=/path/to/android-sdk
./android/build-release-direct.sh /path/to/AtlasForge-Prism-Android.apk
```
The script packages the current arcade, compiles Kotlin, builds DEX and resource
tables, zip-aligns, signs, and verifies the APK. Never pass untrusted compiler jars.
