import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return (
    <section className="space-y-3">
      <h1 className="text-3xl font-semibold">TanStack × Laravel Go</h1>
      <p className="text-zinc-400">
        SPA React (TanStack Router + Query) qui consomme une API JSON Laravel Go.
      </p>
    </section>
  )
}
