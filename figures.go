package main

import (
	"embed"
	"fmt"
	"html/template"
	"strconv"
	"strings"
)

// The only trusted markup here is checked into the site alongside the lessons.
// Both the interactive course and the standalone workbook use this same source.
//
//go:embed data/courses/figures/*/*.html
var diagrams embed.FS

//go:embed data/courses/figures.css
var diagramStyles string

func (courseInfo) FigureCSS() template.CSS { return template.CSS(diagramStyles) }

func (c courseInfo) Figures() map[int]template.HTML {
	dir := "data/courses/figures/" + c.ID
	entries, err := diagrams.ReadDir(dir)
	if err != nil {
		return nil
	}
	out := make(map[int]template.HTML, len(entries))
	for _, entry := range entries {
		n, err := strconv.Atoi(strings.TrimSuffix(entry.Name(), ".html"))
		if err != nil || n < 1 || n > c.Lessons {
			panic(fmt.Sprintf("unexpected diagram %s/%s", dir, entry.Name()))
		}
		body, err := diagrams.ReadFile(dir + "/" + entry.Name())
		if err != nil {
			panic(err)
		}
		out[n] = template.HTML(body)
	}
	return out
}
