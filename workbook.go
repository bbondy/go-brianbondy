package main

import (
	"archive/zip"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	_ "embed"
	"encoding/json"
	"fmt"
	"io/fs"
	"net/http"
	"path"
	"regexp"
	"strings"
	"time"
)

type practiceCase struct {
	Input string `json:"input"`
	Hash  string `json:"hash"`
}

type practiceChecks struct {
	Cases []practiceCase `json:"cases"`
	Code  string         `json:"code"`
}

func serveWorkbookFile(w http.ResponseWriter, r *http.Request, name string, body []byte) {
	w.Header().Set("X-Content-Type-Options", "nosniff")
	http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(body))
}

// Keep one source per lesson. Only the public instructions travel with the
// outline. Worked solutions are fetched separately on the learner's request.
func buildWorkbook(info courseInfo, source fs.FS) (map[string][]byte, error) {
	var course map[string]any
	if err := readCourseJSON(source, "course.json", &course); err != nil {
		return nil, err
	}
	if course["title"] != info.Title {
		return nil, fmt.Errorf("expected course title %q", info.Title)
	}
	var warmups []json.RawMessage
	if err := readCourseJSON(source, "questions.json", &warmups); err != nil {
		return nil, err
	}
	if len(warmups) != info.Lessons {
		return nil, fmt.Errorf("expected %d warmups for %s", info.Lessons, info.ID)
	}
	files := make(map[string][]byte)
	var workshops []json.RawMessage
	if err := readCourseJSON(source, "debugging.json", &workshops); err != nil {
		return nil, err
	}
	units, ok := course["units"].([]any)
	if !ok || len(workshops) != len(units) {
		return nil, fmt.Errorf("expected one debugging workshop per unit for %s", info.ID)
	}
	var probes []json.RawMessage
	if err := readCourseJSON(source, "probes.json", &probes); err != nil {
		return nil, err
	}
	if len(probes) != len(units) {
		return nil, fmt.Errorf("expected one test design challenge per unit for %s", info.ID)
	}
	var traces []json.RawMessage
	if err := readCourseJSON(source, "traces.json", &traces); err != nil {
		return nil, err
	}
	if len(traces) != len(units) {
		return nil, fmt.Errorf("expected one trace per unit for %s", info.ID)
	}
	traceLessons := make(map[int]int)
	for i, workshop := range workshops {
		files[fmt.Sprintf("debug-%d.json", i+1)] = workshop
		files[fmt.Sprintf("tests-%d.json", i+1)] = probes[i]
		var anchor struct{ Lesson int }
		if err := json.Unmarshal(traces[i], &anchor); err != nil {
			return nil, err
		}
		traceLessons[anchor.Lesson] = i + 1
		files[fmt.Sprintf("trace-%d.json", i+1)] = traces[i]
	}
	checks := make(map[int]practiceChecks)
	var lessons []map[string]json.RawMessage
	var rules strings.Builder
	var names []string
	for n := 1; n <= info.Lessons; n++ {
		var lesson map[string]json.RawMessage
		file := fmt.Sprintf("lessons/%02d.json", n)
		if err := readCourseJSON(source, file, &lesson); err != nil {
			return nil, err
		}
		var cases [][]string
		if err := json.Unmarshal(lesson["cases"], &cases); err != nil {
			return nil, fmt.Errorf("%s cases: %w", file, err)
		}
		set := practiceChecks{Code: fmt.Sprintf("%x", sha256.Sum256(append([]byte(info.ID), lesson["cases"]...)))[:16]}
		for i, pair := range cases {
			if len(pair) != 2 {
				return nil, fmt.Errorf("%s case %d needs input and output", file, i+1)
			}
			test := practiceCase{Input: pair[0], Hash: fmt.Sprintf("%x", sha256.Sum256([]byte(pair[1])))}
			if n == info.Lessons && i == len(cases)-1 {
				// Leave one capstone input out of both ordinary checkers.
				course["final"] = test
			} else {
				set.Cases = append(set.Cases, test)
			}
		}
		if len(set.Cases) < 5 {
			return nil, fmt.Errorf("%s needs five practice cases", file)
		}
		checks[n] = set
		files[fmt.Sprintf("solution-%d.json", n)] = lesson["solutions"]
		if info.ID == "arcade" {
			name, body, err := arcadeRule(lesson["solutions"])
			if err != nil {
				return nil, fmt.Errorf("%s: %w", file, err)
			}
			names = append(names, name)
			rules.WriteString(body + "\n\n")
		}
		lesson["warmup"] = warmups[n-1]
		if unit, found := traceLessons[n]; found {
			lesson["trace"] = json.RawMessage(fmt.Sprint(unit))
		}
		if info.CPP {
			var extra map[string]json.RawMessage
			if err := readCourseJSON(source, fmt.Sprintf("cpp/%02d.json", n), &extra); err != nil {
				return nil, err
			}
			files[fmt.Sprintf("cpp-solution-%d.json", n)] = extra["solution"]
			delete(extra, "solution")
			part, err := json.Marshal(extra)
			if err != nil {
				return nil, err
			}
			lesson["cpp"] = part
		}
		delete(lesson, "cases")
		delete(lesson, "solutions")
		lessons = append(lessons, lesson)
	}
	course["lessons"] = lessons
	if info.ID == "emulator" {
		// The debugger and the downloadable kit use the same cartridge sources.
		cartridges := make(map[string]string)
		for _, name := range []string{"beacon", "sweep", "lamp", "echo", "passage"} {
			body, err := fs.ReadFile(source, "kit/"+name+".l8")
			if err != nil {
				return nil, err
			}
			cartridges[name] = string(body)
		}
		course["cartridges"] = cartridges
	}
	var err error
	files["course.json"], err = json.Marshal(course)
	if err != nil {
		return nil, err
	}
	var bundle bytes.Buffer
	writer := gzip.NewWriter(&bundle)
	if err = json.NewEncoder(writer).Encode(checks); err != nil {
		return nil, err
	}
	if err = writer.Close(); err != nil {
		return nil, err
	}
	files["checks.gz"] = bundle.Bytes()

	assets := map[string]string{"lab.js": "lab.js", "lab.css": "lab.css"}
	switch info.ID {
	case "algorithms":
		assets["paths.js"] = "paths.js"
	case "emulator":
		assets["passage.js"] = "passage.js"
	case "compiler":
		assets["lumen.js"] = "lumen.js"
	case "assembly":
		assets["runner.py"] = "kit/runner.py"
	case "arcade":
		assets["cabinet.js"] = "kit/cabinet.js"
		assets["flight.js"] = "kit/flight.js"
		assets["video.js"] = "kit/video.js"
		assets["workshop.js"] = "kit/workshop.js"
		assets["lab.css"] = "kit/lab.css"
		rules.WriteString("export const rules = { " + strings.Join(names, ", ") + " };\n")
		files["rules.js"] = []byte(rules.String())
	}
	for name, file := range assets {
		files[name], err = fs.ReadFile(source, file)
		if err != nil {
			return nil, err
		}
	}
	files["kit.zip"], err = projectKit(source, info.Lessons)
	return files, err
}

// The cabinet plays the same rules as the lesson programs, without Node I/O.
var ruleName = regexp.MustCompile(`function (\w+)\(`)

func arcadeRule(data []byte) (string, string, error) {
	var answers []struct{ Code string }
	if err := json.Unmarshal(data, &answers); err != nil || len(answers) == 0 {
		return "", "", fmt.Errorf("missing arcade solution")
	}
	body, _, ok := strings.Cut(answers[0].Code, "\n// Run one case")
	match := ruleName.FindStringSubmatch(body)
	if !ok || match == nil {
		return "", "", fmt.Errorf("could not extract arcade rule")
	}
	return match[1], body, nil
}

func readCourseJSON(source fs.FS, file string, dest any) error {
	data, err := fs.ReadFile(source, file)
	if err != nil {
		return err
	}
	if err := json.Unmarshal(data, dest); err != nil {
		return fmt.Errorf("%s: %w", file, err)
	}
	return nil
}

//go:embed data/courses/practice.py
var practiceScript string

func projectKit(source fs.FS, lessons int) ([]byte, error) {
	var buffer bytes.Buffer
	archive := zip.NewWriter(&buffer)
	err := fs.WalkDir(source, "kit", func(file string, entry fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		name := path.Base(file)
		if strings.HasPrefix(name, ".") || name == "__pycache__" {
			if entry.IsDir() {
				return fs.SkipDir
			}
			return nil
		}
		if !entry.Type().IsRegular() || path.Ext(name) == ".pyc" {
			return nil
		}
		raw, err := fs.ReadFile(source, file)
		if err != nil {
			return err
		}
		part, err := archive.Create(strings.TrimPrefix(file, "kit/"))
		if err != nil {
			return err
		}
		_, err = part.Write(raw)
		return err
	})
	if err != nil {
		return nil, err
	}
	script, err := archive.Create("practice.py")
	if err != nil {
		return nil, err
	}
	if _, err = fmt.Fprintf(script, "%s\nif __name__ == \"__main__\":\n    main(%d)\n", practiceScript, lessons); err != nil {
		return nil, err
	}
	if err := archive.Close(); err != nil {
		return nil, err
	}
	return buffer.Bytes(), nil
}
