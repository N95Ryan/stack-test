# TanStack × Laravel Go — starter

React SPA (TanStack Router + Query) consuming a Laravel Go JSON API. Two separate apps in a single repo, connected by an HTTP/JSON contract.

```
.
├── web/                 # Frontend: Vite 8, React 19, TanStack Router + Query, Tailwind 4
├── api-overlay/         # Starter files to drop onto a `laravel new --go` project
├── api/                 # (created by setup.sh) the Laravel Go API
├── docs/adr/            # Architecture decisions
├── docker-compose.yml   # Local PostgreSQL
└── setup.sh             # Creates api/, applies the overlay, installs web/
```

## Getting started

Requirements: Go 1.27+, [Laravel CLI](https://laravel.com/go/docs/installation), Bun, Docker.

```bash
./setup.sh                    # laravel new api --go + overlay + bun install
docker compose up -d          # PostgreSQL
# api/.env → DATABASE_URL=postgres://app:app@127.0.0.1:5432/app?sslmode=disable
cd api && laravel migrate
```

Two panes:

```bash
cd api && laravel dev         # API      → http://127.0.0.1:8000
cd web && bun dev             # Frontend → http://localhost:3000
```

API tests: `cd api && go test -race ./...` · Frontend typecheck: `cd web && bun run typecheck`

## Architecture

```
 Browser ── http://localhost:3000
     │
     ▼
 ┌────────────── web/ (SPA) ──────────────┐
 │ TanStack Router  → which page, which   │
 │                    data (loaders)      │
 │ TanStack Query   → server cache,       │
 │                    optimistic mutations│
 │ lib/api.ts       → fetch + ApiError    │
 └─────────────┬──────────────────────────┘
               │ /api/*  (Vite proxy in dev, VITE_API_URL in prod)
               ▼
 ┌────────────── api/ (Laravel Go) ───────┐
 │ routes/api.go    → stateless, /api,    │
 │                    JSON errors         │
 │ handlers/todos   → 1 function / action │
 │   r.Validate     → 422 if invalid      │
 │ models/todo.go   → struct = table      │
 │ migrations       → compiled into the   │
 │                    binary              │
 └─────────────┬──────────────────────────┘
               ▼
          PostgreSQL
```

### Request flow: opening `/todos`

1. **Router** matches `/todos` and runs its `loader`. With `defaultPreload: 'intent'`, this starts as soon as the link is hovered.
2. The loader calls `queryClient.ensureQueryData(todosQuery())`: if the cache is fresh, nothing is sent; otherwise `GET /api/todos`.
3. Vite forwards the request to `:8000`. Laravel Go runs the global middleware, then the `api` group (empty), then `todos.Index`.
4. `model.Query[models.Todo]().Latest(...).Get(r)` returns a `[]models.Todo`, serialized through its `json` tags.
5. The component reads the cache with `useSuspenseQuery`: the data is already there, so there's no loading state to handle.

### Mutation: checking a todo

`useToggleTodo` updates the cache **before** the response (optimistic), sends `PATCH /api/todos/{id}`, rolls back on error, then invalidates the list to resync. On the Go side, `UpdateTodo` uses `validation.Sometimes`: only the fields that were sent are validated and written.

### The contract

| Method | Route | Handler | Response |
|---|---|---|---|
| GET | `/api/todos` | `todos.Index` | 200 `Todo[]` |
| POST | `/api/todos` | `todos.Store` | 201 `Todo` · 422 |
| GET | `/api/todos/{todo}` | `todos.Show` | 200 · 404 |
| PATCH | `/api/todos/{todo}` | `todos.Update` | 200 · 404 · 422 |
| DELETE | `/api/todos/{todo}` | `todos.Destroy` | 204 · 404 |

422 error: `{ "message": "...", "errors": { "title": ["..."] } }`, read by `ApiError` in `web/src/lib/api.ts`.

The `Todo` type is written twice (Go struct + TS type). That's the cost of two separate apps; see the ADR for options if it grows.

### Adding a resource

- **API**: `models/x.go` → `laravel make:migration create_xs_table` → `handlers/xs/` → `route.Resource("xs", ...)` in `routes/api.go`.
- **Frontend**: `src/features/xs/api.ts` (types, `queryOptions`, mutations) → `src/routes/xs.tsx` (the plugin regenerates `routeTree.gen.ts`).

## Production

- **Frontend**: `bun run build` → static `web/dist/` (Cloudflare Workers/Pages, etc.). Set `VITE_API_URL=https://api.example.com` at build time.
- **API**: a single binary. `go build -ldflags="-s -w" -o app .` then `./app migrate --force`. Health check at `/up`.
- **CORS**: by default, `HandleCORS` lets any origin call `/api/*`. In production, restrict it in `api/bootstrap/app.go`:

```go
Middleware: func(m *laravel.Middleware, cfg *config.Config) {
    // ...existing middleware
    m.Replace(middleware.HandleCORS{
        Paths:          []string{"api/*"},
        AllowedOrigins: []string{"https://app.example.com"},
        MaxAge:         time.Hour,
    })
},
```

## Not included

- **Auth**: the API is stateless and public. Add it as needed (middleware on a route group).
- **Inertia part of `api/`**: `laravel new --go` also generates `resources/js` and an internal Vite setup for Inertia. It isn't used here; you can keep it or strip it out.

## Status

- `web/`: build, typecheck and full flow (list, create, 422 error, check, delete) verified against a mock of the contract above.
- `api-overlay/`: written from the Laravel Go docs (beta of Dec 2, 2026), **not compiled** because Go 1.27 wasn't available in the generation environment. If `go build` complains, the likely suspects are the signatures the docs don't show in full: `model.FromRoute` (value or pointer), `web.Created` / `web.NoContent`, and the test helpers `PostJSON` / `AssertJSONPath`.