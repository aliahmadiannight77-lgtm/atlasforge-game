// AtlasForge Prism desktop host. Serves the embedded game on one TCP4 loopback
// origin; the optional updater only installs verified releases the user requests.
package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"debug/pe"
	"embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"log"
	"mime"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"regexp"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
)

//go:embed all:arcade
var game embed.FS

var version = "1.0.0" // Override with -ldflags "-X main.version=..." for a release.
const listenAddress = "127.0.0.1:39873"
const origin = "http://" + listenAddress
const manifestURL = "https://raw.githubusercontent.com/aliahmadiannight77-lgtm/atlasforge-game/main/arcade/release.json"
const windowsAssetName = "AtlasForge-Prism-Windows-x64.exe"
const maxManifest = 64 * 1024
const maxExecutable = 256 * 1024 * 1024

var versionPattern = regexp.MustCompile(`^(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})$`)
var shaPattern = regexp.MustCompile(`(?i)^[0-9a-f]{64}$`)

type releaseAsset struct {
	URL         string `json:"url"`
	SHA256      string `json:"sha256"`
	VersionCode int    `json:"versionCode,omitempty"`
}
type releaseManifest struct {
	Version string       `json:"version"`
	Windows releaseAsset `json:"windows"`
	Android releaseAsset `json:"android"`
}
type updateRequest struct {
	Token   string `json:"token"`
	Version string `json:"version"`
}
type stageDescriptor struct {
	ParentPID   int    `json:"parentPid"`
	TargetName  string `json:"targetName"`
	OriginalSHA string `json:"originalSha"`
	UpdateSHA   string `json:"updateSha"`
	Nonce       string `json:"nonce"`
}
type desktopHost struct {
	token    string
	assets   http.Handler
	stop     func()
	mu       sync.Mutex
	updating bool
}

func newToken() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}
func versionParts(s string) ([3]int, bool) {
	parts := [3]int{}
	if !versionPattern.MatchString(s) {
		return parts, false
	}
	for i, p := range strings.Split(s, ".") {
		n, err := strconv.Atoi(p)
		if err != nil {
			return parts, false
		}
		parts[i] = n
	}
	return parts, true
}
func isNewer(candidate, current string) bool {
	a, okA := versionParts(candidate)
	b, okB := versionParts(current)
	if !okA || !okB {
		return false
	}
	for i := 0; i < 3; i++ {
		if a[i] != b[i] {
			return a[i] > b[i]
		}
	}
	return false
}
func validHash(s string) bool { return shaPattern.MatchString(s) && strings.Trim(s, "0") != "" }
func validReleaseURL(assetURL, releaseVersion string) bool {
	if !versionPattern.MatchString(releaseVersion) {
		return false
	}
	u, err := url.Parse(assetURL)
	if err != nil || u.Scheme != "https" || u.Host != "github.com" || u.User != nil || u.RawQuery != "" || u.Fragment != "" || u.RawPath != "" || u.Opaque != "" {
		return false
	}
	prefix := "/aliahmadiannight77-lgtm/atlasforge-game/releases/download/"
	return u.Path == prefix+"v"+releaseVersion+"/"+windowsAssetName || u.Path == prefix+releaseVersion+"/"+windowsAssetName
}

func httpClient(forDownload bool) *http.Client {
	timeout := 35 * time.Second
	if forDownload {
		timeout = 8 * time.Minute
	}
	return &http.Client{
		Timeout: timeout,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			// Manifest is fetched from one pinned URL with redirects disabled.
			if !forDownload || len(via) >= 6 {
				return errors.New("unexpected redirect")
			}
			u := req.URL
			if u.Scheme != "https" || u.User != nil || u.Port() != "" || u.Opaque != "" {
				return errors.New("unsafe release redirect")
			}
			switch u.Host {
			case "release-assets.githubusercontent.com", "objects.githubusercontent.com", "github-releases.githubusercontent.com":
				return nil
			default:
				return errors.New("release redirected outside GitHub asset delivery")
			}
		},
	}
}
func readManifest(ctx context.Context, requested string) (releaseManifest, error) {
	var manifest releaseManifest
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, manifestURL, nil)
	if err != nil {
		return manifest, err
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "AtlasForge-Prism-Desktop/"+version)
	resp, err := httpClient(false).Do(req)
	if err != nil {
		return manifest, fmt.Errorf("could not fetch release information: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return manifest, fmt.Errorf("release information unavailable (HTTP %d)", resp.StatusCode)
	}
	raw, err := io.ReadAll(io.LimitReader(resp.Body, maxManifest+1))
	if err != nil || len(raw) > maxManifest {
		return manifest, errors.New("invalid release information length")
	}
	if err = json.Unmarshal(raw, &manifest); err != nil {
		return manifest, errors.New("invalid release information JSON")
	}
	if manifest.Version != requested {
		return manifest, errors.New("release changed; check for updates again")
	}
	if !isNewer(manifest.Version, version) {
		return manifest, errors.New("installed version is already current or newer")
	}
	if !validReleaseURL(manifest.Windows.URL, manifest.Version) || !validHash(manifest.Windows.SHA256) {
		return manifest, errors.New("release URL or checksum validation failed")
	}
	return manifest, nil
}
func fileSHA(path string) (string, error) {
	f, err := os.Open(path)
	if err != nil {
		return "", err
	}
	defer f.Close()
	h := sha256.New()
	if _, err = io.Copy(h, f); err != nil {
		return "", err
	}
	return hex.EncodeToString(h.Sum(nil)), nil
}
func checkPE(path string) error {
	f, err := pe.Open(path)
	if err != nil {
		return errors.New("download is not a Windows executable")
	}
	defer f.Close()
	if f.Machine != pe.IMAGE_FILE_MACHINE_AMD64 || f.Characteristics&pe.IMAGE_FILE_EXECUTABLE_IMAGE == 0 || f.Characteristics&pe.IMAGE_FILE_DLL != 0 {
		return errors.New("download is not a Windows x64 executable")
	}
	if _, ok := f.OptionalHeader.(*pe.OptionalHeader64); !ok {
		return errors.New("download is not a 64-bit PE executable")
	}
	return nil
}
func downloadExecutable(ctx context.Context, manifest releaseManifest, path string) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, manifest.Windows.URL, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Accept", "application/octet-stream")
	req.Header.Set("User-Agent", "AtlasForge-Prism-Desktop/"+version)
	resp, err := httpClient(true).Do(req)
	if err != nil {
		return fmt.Errorf("release download failed: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("release download returned HTTP %d", resp.StatusCode)
	}
	if resp.ContentLength > maxExecutable {
		return errors.New("release download is too large")
	}
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0700)
	if err != nil {
		return err
	}
	h := sha256.New()
	n, copyErr := io.Copy(io.MultiWriter(f, h), io.LimitReader(resp.Body, maxExecutable+1))
	syncErr := f.Sync()
	closeErr := f.Close()
	if copyErr != nil {
		return copyErr
	}
	if syncErr != nil {
		return syncErr
	}
	if closeErr != nil {
		return closeErr
	}
	if n <= 0 || n > maxExecutable {
		return errors.New("release executable has an invalid length")
	}
	if !strings.EqualFold(hex.EncodeToString(h.Sum(nil)), manifest.Windows.SHA256) {
		return errors.New("SHA-256 verification failed; no update was installed")
	}
	return checkPE(path)
}
func copyExclusive(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.OpenFile(dst, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0700)
	if err != nil {
		return err
	}
	_, cp := io.Copy(out, in)
	sy := out.Sync()
	cl := out.Close()
	if cp != nil {
		return cp
	}
	if sy != nil {
		return sy
	}
	return cl
}
func regularFile(path string) bool { s, e := os.Lstat(path); return e == nil && s.Mode().IsRegular() }
func stageUpdate(ctx context.Context, manifest releaseManifest) error {
	if runtime.GOOS != "windows" {
		return errors.New("automatic installation is only available on Windows")
	}
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	exe, err = filepath.EvalSymlinks(exe)
	if err != nil {
		return err
	}
	if !regularFile(exe) {
		return errors.New("installed executable is not a regular file")
	}
	base := filepath.Base(exe)
	if !strings.HasSuffix(strings.ToLower(base), ".exe") {
		return errors.New("installed executable filename must end in .exe")
	}
	stage, err := os.MkdirTemp(filepath.Dir(exe), ".atlasforge-update-")
	if err != nil {
		return fmt.Errorf("cannot prepare update beside the installed game: %w", err)
	}
	committed := false
	defer func() {
		if !committed {
			_ = os.RemoveAll(stage)
		}
	}()
	staged := filepath.Join(stage, "next.exe")
	if err = downloadExecutable(ctx, manifest, staged); err != nil {
		return err
	}
	originalSHA, err := fileSHA(exe)
	if err != nil {
		return err
	}
	nonce, err := newToken()
	if err != nil {
		return err
	}
	desc := stageDescriptor{ParentPID: os.Getpid(), TargetName: base, OriginalSHA: originalSHA, UpdateSHA: strings.ToLower(manifest.Windows.SHA256), Nonce: nonce}
	raw, err := json.Marshal(desc)
	if err != nil {
		return err
	}
	descriptorPath := filepath.Join(stage, "stage.json")
	if err = os.WriteFile(descriptorPath, raw, 0600); err != nil {
		return err
	}
	helper := filepath.Join(stage, "prism-update-helper.exe")
	if err = copyExclusive(exe, helper); err != nil {
		return fmt.Errorf("could not prepare update helper: %w", err)
	}
	// The helper is this trusted current executable, not a script or shell.
	cmd := exec.Command(helper, "--apply-update", nonce)
	cmd.Dir = stage
	configureHelper(cmd)
	if err = cmd.Start(); err != nil {
		return fmt.Errorf("cannot start update helper: %w", err)
	}
	_ = cmd.Process.Release()
	committed = true
	return nil
}

// This mode is available only in the helper location and applies the exact
// staged bytes after the original process exits. It never accepts an arbitrary
// network URL or command line to run.
func applyStagedUpdate(nonce string) (retErr error) {
	if runtime.GOOS != "windows" {
		return errors.New("update helper is only available on Windows")
	}
	self, err := os.Executable()
	if err != nil {
		return err
	}
	self, err = filepath.EvalSymlinks(self)
	if err != nil {
		return err
	}
	dir := filepath.Dir(self)
	if filepath.Base(self) != "prism-update-helper.exe" || !strings.HasPrefix(filepath.Base(dir), ".atlasforge-update-") || !shaPattern.MatchString(nonce) {
		return errors.New("invalid update helper location")
	}
	logFile, logErr := os.OpenFile(filepath.Join(dir, "update.log"), os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0600)
	if logErr == nil {
		defer func() {
			if retErr != nil {
				log.Print("Update failed: ", retErr)
			}
			_ = logFile.Close()
		}()
		log.SetOutput(logFile)
	}
	log.Print("Verified update helper started.")
	raw, err := os.ReadFile(filepath.Join(dir, "stage.json"))
	if err != nil {
		return err
	}
	if len(raw) > 4096 {
		return errors.New("invalid update descriptor")
	}
	var d stageDescriptor
	if err = json.Unmarshal(raw, &d); err != nil {
		return err
	}
	if subtle.ConstantTimeCompare([]byte(nonce), []byte(d.Nonce)) != 1 || d.ParentPID <= 0 || d.ParentPID == os.Getpid() || filepath.Base(d.TargetName) != d.TargetName || d.TargetName == "." || !strings.HasSuffix(strings.ToLower(d.TargetName), ".exe") || !shaPattern.MatchString(d.OriginalSHA) || !shaPattern.MatchString(d.UpdateSHA) {
		return errors.New("update descriptor failed validation")
	}
	target := filepath.Join(filepath.Dir(dir), d.TargetName)
	staged := filepath.Join(dir, "next.exe")
	backup := filepath.Join(dir, "previous.exe")
	if !regularFile(target) || !regularFile(staged) {
		return errors.New("update files unavailable")
	}
	if _, e := os.Lstat(backup); !os.IsNotExist(e) {
		return errors.New("update backup path already exists")
	}
	// Verify the helper is the original executable and the downloaded content
	// still has the checksum validated during staging.
	helperHash, err := fileSHA(self)
	if err != nil || !strings.EqualFold(helperHash, d.OriginalSHA) {
		return errors.New("update helper verification failed")
	}
	stagedHash, err := fileSHA(staged)
	if err != nil || !strings.EqualFold(stagedHash, d.UpdateSHA) {
		return errors.New("staged executable verification failed")
	}
	if err = checkPE(staged); err != nil {
		return err
	}
	if err = waitForParent(d.ParentPID); err != nil {
		return err
	}
	targetHash, err := fileSHA(target)
	if err != nil || !strings.EqualFold(targetHash, d.OriginalSHA) {
		return errors.New("installed file changed before update")
	}
	if err = os.Rename(target, backup); err != nil {
		return fmt.Errorf("cannot move current executable to backup: %w", err)
	}
	if err = os.Rename(staged, target); err != nil {
		if rb := os.Rename(backup, target); rb != nil {
			return fmt.Errorf("installation failed (%v), automatic restore also failed (%v); previous executable retained at %s", err, rb, backup)
		}
		return fmt.Errorf("installation failed, previous version restored: %w", err)
	}
	cmd := exec.Command(target)
	cmd.Dir = filepath.Dir(target)
	if err = cmd.Start(); err != nil {
		if rb := os.Rename(target, staged); rb != nil {
			return fmt.Errorf("new game could not start (%v); previous executable retained at %s", err, backup)
		}
		if rb := os.Rename(backup, target); rb != nil {
			return fmt.Errorf("new game failed and previous version could not be restored: %v; backup: %s", rb, backup)
		}
		return fmt.Errorf("new game could not start; previous version was restored: %w", err)
	}
	_ = cmd.Process.Release()
	log.Print("New game started; previous version retained as backup.")
	return nil
}
func writeJSON(w http.ResponseWriter, code int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(value)
}
func writeError(w http.ResponseWriter, code int, message string) {
	writeJSON(w, code, map[string]any{"ok": false, "error": message})
}
func loopbackRequest(r *http.Request) bool {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	ip := net.ParseIP(host)
	return err == nil && ip != nil && ip.IsLoopback() && r.Host == listenAddress
}
func (h *desktopHost) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if !loopbackRequest(r) {
		writeError(w, http.StatusForbidden, "local host only")
		return
	}
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Referrer-Policy", "no-referrer")
	w.Header().Set("Cross-Origin-Resource-Policy", "same-origin")
	if r.URL.Path == "/__prism/info" {
		if r.Method != http.MethodGet {
			w.Header().Set("Allow", "GET")
			writeError(w, http.StatusMethodNotAllowed, "GET required")
			return
		}
		if o := r.Header.Get("Origin"); o != "" && o != origin {
			writeError(w, http.StatusForbidden, "same origin required")
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"version": version, "platform": runtime.GOOS, "channel": "github", "manifestUrl": manifestURL, "token": h.token, "updateSupported": runtime.GOOS == "windows"})
		return
	}
	if r.URL.Path == "/__prism/update" {
		h.handleUpdate(w, r)
		return
	}
	if strings.HasPrefix(r.URL.Path, "/__prism/") {
		writeError(w, http.StatusNotFound, "unknown desktop API")
		return
	}
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.Header().Set("Allow", "GET, HEAD")
		writeError(w, http.StatusMethodNotAllowed, "static request method not supported")
		return
	}
	w.Header().Set("Cache-Control", "no-cache")
	h.assets.ServeHTTP(w, r)
}
func (h *desktopHost) handleUpdate(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", "POST")
		writeError(w, http.StatusMethodNotAllowed, "POST required")
		return
	}
	if r.Header.Get("Origin") != origin {
		writeError(w, http.StatusForbidden, "same origin required")
		return
	}
	if site := r.Header.Get("Sec-Fetch-Site"); site != "" && site != "same-origin" {
		writeError(w, http.StatusForbidden, "same-site browser context required")
		return
	}
	media, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || media != "application/json" {
		writeError(w, http.StatusUnsupportedMediaType, "JSON required")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	var data updateRequest
	if err = dec.Decode(&data); err != nil {
		writeError(w, http.StatusBadRequest, "invalid update request")
		return
	}
	var trailing any
	if err = dec.Decode(&trailing); err != io.EOF {
		writeError(w, http.StatusBadRequest, "invalid trailing data")
		return
	}
	if subtle.ConstantTimeCompare([]byte(h.token), []byte(data.Token)) != 1 {
		writeError(w, http.StatusForbidden, "invalid update token")
		return
	}
	if !isNewer(data.Version, version) {
		writeError(w, http.StatusConflict, "no newer version requested")
		return
	}
	if runtime.GOOS != "windows" {
		writeError(w, http.StatusNotImplemented, "automatic updates are available on Windows")
		return
	}
	h.mu.Lock()
	if h.updating {
		h.mu.Unlock()
		writeError(w, http.StatusConflict, "an update is already in progress")
		return
	}
	h.updating = true
	h.mu.Unlock()
	staged := false
	defer func() {
		if !staged {
			h.mu.Lock()
			h.updating = false
			h.mu.Unlock()
		}
	}()
	// Bind network work to the user-initiated request. An abandoned request
	// cancels the download and leaves the installed game unchanged.
	ctx, cancel := context.WithTimeout(r.Context(), 9*time.Minute)
	defer cancel()
	manifest, err := readManifest(ctx, data.Version)
	if err != nil {
		log.Print(err)
		writeError(w, http.StatusBadGateway, err.Error())
		return
	}
	if err = stageUpdate(ctx, manifest); err != nil {
		log.Print(err)
		writeError(w, http.StatusBadGateway, err.Error())
		return
	}
	staged = true
	writeJSON(w, http.StatusAccepted, map[string]any{"ok": true, "status": "staged", "version": manifest.Version, "message": "Restarting to install update."})
	if flush, ok := w.(http.Flusher); ok {
		flush.Flush()
	}
	// Allow the authenticated update response to arrive before the local
	// server and its parent process exit. The helper waits for the actual exit.
	time.AfterFunc(400*time.Millisecond, h.stop)
}
func browserProfile() (string, error) {
	root := os.Getenv("LOCALAPPDATA")
	if root == "" {
		var err error
		root, err = os.UserConfigDir()
		if err != nil {
			return "", err
		}
	}
	path := filepath.Join(root, "AtlasForge", "Prism", "BrowserProfile")
	return path, os.MkdirAll(path, 0700)
}
func openApp() error {
	address := origin + "/"
	var cmd *exec.Cmd
	if runtime.GOOS == "windows" {
		profile, err := browserProfile()
		if err != nil {
			return err
		}
		var candidates []string
		for _, key := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
			root := os.Getenv(key)
			if root != "" {
				candidates = append(candidates, filepath.Join(root, "Microsoft", "Edge", "Application", "msedge.exe"), filepath.Join(root, "Google", "Chrome", "Application", "chrome.exe"))
			}
		}
		for _, path := range candidates {
			if regularFile(path) {
				cmd = exec.Command(path, "--app="+address, "--user-data-dir="+profile, "--no-first-run", "--start-maximized")
				break
			}
		}
		if cmd == nil {
			root := os.Getenv("SystemRoot")
			if root == "" {
				return errors.New("browser not found; open the local game address manually")
			}
			cmd = exec.Command(filepath.Join(root, "System32", "rundll32.exe"), "url.dll,FileProtocolHandler", address)
		}
	} else if runtime.GOOS == "darwin" {
		cmd = exec.Command("open", address)
	} else {
		cmd = exec.Command("xdg-open", address)
	}
	if err := cmd.Start(); err != nil {
		return err
	}
	go func() { _ = cmd.Wait() }()
	return nil
}
func main() {
	if len(os.Args) > 1 && os.Args[1] == "--apply-update" {
		if len(os.Args) != 3 {
			log.Print("Invalid update helper arguments.")
			os.Exit(2)
		}
		if err := applyStagedUpdate(os.Args[2]); err != nil {
			log.Print("Update failed: ", err)
			os.Exit(1)
		}
		return
	}
	noOpen := flag.Bool("no-open", false, "serve locally without opening a window")
	showVersion := flag.Bool("version", false, "print desktop version and exit")
	flag.Parse()
	if *showVersion {
		fmt.Println(version)
		return
	}
	if _, ok := versionParts(version); !ok {
		log.Fatal("invalid compiled release version")
	}
	assets, err := fs.Sub(game, "arcade")
	if err != nil {
		log.Fatal(err)
	}
	// The stable port and persistent browser profile preserve localStorage
	// between launches. Do not silently move to a new origin if occupied.
	ln, err := net.Listen("tcp4", listenAddress)
	if err != nil {
		log.Fatalf("Cannot claim %s (close another game instance or free the port): %v", listenAddress, err)
	}
	defer ln.Close()
	token, err := newToken()
	if err != nil {
		log.Fatal(err)
	}
	done := make(chan struct{})
	var once sync.Once
	stop := func() { once.Do(func() { close(done) }) }
	host := &desktopHost{token: token, assets: http.FileServer(http.FS(assets)), stop: stop}
	server := &http.Server{Handler: host, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, IdleTimeout: 90 * time.Second, MaxHeaderBytes: 32 * 1024}
	go func() {
		if err := server.Serve(ln); err != nil && err != http.ErrServerClosed {
			log.Print("Local game server:", err)
			stop()
		}
	}()
	fmt.Printf("AtlasForge Operation Prism %s: %s/\n", version, origin)
	sig := make(chan os.Signal, 1)
	signal.Notify(sig, os.Interrupt, syscall.SIGTERM)
	defer signal.Stop(sig)
	if !*noOpen {
		if err := openApp(); err != nil {
			log.Printf("Open %s/ in your browser: %v", origin, err)
		}
	}
	fmt.Println("Press Ctrl+C to stop.")
	select {
	case <-sig:
	case <-done:
	}
	ctx, cancel := context.WithTimeout(context.Background(), 4*time.Second)
	defer cancel()
	_ = server.Shutdown(ctx)
}
