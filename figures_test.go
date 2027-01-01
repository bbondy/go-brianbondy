package main

import (
	"encoding/json"
	"fmt"
	"strings"
	"testing"

	"github.com/stretchr/testify/require"
)

func TestCourseIllustrations(t *testing.T) {
	for _, course := range catalog {
		t.Run(course.ID, func(t *testing.T) {
			html := courseRequest(t, course.Path()).Body.String()
			require.True(t, strings.Contains(html, `<template id="lesson-figures">`))
			seen := make(map[int]bool)
			var workbook studyBook
			if book := workbooks[course.ID]; book != nil {
				files, err := book.load()
				require.NoError(t, err)
				require.NoError(t, json.Unmarshal(files["course.json"], &workbook))
			}
			units := course.Lessons / 5 // CCC and Token Lab use five challenges per set.
			if course.Project() {
				units = len(workbook.Units)
			}
			for n, body := range course.Figures() {
				figure := string(body)
				require.True(t, strings.Contains(html, figure), "missing illustration for lesson %d", n)
				require.Contains(t, figure, fmt.Sprintf(`data-lesson="%d"`, n))
				for _, tag := range []string{"<h3>", "<svg ", `role="img"`, `aria-label="`, "<figcaption>", "<summary>"} {
					require.Contains(t, figure, tag)
				}
				require.NotRegexp(t, `(?i)<(script|image|iframe|foreignObject)|\s(on\w+|href|id)=`, figure)
				unit := (n-1)/5 + 1
				if course.Project() {
					unit = workbook.Lessons[n-1].Unit
				}
				seen[unit] = true
			}
			require.Len(t, seen, units, "include an illustration in every unit")
		})
	}
}
