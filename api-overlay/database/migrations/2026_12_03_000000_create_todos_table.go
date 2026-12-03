package migrations

import (
	"context"

	"go.laravel.com/schema"
)

// Enregistrée dans migrations.All par setup.sh.
func createTodosTable(ctx context.Context) error {
	return schema.Create(ctx, "todos", func(table *schema.Blueprint) {
		table.ID()
		table.String("title")
		table.Boolean("done").Default(false)
		table.Timestamps()
	})
}
