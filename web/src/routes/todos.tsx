import { useState, type FormEvent } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { ApiError } from '@/lib/api'
import { todosQuery, useCreateTodo, useDeleteTodo, useToggleTodo } from '@/features/todos/api'

export const Route = createFileRoute('/todos')({
  // Le loader remplit le cache Query avant le rendu (et au survol du lien, via preload).
  loader: ({ context }) => context.queryClient.ensureQueryData(todosQuery()),
  pendingComponent: () => <p className="text-zinc-500">Chargement…</p>,
  errorComponent: ({ error }) => (
    <p className="text-red-400">Erreur : {error instanceof Error ? error.message : String(error)}</p>
  ),
  component: TodosPage,
})

function TodosPage() {
  // Les données sont déjà en cache grâce au loader : pas d'état "loading" ici.
  const { data: todos } = useSuspenseQuery(todosQuery())
  const toggle = useToggleTodo()
  const remove = useDeleteTodo()

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Todos</h1>
      <NewTodoForm />

      {todos.length === 0 ? (
        <p className="text-zinc-500">Rien à faire ✅</p>
      ) : (
        <ul className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
          {todos.map((todo) => (
            <li key={todo.id} className="flex items-center gap-3 px-4 py-3">
              <input
                type="checkbox"
                checked={todo.done}
                onChange={() => toggle.mutate(todo)}
                className="size-4 accent-amber-400"
              />
              <span className={todo.done ? 'flex-1 text-zinc-500 line-through' : 'flex-1'}>
                {todo.title}
              </span>
              <button
                onClick={() => remove.mutate(todo.id)}
                className="text-sm text-zinc-500 hover:text-red-400"
              >
                Supprimer
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function NewTodoForm() {
  const [title, setTitle] = useState('')
  const create = useCreateTodo()

  // Erreurs de validation renvoyées par Laravel Go (422).
  const fieldError =
    create.error instanceof ApiError ? create.error.errors.title?.[0] : undefined

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    create.mutate(title, { onSuccess: () => setTitle('') })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <div className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nouvelle tâche"
          className="flex-1 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 outline-none focus:border-amber-400"
        />
        <button
          disabled={create.isPending}
          className="rounded-md bg-amber-400 px-4 py-2 font-medium text-zinc-950 disabled:opacity-50"
        >
          Ajouter
        </button>
      </div>
      {fieldError && <p className="text-sm text-red-400">{fieldError}</p>}
    </form>
  )
}
