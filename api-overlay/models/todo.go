package models

import "time"

// Todo correspond à la table "todos" (nom du struct en snake_case, au pluriel).
// Les tags json définissent le contrat partagé avec le front (web/src/features/todos/api.ts).
type Todo struct {
	ID        int64     `json:"id"`
	Title     string    `json:"title"`
	Done      bool      `json:"done" db:",default"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
