package main

import (
	"archive/zip"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"html"
	"io"
	"io/fs"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"testing"

	"github.com/gorilla/mux"
	"github.com/stretchr/testify/require"
)

func TestProjectPages(t *testing.T) {
	index := courseRequest(t, "/courses").Body.String()
	french := courseRequest(t, "/courses?lang=fr").Body.String()
	ids := make(map[string]bool)
	for _, info := range catalog {
		require.False(t, ids[info.ID])
		ids[info.ID] = true
		require.Contains(t, index, `href="`+info.Path()+`"`)
		require.Contains(t, index, `data-progress="`+info.ID+`"`)
		require.Contains(t, html.UnescapeString(index), info.Title)
		require.NotContains(t, french, info.Description)
		if !info.Project() {
			continue
		}
		html := courseRequest(t, info.Path()).Body.String()
		require.Contains(t, html, `href="`+siteURL+info.Path()+`"`)
		require.Contains(t, html, fmt.Sprintf(`data-course="%s" data-lessons="%d"`, info.ID, info.Lessons))
		requireCourseScript(t, html, "js/course-progress.js")
		requireCourseScript(t, html, "courses/check.js")
		requireCourseScript(t, html, "courses/pager.js")
		requireCourseScript(t, html, "courses/workbook.js")
		require.Contains(t, html, `href="/static/courses/`+info.ID+`/lab.css"`)
		require.NotContains(t, html, "accounts.google.com")
	}
}

func checkSection(t *testing.T, section sectionText) {
	t.Helper()
	require.NotEmpty(t, section.Title)
	require.NotEmpty(t, section.Body)
	for _, row := range section.Table {
		require.Len(t, row, len(section.Table[0]))
	}
}

func checkQuestion(t *testing.T, raw json.RawMessage) {
	t.Helper()
	var q struct {
		Prompt  string
		Choices [][]string
		Answer  *int
	}
	require.NoError(t, json.Unmarshal(raw, &q))
	require.NotEmpty(t, strings.TrimSpace(q.Prompt))
	require.Len(t, q.Choices, 3)
	require.NotNil(t, q.Answer)
	require.GreaterOrEqual(t, *q.Answer, 0)
	require.Less(t, *q.Answer, len(q.Choices))
	seen := make(map[string]bool)
	for _, choice := range q.Choices {
		require.Len(t, choice, 2)
		option := strings.TrimSpace(choice[0])
		require.NotEmpty(t, option)
		require.False(t, seen[option], "duplicate answer %q", option)
		seen[option] = true
		require.NotEmpty(t, strings.TrimSpace(choice[1]))
	}
}

func checkLesson(t *testing.T, lesson sourceLesson, set practiceChecks, final *practiceCase) {
	t.Helper()
	for _, field := range []string{lesson.Title, lesson.Goal, lesson.Task, lesson.Input, lesson.Output, lesson.Hint, lesson.Why, lesson.Build, lesson.Sample.Input, lesson.Sample.Output, lesson.Sample.Explanation} {
		require.NotEmpty(t, strings.TrimSpace(field))
	}
	require.GreaterOrEqual(t, len(lesson.Sections), 2)
	require.NotEmpty(t, strings.TrimSpace(lesson.Starter))
	for _, section := range lesson.Sections {
		checkSection(t, section)
	}
	require.Contains(t, []int{1, 2}, len(lesson.Solutions))
	for _, sol := range lesson.Solutions {
		require.NotEmpty(t, sol.Title)
		require.NotEmpty(t, sol.Note)
		require.NotEmpty(t, sol.Code)
	}
	require.GreaterOrEqual(t, len(set.Cases), 5)
	seen := map[string]bool{lesson.Sample.Input: true}
	if final != nil {
		set.Cases = append(set.Cases, *final)
	}
	require.Len(t, set.Cases, len(lesson.Cases))
	for i, pair := range lesson.Cases {
		require.Len(t, pair, 2)
		require.False(t, seen[pair[0]], "repeated input for case %d", i+1)
		seen[pair[0]] = true
		for _, text := range pair {
			require.NotEmpty(t, text)
			require.Equal(t, strings.TrimRight(text, " \r\n\t"), text)
		}
		require.Equal(t, pair[0], set.Cases[i].Input)
		require.Equal(t, fmt.Sprintf("%x", sha256.Sum256([]byte(pair[1]))), set.Cases[i].Hash)
	}
}

func TestWorkbookContent(t *testing.T) {
	for id, book := range workbooks {
		t.Run(id, func(t *testing.T) {
			files, err := book.load()
			require.NoError(t, err)
			var course struct {
				Title, Intro, Project, Setup, Kit, Lab, Language, Command, Prerequisites string
				Lessons                                                                  []map[string]json.RawMessage
				Units                                                                    []unitText
				Guide                                                                    []sectionText
				References                                                               []struct{ Title, URL string }
				Final                                                                    practiceCase
			}
			require.NoError(t, json.Unmarshal(files["course.json"], &course))
			for _, field := range []string{course.Title, course.Intro, course.Project, course.Setup, course.Kit, course.Lab, course.Language, course.Command, course.Prerequisites} {
				require.NotEmpty(t, field)
			}
			require.NotEmpty(t, course.Guide)
			for _, s := range course.Guide {
				checkSection(t, s)
			}
			for _, ref := range course.References {
				link, err := url.Parse(ref.URL)
				require.NoError(t, err)
				require.Equal(t, "https", link.Scheme)
				require.NotEmpty(t, link.Host)
				require.NotEmpty(t, ref.Title)
			}
			count := book.info.Lessons
			require.Len(t, course.Lessons, count)
			source := os.DirFS("data/courses/" + id)
			list, err := os.ReadDir("data/courses/" + id + "/lessons")
			require.NoError(t, err)
			lessonFiles := 0
			for _, entry := range list {
				if strings.HasSuffix(entry.Name(), ".json") {
					lessonFiles++
				}
			}
			require.Equal(t, count, lessonFiles)
			var sets map[int]practiceChecks
			reader, err := gzip.NewReader(bytes.NewReader(files["checks.gz"]))
			require.NoError(t, err)
			require.NoError(t, json.NewDecoder(reader).Decode(&sets))
			require.NoError(t, reader.Close())
			require.Len(t, sets, count)
			lastUnit := 0
			codes := make(map[string]bool)
			for i, entry := range course.Lessons {
				n := i + 1
				var lesson sourceLesson
				require.NoError(t, readCourseJSON(source, fmt.Sprintf("lessons/%02d.json", n), &lesson))
				require.Positive(t, lesson.Unit)
				require.Contains(t, []int{lastUnit, lastUnit + 1}, lesson.Unit)
				lastUnit = lesson.Unit
				require.NotContains(t, entry, "solutions")
				require.NotContains(t, entry, "cases")
				require.NotEmpty(t, entry["title"])
				code := sets[n].Code
				require.NotEmpty(t, code)
				require.False(t, codes[code], "duplicate completion code")
				codes[code] = true
				t.Run(fmt.Sprintf("%02d", n), func(t *testing.T) {
					var final *practiceCase
					if n == count {
						final = &course.Final
					}
					checkLesson(t, lesson, sets[n], final)
					checkQuestion(t, entry["warmup"])
					if book.info.CPP {
						checkCPP(t, source, n, entry["cpp"], files[fmt.Sprintf("cpp-solution-%d.json", n)])
					} else {
						require.NotContains(t, entry, "cpp")
					}
					require.JSONEq(t, string(mustJSON(t, lesson.Solutions)), string(files[fmt.Sprintf("solution-%d.json", n)]))
				})
			}
			require.Len(t, course.Units, lastUnit)
			for index, u := range course.Units {
				require.NotEmpty(t, u.Title)
				require.NotEmpty(t, u.Goal)
				require.NotEmpty(t, u.Review)
				var workshop debugWorkshop
				require.NoError(t, json.Unmarshal(files[fmt.Sprintf("debug-%d.json", index+1)], &workshop))
				for _, text := range []string{workshop.Title, workshop.Report, workshop.Broken,
					workshop.Actual, workshop.Expected, workshop.Investigate, workshop.Diagnosis,
					workshop.Fixed, workshop.Regression} {
					require.NotEmpty(t, strings.TrimSpace(text))
				}
				require.NotEqual(t, workshop.Actual, workshop.Expected)
				require.NotEqual(t, workshop.Broken, workshop.Fixed)
				checkTestChallenge(t, files[fmt.Sprintf("tests-%d.json", index+1)])
				checkUnitTrace(t, files[fmt.Sprintf("trace-%d.json", index+1)], index+1, course.Lessons)
			}
		})
	}
}

func checkUnitTrace(t *testing.T, raw []byte, unit int, lessons []map[string]json.RawMessage) {
	t.Helper()
	var trace unitTrace
	require.NoError(t, json.Unmarshal(raw, &trace))
	require.Positive(t, trace.Lesson)
	require.LessOrEqual(t, trace.Lesson, len(lessons))
	anchor := lessons[trace.Lesson-1]
	require.Equal(t, fmt.Sprint(unit), string(anchor["unit"]))
	require.Equal(t, fmt.Sprint(unit), string(anchor["trace"]))
	require.GreaterOrEqual(t, len(trace.Labels), 2)
	require.LessOrEqual(t, len(trace.Labels), 5)
	require.Len(t, trace.Initial, len(trace.Labels))
	require.GreaterOrEqual(t, len(trace.Listing), 3)
	require.GreaterOrEqual(t, len(trace.Steps), 4)
	for _, words := range [][]string{
		{trace.Title, trace.Intro, trace.Experiment, trace.Answer}, trace.Labels, trace.Listing, trace.Initial,
	} {
		for _, word := range words {
			require.NotEmpty(t, strings.TrimSpace(word))
		}
	}
	for _, step := range trace.Steps {
		require.Positive(t, step.Line)
		require.LessOrEqual(t, step.Line, len(trace.Listing))
		require.Len(t, step.Values, len(trace.Labels))
		require.GreaterOrEqual(t, step.Focus, 0)
		require.Less(t, step.Focus, len(step.Values))
		for _, value := range append(step.Values, step.Prompt, step.Explain) {
			require.NotEmpty(t, strings.TrimSpace(value))
		}
	}
}

func checkTestChallenge(t *testing.T, raw []byte) {
	t.Helper()
	var p testChallenge
	require.NoError(t, json.Unmarshal(raw, &p))
	require.Len(t, p.Faults, 3)
	for _, s := range append(p.Faults, p.Title, p.Contract, p.Hint, p.Explanation) {
		require.NotEmpty(t, strings.TrimSpace(s))
	}
	require.GreaterOrEqual(t, len(p.Tests), 6)
	inputs := make(map[string]bool)
	masks := make(map[int]bool)
	for _, row := range p.Tests {
		require.Len(t, row, 5)
		require.False(t, inputs[row[0]], "duplicate input %q", row[0])
		inputs[row[0]] = true
		mask := 0
		for i, out := range row[2:] {
			if out != row[1] {
				mask |= 1 << i
			}
		}
		masks[mask] = true
	}
	require.True(t, masks[0], "expected a control example for %s", p.Title)
	require.False(t, masks[7], "one test catches all bugs for %s", p.Title)
	for a := range masks {
		for b := range masks {
			if a|b == 7 {
				return
			}
		}
	}
	t.Fatalf("no pair of inputs catches all three bugs for %s", p.Title)
}

func checkCPP(t *testing.T, source fs.FS, n int, part, answer []byte) {
	t.Helper()
	var full cppLesson
	require.NoError(t, readCourseJSON(source, fmt.Sprintf("cpp/%02d.json", n), &full))
	require.JSONEq(t, string(mustJSON(t, full.Solution)), string(answer))
	var fields map[string]any
	require.NoError(t, json.Unmarshal(part, &fields))
	require.NotContains(t, fields, "solution")
	for _, text := range []string{full.Title, full.Body, full.Caption, full.Starter, full.Code,
		full.Output, full.Solution.Title, full.Solution.Code, full.Solution.Note} {
		require.NotEmpty(t, strings.TrimSpace(text))
	}
}

func mustJSON(t *testing.T, v any) []byte {
	t.Helper()
	b, err := json.Marshal(v)
	require.NoError(t, err)
	return b
}

func TestWorkbookDownloads(t *testing.T) {
	router := mux.NewRouter()
	initializeRoutes(router)
	for id, book := range workbooks {
		t.Run(id, func(t *testing.T) {
			files, err := book.load()
			require.NoError(t, err)
			w := courseRequest(t, "/courses/"+id+".py")
			require.Equal(t, "attachment; filename="+id+".py", w.Header().Get("Content-Disposition"))
			require.Contains(t, w.Body.String(), base64.StdEncoding.EncodeToString(files["checks.gz"]))
			kit, err := zip.NewReader(bytes.NewReader(files["kit.zip"]), int64(len(files["kit.zip"])))
			require.NoError(t, err)
			_, err = kit.Open("README.md")
			require.NoError(t, err)
			practice, err := fs.ReadFile(kit, "practice.py")
			require.NoError(t, err)
			require.Contains(t, string(practice), fmt.Sprintf("    main(%d)\n", book.info.Lessons))
			generator, err := fs.ReadFile(kit, "extra_cases.py")
			require.NoError(t, err)
			require.Contains(t, string(generator), "def generate(")
			if id == "emulator" {
				var lab struct{ Cartridges map[string]string }
				require.NoError(t, json.Unmarshal(files["course.json"], &lab))
				require.Len(t, lab.Cartridges, 5)
				for name, source := range lab.Cartridges {
					body, err := fs.ReadFile(kit, name+".l8")
					require.NoError(t, err)
					require.NotEmpty(t, source)
					require.Equal(t, string(body), source)
				}
			}
			for _, file := range kit.File {
				require.NotContains(t, file.Name, "__pycache__")
				f, err := file.Open()
				require.NoError(t, err)
				_, err = io.Copy(io.Discard, f)
				require.NoError(t, err)
				require.NoError(t, f.Close())
			}
			for name, b := range files {
				require.NotEmpty(t, b, name)
				req := httptest.NewRequest(http.MethodGet, siteURL+"/static/courses/"+id+"/"+name, nil)
				w := httptest.NewRecorder()
				router.ServeHTTP(w, req)
				require.Equal(t, 200, w.Code, name)
				require.True(t, bytes.Equal(b, w.Body.Bytes()), name)
				if strings.HasSuffix(name, ".js") {
					require.Contains(t, w.Header().Get("Content-Type"), "javascript")
				}
			}
		})
	}
}

func TestOfflineWorkbooks(t *testing.T) {
	for id, book := range workbooks {
		t.Run(id, func(t *testing.T) {
			w := courseRequest(t, "/static/courses/"+id+"/workbook.zip")
			require.Equal(t, "attachment; filename="+id+"-workbook.zip", w.Header().Get("Content-Disposition"))
			pack, err := zip.NewReader(bytes.NewReader(w.Body.Bytes()), int64(w.Body.Len()))
			require.NoError(t, err)
			seen := make(map[string]bool)
			for _, entry := range pack.File {
				require.False(t, seen[entry.Name])
				seen[entry.Name] = true
			}
			read := func(name string) string {
				t.Helper()
				file, err := pack.Open(name)
				require.NoError(t, err)
				body, err := io.ReadAll(file)
				require.NoError(t, err)
				require.NoError(t, file.Close())
				return string(body)
			}
			require.Equal(t, courseRequest(t, "/courses/"+id+".py").Body.String(), read(id+".py"))
			files, err := book.load()
			require.NoError(t, err)
			kit, err := zip.NewReader(bytes.NewReader(files["kit.zip"]), int64(len(files["kit.zip"])))
			require.NoError(t, err)
			for _, entry := range kit.File {
				require.True(t, seen[entry.Name])
			}
			doc := read("START-HERE.html")
			for _, figure := range book.info.Figures() {
				require.True(t, strings.Contains(doc, string(figure)), "missing offline illustration")
			}
			require.Contains(t, doc, "python3 ../../practice.py 1 --seed 42")
			require.False(t, strings.Contains(doc, "<script"))
			require.False(t, strings.Contains(doc, "#ZgotmplZ"))
			require.Equal(t, book.info.Lessons, strings.Count(doc, `<article id="lesson-`))
			require.Equal(t, book.info.Lessons, strings.Count(doc, `<strong>Correct. `))
			var course studyBook
			require.NoError(t, json.Unmarshal(files["course.json"], &course))
			require.Equal(t, len(course.Units), strings.Count(doc, `<section id="debug-`))
			require.Equal(t, len(course.Units), strings.Count(doc, `<section id="trace-`))
			for index, lesson := range course.Lessons {
				prefix := fmt.Sprintf("lessons/%02d/", index+1)
				require.Contains(t, doc, fmt.Sprintf("python3 ../../%s.py %d %s", id, index+1, course.Command))
				require.Equal(t, lesson.Sample.Input+"\n", read(prefix+"sample.txt"))
				require.Equal(t, lesson.Sample.Output+"\n", read(prefix+"expected.txt"))
				if book.info.CPP {
					require.NotNil(t, lesson.CPP)
					require.Equal(t, strings.TrimRight(lesson.CPP.Starter, "\n")+"\n", read(prefix+"solution.cpp"))
				}
				require.True(t, strings.Contains(doc, siteURL+book.info.Path()+"#"+fmt.Sprint(index+1)+`"`))
			}
		})
	}
}
