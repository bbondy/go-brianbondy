package main

import (
	"crypto/sha256"
	_ "embed"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"sync"

	"github.com/bbondy/go-brianbondy/data"
	"github.com/gorilla/mux"
)

//go:embed data/courses/catalog.json
var courseCatalog []byte

type courseInfo struct {
	ID, Title, Icon, Description string
	Lessons                      int
	CPP                          bool
}

func (c courseInfo) Path() string {
	if c.ID == "lab" {
		return "/courses/token-lab"
	}
	return "/courses/" + c.ID
}

func (c courseInfo) Project() bool {
	return c.ID != "" && c.ID != "ccc" && c.ID != "lab"
}

type courseView struct {
	data.SimpleMarkdownPage
	Course  courseInfo
	Catalog []courseInfo
	Scripts map[string]string
}

// App Engine gives static files the same Last-Modified time across releases.
// Version the shared scripts by content so an older progress API cannot be
// reused with a newer workbook. Read the files once per process.
var courseScripts = sync.OnceValue(func() map[string]string {
	urls := make(map[string]string)
	for _, path := range []string{
		"js/course-progress.js", "courses/check.js", "courses/workbook.js",
		"courses/pager.js", "courses/ccc/app.js", "courses/lab/app.js",
	} {
		url := "/static/" + path
		body, err := os.ReadFile("static/" + path)
		if err != nil {
			log.Printf("Versioning %s: %v", path, err)
		} else {
			sum := sha256.Sum256(body)
			url += "?v=" + hex.EncodeToString(sum[:8])
		}
		urls[path] = url
	}
	return urls
})

var catalog = func() []courseInfo {
	var courses []courseInfo
	if err := json.Unmarshal(courseCatalog, &courses); err != nil {
		panic(err)
	}
	return courses
}()

func coursePage(course courseInfo) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		name := "course"
		if course.ID == "" {
			name = "courses"
		}
		page := courseView{
			SimpleMarkdownPage: data.SimpleMarkdownPage{
				Title: course.Title, Description: course.Description,
				MarkdownSlug: "courses", ShareUrl: r.URL.Path,
			},
			Course: course, Catalog: catalog, Scripts: courseScripts(),
		}
		if err := executeTemplate(w, name, &page); err != nil {
			log.Printf("Error executing %s template: %v", name, err)
		}
	}
}

// Build each project's public assets once, on first use. Only registered
// courses are loaded. Requests never supply paths to the filesystem.
type workbook struct {
	info     courseInfo
	once     sync.Once
	files    map[string][]byte
	err      error
	packOnce sync.Once
	pack     []byte
	packErr  error
}

var workbooks = func() map[string]*workbook {
	books := make(map[string]*workbook)
	for _, course := range catalog {
		if course.Project() {
			books[course.ID] = &workbook{info: course}
		}
	}
	return books
}()

func (b *workbook) load() (map[string][]byte, error) {
	b.once.Do(func() {
		b.files, b.err = buildWorkbook(b.info, os.DirFS("data/courses/"+b.info.ID))
		if b.err != nil {
			log.Printf("Loading course %s: %v", b.info.ID, b.err)
		}
	})
	return b.files, b.err
}

func workbookAsset(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	book := workbooks[vars["course"]]
	if book == nil {
		http.NotFound(w, r)
		return
	}
	files, err := book.load()
	if err != nil {
		http.Error(w, "Workbook unavailable", http.StatusInternalServerError)
		return
	}
	name := vars["file"]
	if name == "workbook.zip" {
		book.packOnce.Do(func() {
			book.pack, book.packErr = studyPack(book.info, files)
			if book.packErr != nil {
				log.Printf("Packaging workbook %s: %v", book.info.ID, book.packErr)
			}
		})
		if book.packErr != nil {
			http.Error(w, "Offline workbook unavailable", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Disposition", "attachment; filename="+book.info.ID+"-workbook.zip")
		serveWorkbookFile(w, r, name, book.pack)
		return
	}
	body, ok := files[name]
	if !ok {
		http.NotFound(w, r)
		return
	}
	if name == "runner.py" {
		w.Header().Set("Content-Disposition", "attachment; filename=runner.py")
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	}
	if name == "kit.zip" {
		w.Header().Set("Content-Disposition", "attachment; filename="+book.info.ID+"-kit.zip")
	}
	serveWorkbookFile(w, r, name, body)
}

// Package the same fixtures used for browser checks in one offline script.
func checkerData(tests []byte) ([]byte, error) {
	script, err := os.ReadFile("data/courses/check.py")
	if err != nil {
		return nil, err
	}
	script = append(script, "\nmain(b\""...)
	script = base64.StdEncoding.AppendEncode(script, tests)
	return append(script, "\")\n"...), nil
}

// The course name is fixed at route registration. No learner code reaches Go.
func courseChecker(course string) http.HandlerFunc {
	return func(w http.ResponseWriter, _ *http.Request) {
		var err error
		var tests []byte
		if book := workbooks[course]; book != nil {
			var files map[string][]byte
			files, err = book.load()
			tests = files["checks.gz"]
		} else {
			tests, err = os.ReadFile("static/courses/" + course + "/checks.gz")
		}
		if err != nil || len(tests) == 0 {
			http.Error(w, "Tests unavailable", http.StatusInternalServerError)
			return
		}
		script, err := checkerData(tests)
		if err != nil {
			http.Error(w, "Checker unavailable", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Content-Disposition", "attachment; filename="+course+".py")
		_, _ = w.Write(script)
	}
}
