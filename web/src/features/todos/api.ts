import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

// Miroir de models.Todo côté Go (mêmes tags json).
export type Todo = {
  id: number
  title: string
  done: boolean
  created_at: string
  updated_at: string
}

// Clés centralisées : une seule source de vérité pour le cache.
export const todoKeys = {
  all: ['todos'] as const,
  detail: (id: number) => ['todos', id] as const,
}

export const todosQuery = () =>
  queryOptions({
    queryKey: todoKeys.all,
    queryFn: () => api<Todo[]>('/todos'),
  })

export const todoQuery = (id: number) =>
  queryOptions({
    queryKey: todoKeys.detail(id),
    queryFn: () => api<Todo>(`/todos/${id}`),
  })

export function useCreateTodo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (title: string) =>
      api<Todo>('/todos', { method: 'POST', body: JSON.stringify({ title }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: todoKeys.all }),
  })
}

export function useToggleTodo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (todo: Todo) =>
      api<Todo>(`/todos/${todo.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ done: !todo.done }),
      }),
    // Mise à jour optimiste : l'UI bascule tout de suite, rollback si l'API refuse.
    onMutate: async (todo) => {
      await qc.cancelQueries({ queryKey: todoKeys.all })
      const previous = qc.getQueryData<Todo[]>(todoKeys.all)
      qc.setQueryData<Todo[]>(todoKeys.all, (list = []) =>
        list.map((t) => (t.id === todo.id ? { ...t, done: !t.done } : t)),
      )
      return { previous }
    },
    onError: (_err, _todo, ctx) => qc.setQueryData(todoKeys.all, ctx?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: todoKeys.all }),
  })
}

export function useDeleteTodo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<void>(`/todos/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: todoKeys.all }),
  })
}
