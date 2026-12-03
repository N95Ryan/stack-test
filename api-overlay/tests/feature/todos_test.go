package feature_test

import (
	"testing"

	"app/tests"
)

// Chaque test a sa propre base (tests.New) et passe par les vraies routes et middleware.
func TestTodoCanBeCreated(t *testing.T) {
	t.Parallel()
	client := tests.New(t)

	client.PostJSON("/api/todos", map[string]any{"title": "Écrire le README"}).
		AssertCreated().
		AssertJSONPath("title", "Écrire le README").
		AssertJSONPath("done", false)
}

func TestTodoTitleIsRequired(t *testing.T) {
	t.Parallel()
	client := tests.New(t)

	client.PostJSON("/api/todos", map[string]any{}).
		AssertUnprocessable().
		AssertInvalid("title")
}
