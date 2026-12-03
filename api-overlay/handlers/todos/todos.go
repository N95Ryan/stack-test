// Package todos expose la ressource /api/todos en JSON.
// Un package par ressource, une fonction par action (convention Laravel Go).
package todos

import (
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Index : GET /api/todos
func Index(r *web.Request) *web.Response {
	todos, err := model.Query[models.Todo]().Latest("created_at").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(todos) // [] et pas null quand la table est vide
}

// Store : POST /api/todos → 201, ou 422 si la validation échoue.
func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreTodo]()
	if err != nil {
		return web.Fail(err)
	}

	todo := models.Todo{Title: form.Title}
	if err := model.Create(r, &todo); err != nil {
		return web.Fail(err)
	}
	return web.Created(todo)
}

// Show : GET /api/todos/{todo} → 404 automatique si l'id n'existe pas.
func Show(r *web.Request) *web.Response {
	todo, err := model.FromRoute[models.Todo](r, "todo")
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(todo)
}

// Update : PATCH /api/todos/{todo} → ne modifie que les champs envoyés.
func Update(r *web.Request) *web.Response {
	todo, err := model.FromRoute[models.Todo](r, "todo")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateTodo]()
	if err != nil {
		return web.Fail(err)
	}

	values := db.Values{}
	if form.Title.Present {
		values["title"] = form.Title.Value
	}
	if form.Done.Present {
		values["done"] = form.Done.Value
	}

	if len(values) > 0 {
		if err := model.Update(r, &todo, values); err != nil {
			return web.Fail(err)
		}
	}
	return web.JSON(todo)
}

// Destroy : DELETE /api/todos/{todo} → 204.
func Destroy(r *web.Request) *web.Response {
	todo, err := model.FromRoute[models.Todo](r, "todo")
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &todo); err != nil {
		return web.Fail(err)
	}
	return web.NoContent()
}
