package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func request(h *desktopHost, method, path, body, from, host, token string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(method, origin+path, strings.NewReader(body))
	r.RemoteAddr = "127.0.0.1:32123"
	if host != "" {
		r.Host = host
	}
	if from != "" {
		r.Header.Set("Origin", from)
	}
	if method == http.MethodPost {
		r.Header.Set("Content-Type", "application/json")
	}
	if token != "" {
		r.Header.Set("Sec-Fetch-Site", token)
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}
func TestPinnedReleaseValidation(t *testing.T) {
	if !isNewer("1.0.1", "1.0.0") || !isNewer("1.10.0", "1.2.5") || isNewer("1.0.0", "1.0.0") || isNewer("0.9.99", "1.0.0") || isNewer("01.0.1", "1.0.0") {
		t.Fatal("version validation failed")
	}
	good := "https://github.com/aliahmadiannight77-lgtm/atlasforge-game/releases/download/v1.0.1/AtlasForge-Prism-Windows-x64.exe"
	if !validReleaseURL(good, "1.0.1") {
		t.Fatal("canonical release URL rejected")
	}
	for _, bad := range []string{strings.Replace(good, "https:", "http:", 1), strings.Replace(good, "github.com", "github.com.evil.example", 1), strings.Replace(good, "github.com", "github.com:443", 1), strings.Replace(good, "github.com", "abc@github.com", 1), strings.Replace(good, "atlasforge-game", "other-project", 1), good + "?evil=1", good + "#x", strings.Replace(good, "v1.0.1", "v2.0.0", 1), strings.Replace(good, "x64.exe", "x64.zip", 1), strings.Replace(good, "AtlasForge-Prism", "%41tlasForge-Prism", 1)} {
		if validReleaseURL(bad, "1.0.1") {
			t.Fatalf("bad release URL accepted: %s", bad)
		}
	}
	if !validHash(strings.Repeat("ab", 32)) || validHash(strings.Repeat("0", 64)) || validHash("bad") {
		t.Fatal("invalid checksum validation")
	}
}
func TestLoopbackBridge(t *testing.T) {
	h := &desktopHost{token: strings.Repeat("a", 64), assets: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("embedded")) })}
	w := request(h, "GET", "/__prism/info", "", "", "", "")
	if w.Code != 200 {
		t.Fatal(w.Code)
	}
	var info map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &info); err != nil {
		t.Fatal(err)
	}
	if info["version"] != version || info["token"] != h.token || info["manifestUrl"] != manifestURL {
		t.Fatal("malformed info", info)
	}
	cases := []struct {
		method, path, body, from, host, site string
		code                                 int
	}{
		{"GET", "/__prism/info", "", "https://other.example", "", "", 403},
		{"GET", "/__prism/info", "", "", "attacker.example:39873", "", 403},
		{"GET", "/__prism/update", "", "", "", "", 405},
		{"POST", "/__prism/update", `{"token":"` + h.token + `","version":"1.0.1"}`, "", "", "", 403},
		{"POST", "/__prism/update", `{"token":"` + h.token + `","version":"1.0.1"}`, "https://other.example", "", "", 403},
		{"POST", "/__prism/update", `{"token":"` + h.token + `","version":"1.0.1"}`, origin, "", "cross-site", 403},
		{"POST", "/__prism/update", `{"token":"not-correct","version":"1.0.1"}`, origin, "", "same-origin", 403},
		{"POST", "/__prism/update", `{"token":"` + h.token + `","version":"1.0.0"}`, origin, "", "same-origin", 409},
		{"POST", "/__prism/update", `{"token":"` + h.token + `","version":"1.0.1","url":"https://other.example"}`, origin, "", "same-origin", 400},
		{"POST", "/__prism/update", `{"token":"` + h.token + `","version":"1.0.1"}{}`, origin, "", "same-origin", 400},
		{"GET", "/__prism/unknown", "", "", "", "", 404},
		{"GET", "/", "", "", "", "", 200},
	}
	for _, c := range cases {
		w := request(h, c.method, c.path, c.body, c.from, c.host, c.site)
		if w.Code != c.code {
			t.Fatalf("%s %s -> %d, want %d: %s", c.method, c.path, w.Code, c.code, w.Body.String())
		}
	}
}
