package todos

import (
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
)

// StoreTodo : corps de POST /api/todos.
type StoreTodo struct {
	Title string `json:"title"`
}

func (f *StoreTodo) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(255)),
	)
}

// UpdateTodo : corps de PATCH /api/todos/{todo}.
// Sometimes = champ optionnel : ses règles ne tournent que s'il est envoyé.
type UpdateTodo struct {
	Title validation.Sometimes[string] `json:"title"`
	Done  validation.Sometimes[bool]   `json:"done"`
}

func (f *UpdateTodo) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(255)),
	)
}
