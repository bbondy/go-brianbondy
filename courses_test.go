package main

import (
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/gorilla/mux"
	"github.com/stretchr/testify/require"
)

func courseRequest(t *testing.T, path string) *httptest.ResponseRecorder {
	t.Helper()
	router := mux.NewRouter()
	initializeRoutes(router)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, httptest.NewRequest(http.MethodGet, siteURL+path, nil))
	require.Equal(t, http.StatusOK, w.Code)
	return w
}

func requireCourseScript(t *testing.T, body, path string) {
	t.Helper()
	script := courseRequest(t, "/static/"+path).Body.Bytes()
	sum := sha256.Sum256(script)
	require.Contains(t, body, fmt.Sprintf(`src="/static/%s?v=%x"`, path, sum[:8]))
	require.NotContains(t, body, `src="/static/`+path+`"`)
}

func TestCoursePages(t *testing.T) {
	for _, path := range []string{"/courses", "/courses/ccc", "/courses/token-lab"} {
		body := courseRequest(t, path).Body.String()
		requireCourseScript(t, body, "js/course-progress.js")
		require.Contains(t, body, "Progress is saved in this browser only.")
		require.NotContains(t, body, "accounts.google.com")
		top, _, ok := strings.Cut(body, `<div class="mainBody">`)
		require.True(t, ok)
		require.NotContains(t, top, `href="/courses"`)
		require.Contains(t, top, `id="palette-toggle"`)
		_, footer, ok := strings.Cut(body, `<footer class="site-footer">`)
		require.True(t, ok)
		require.Contains(t, footer, `href="/courses"`)
		require.Contains(t, body, `rel="canonical" href="`+siteURL+path+`"`)
		if path == "/courses" {
			require.Contains(t, body, `href="/courses/ccc"`)
			require.Contains(t, body, `href="/courses/token-lab"`)
		} else {
			requireCourseScript(t, body, "courses/check.js")
			if path == "/courses/ccc" {
				requireCourseScript(t, body, "courses/pager.js")
				requireCourseScript(t, body, "courses/ccc/app.js")
				require.Contains(t, body, `href="#setup"`)
			} else {
				requireCourseScript(t, body, "courses/lab/app.js")
			}
			require.Contains(t, body, `class="course-nav"`)
		}
	}
	require.Contains(t, courseRequest(t, "/courses?lang=fr").Body.String(), "Choisissez un cours")
}

func TestCourseCheckerDownloads(t *testing.T) {
	for _, course := range []string{"ccc", "lab"} {
		w := courseRequest(t, "/courses/"+course+".py")
		require.Equal(t, "attachment; filename="+course+".py", w.Header().Get("Content-Disposition"))
		_, encoded, ok := strings.Cut(w.Body.String(), "main(b\"")
		require.True(t, ok)
		bundle, err := base64.StdEncoding.DecodeString(strings.TrimSuffix(encoded, "\")\n"))
		require.NoError(t, err)
		fixtures, err := os.ReadFile("static/courses/" + course + "/checks.gz")
		require.NoError(t, err)
		require.True(t, bytes.Equal(fixtures, bundle))
		reader, err := gzip.NewReader(bytes.NewReader(bundle))
		require.NoError(t, err)
		var problems map[int]struct {
			Cases []struct {
				Hash     string
				Expected json.RawMessage
				Group    int
			}
			Code   string
			Points []int
		}
		require.NoError(t, json.NewDecoder(reader).Decode(&problems))
		require.NoError(t, reader.Close())
		total, marks := 0, 0
		for n, problem := range problems {
			require.NotEmpty(t, problem.Cases)
			require.NotEmpty(t, problem.Code)
			total += len(problem.Cases)
			for _, item := range problem.Cases {
				if course == "ccc" {
					require.Len(t, item.Hash, 64)
					require.Empty(t, item.Expected)
					if n > 35 {
						require.True(t, item.Group > 0 && item.Group <= len(problem.Points))
					}
				} else {
					require.NotEmpty(t, item.Expected)
				}
			}
			for _, points := range problem.Points {
				marks += points
			}
		}
		if course == "ccc" {
			require.Len(t, problems, 40)
			require.Equal(t, 394, total)
			require.Equal(t, 75, marks)
		} else {
			require.Len(t, problems, 12)
		}
	}
}
