package main

import (
	"archive/zip"
	"bytes"
	_ "embed"
	"encoding/json"
	"fmt"
	"html/template"
	"strings"
)

//go:embed data/courses/study.html
var studyHTML string

var studyTemplate = template.Must(template.New("study").Funcs(template.FuncMap{
	"figureCSS": func() template.CSS { return template.CSS(diagramStyles) },
	"parts":     func(s string) []string { return strings.Split(s, "`") },
	"odd":       func(i int) bool { return i%2 != 0 },
	"next":      func(i int) int { return i + 1 },
}).Parse(studyHTML))

type studyBook struct {
	ID, URL, Extension                                                       string
	Title, Intro, Project, Prerequisites, Setup, Language, Command, Kit, Lab string
	Guide                                                                    []sectionText
	Units                                                                    []unitText
	Lessons                                                                  []sourceLesson
	References                                                               []struct{ Title, URL string }
}

type unitText struct {
	Title, Goal, Review string
	Lessons             []*sourceLesson
	Debug               debugWorkshop
	Probe               testChallenge
	Trace               unitTrace
}

type unitTrace struct {
	Lesson                           int
	Title, Intro, Experiment, Answer string
	Listing, Labels, Initial         []string
	Steps                            []struct {
		Line, Focus     int
		Prompt, Explain string
		Values          []string
	}
}

type testChallenge struct {
	Title, Contract, Hint, Explanation string
	Faults                             []string
	Tests                              [][]string // Input, expected, then actual output per fault.
}

type debugWorkshop struct {
	Title, Report, Broken, Actual, Expected, Investigate, Diagnosis, Fixed, Regression string
}

type sectionText struct {
	Title, Body, Code, Caption string
	Table                      [][]string
}

type courseSolution struct {
	Title string `json:"title"`
	Note  string `json:"note"`
	Code  string `json:"code"`
}

type cppLesson struct {
	Title, Body, Code, Caption, Output, Starter string
	Solution                                    courseSolution
}

type sourceLesson struct {
	Figure                                                           template.HTML `json:"-"`
	CPP                                                              *cppLesson
	Number, Unit                                                     int
	Trace                                                            int
	Dir, Title, Goal, Task, Input, Output, Hint, Why, Build, Starter string
	Sample                                                           struct{ Input, Output, Explanation string }
	Sections                                                         []sectionText
	Solutions                                                        []courseSolution
	Cases                                                            [][]string
	Warmup                                                           struct {
		Prompt, Code string
		Choices      [][]string
		Answer       int
	}
}

// Build only on demand. The workbook is a static, script-free handout. Use
// the same published materials and checker as the website, even offline.
func studyPack(info courseInfo, files map[string][]byte) ([]byte, error) {
	var course studyBook
	if err := json.Unmarshal(files["course.json"], &course); err != nil {
		return nil, err
	}
	kit := files["kit.zip"]
	reader, err := zip.NewReader(bytes.NewReader(kit), int64(len(kit)))
	if err != nil {
		return nil, err
	}
	var buffer bytes.Buffer
	archive := zip.NewWriter(&buffer)
	for _, file := range reader.File {
		if err := archive.Copy(file); err != nil {
			return nil, err
		}
	}
	write := func(name string, content []byte) error {
		entry, err := archive.Create(name)
		if err != nil {
			return err
		}
		_, err = entry.Write(content)
		return err
	}
	checker, err := checkerData(files["checks.gz"])
	if err != nil {
		return nil, err
	}
	if err := write(info.ID+".py", checker); err != nil {
		return nil, err
	}
	ext := "py"
	switch info.ID {
	case "assembly":
		ext = "s"
	case "arcade":
		ext = "js"
	case "renderer":
		ext = "cpp"
	}
	course.ID, course.URL, course.Extension = info.ID, siteURL+info.Path(), ext
	for i := range course.Units {
		unit := &course.Units[i]
		if err := json.Unmarshal(files[fmt.Sprintf("debug-%d.json", i+1)], &unit.Debug); err != nil {
			return nil, err
		}
		if err := json.Unmarshal(files[fmt.Sprintf("tests-%d.json", i+1)], &unit.Probe); err != nil {
			return nil, err
		}
		if err := json.Unmarshal(files[fmt.Sprintf("trace-%d.json", i+1)], &unit.Trace); err != nil {
			return nil, err
		}
		name := fmt.Sprintf("debug/unit-%02d.%s", i+1, ext)
		if err := write(name, []byte(unit.Debug.Broken+"\n")); err != nil {
			return nil, err
		}
	}
	figures := info.Figures()
	for i := range course.Lessons {
		lesson := &course.Lessons[i]
		lesson.Number = i + 1
		lesson.Figure = figures[lesson.Number]
		lesson.Dir = fmt.Sprintf("lessons/%02d/", lesson.Number)
		if err := json.Unmarshal(files[fmt.Sprintf("solution-%d.json", lesson.Number)], &lesson.Solutions); err != nil {
			return nil, err
		}
		if lesson.CPP != nil {
			if err := json.Unmarshal(files[fmt.Sprintf("cpp-solution-%d.json", lesson.Number)], &lesson.CPP.Solution); err != nil {
				return nil, err
			}
			if err := write(lesson.Dir+"solution.cpp", []byte(strings.TrimRight(lesson.CPP.Starter, "\n")+"\n")); err != nil {
				return nil, err
			}
		}
		for _, item := range []struct{ name, data string }{
			{"solution." + ext, lesson.Starter},
			{"sample.txt", lesson.Sample.Input},
			{"expected.txt", lesson.Sample.Output},
		} {
			if err := write(lesson.Dir+item.name, []byte(strings.TrimRight(item.data, "\n")+"\n")); err != nil {
				return nil, err
			}
		}
		if lesson.Unit < 1 || lesson.Unit > len(course.Units) {
			return nil, fmt.Errorf("no unit for lesson %d", lesson.Number)
		}
		unit := &course.Units[lesson.Unit-1]
		unit.Lessons = append(unit.Lessons, lesson)
	}
	page, err := archive.Create("START-HERE.html")
	if err != nil {
		return nil, err
	}
	if err := studyTemplate.Execute(page, course); err != nil {
		return nil, err
	}
	if err := archive.Close(); err != nil {
		return nil, err
	}
	return buffer.Bytes(), nil
}
