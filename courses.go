package main

import (
	"encoding/base64"
	"log"
	"net/http"
	"os"

	"github.com/bbondy/go-brianbondy/data"
)

func coursePage(name, title, description string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		page := &data.SimpleMarkdownPage{
			Title:        title,
			Description:  description,
			MarkdownSlug: "courses",
			ShareUrl:     r.URL.Path,
		}
		if err := executeTemplate(w, name, page); err != nil {
			log.Printf("Error executing %s template: %v", name, err)
		}
	}
}

// Package the same fixtures used for browser checks in one offline script.
// The course name is fixed at route registration. No learner code reaches Go.
func courseChecker(course string) http.HandlerFunc {
	return func(w http.ResponseWriter, _ *http.Request) {
		script, err := os.ReadFile("data/courses/check.py")
		if err != nil {
			http.Error(w, "Checker unavailable", http.StatusInternalServerError)
			return
		}
		tests, err := os.ReadFile("static/courses/" + course + "/checks.gz")
		if err != nil {
			http.Error(w, "Tests unavailable", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Content-Disposition", "attachment; filename="+course+".py")
		script = append(script, "\nmain(b\""...)
		script = base64.StdEncoding.AppendEncode(script, tests)
		_, _ = w.Write(append(script, "\")\n"...))
	}
}
