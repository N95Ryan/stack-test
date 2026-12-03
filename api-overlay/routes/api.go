package routes

import (
	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/todos"
)

// API : routes stateless, préfixées automatiquement par /api.
// Les erreurs y sont toujours rendues en JSON (404, 422, 500…).
func API(route *routing.Router, cfg *config.Config) {
	route.Get("/version", func(*web.Request) *web.Response {
		return web.JSON(map[string]string{"laravel": laravel.Version})
	})

	// GET /todos, POST /todos, GET|PATCH|DELETE /todos/{todo}
	route.Resource("todos", routing.Resource{
		Index:   todos.Index,
		Store:   todos.Store,
		Show:    todos.Show,
		Update:  todos.Update,
		Destroy: todos.Destroy,
	})
}
