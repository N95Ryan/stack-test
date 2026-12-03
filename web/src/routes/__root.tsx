import type { QueryClient } from '@tanstack/react-query'
import { Link, Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

// Typage du contexte partagé par toutes les routes (voir main.tsx).
export type RouterContext = { queryClient: QueryClient }

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: () => <p className="text-zinc-400">Page introuvable.</p>,
})

function RootLayout() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <nav className="mb-10 flex gap-6 text-sm">
        <Link to="/" className="text-zinc-400 [&.active]:text-amber-400">
          Accueil
        </Link>
        <Link to="/todos" className="text-zinc-400 [&.active]:text-amber-400">
          Todos
        </Link>
      </nav>

      <Outlet />

      {import.meta.env.DEV && (
        <>
          <TanStackRouterDevtools position="bottom-right" />
          <ReactQueryDevtools buttonPosition="bottom-left" />
        </>
      )}
    </div>
  )
}
