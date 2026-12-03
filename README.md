# TanStack × Laravel Go — starter

SPA React (TanStack Router + Query) qui consomme une API JSON Laravel Go. Deux apps séparées dans un même repo, reliées par un contrat HTTP/JSON.

```
.
├── web/                 # Front : Vite 8, React 19, TanStack Router + Query, Tailwind 4
├── api-overlay/         # Fichiers du starter à poser sur un projet `laravel new --go`
├── api/                 # (créé par setup.sh) l'API Laravel Go
├── docs/adr/            # Décisions d'architecture
├── docker-compose.yml   # PostgreSQL local
└── setup.sh             # Crée api/, applique l'overlay, installe web/
```

## Démarrage

Prérequis : Go 1.27+, [Laravel CLI](https://laravel.com/go/docs/installation), Bun, Docker.

```bash
./setup.sh                    # laravel new api --go + overlay + bun install
docker compose up -d          # PostgreSQL
# api/.env → DATABASE_URL=postgres://app:app@127.0.0.1:5432/app?sslmode=disable
cd api && laravel migrate
```

Deux panes :

```bash
cd api && laravel dev         # API      → http://127.0.0.1:8000
cd web && bun dev             # Front    → http://localhost:3000
```

Tests API : `cd api && go test -race ./...` · Typecheck front : `cd web && bun run typecheck`

## Architecture

```
 Navigateur ── http://localhost:3000
     │
     ▼
 ┌────────────── web/ (SPA) ──────────────┐
 │ TanStack Router  → quelle page, quelles│
 │                    données (loaders)   │
 │ TanStack Query   → cache serveur,      │
 │                    mutations, optimiste│
 │ lib/api.ts       → fetch + ApiError    │
 └─────────────┬──────────────────────────┘
               │ /api/*  (proxy Vite en dev, VITE_API_URL en prod)
               ▼
 ┌────────────── api/ (Laravel Go) ───────┐
 │ routes/api.go    → stateless, /api,    │
 │                    erreurs en JSON     │
 │ handlers/todos   → 1 fonction / action │
 │   r.Validate     → 422 si invalide     │
 │ models/todo.go   → struct = table      │
 │ migrations       → compilées dans le   │
 │                    binaire             │
 └─────────────┬──────────────────────────┘
               ▼
          PostgreSQL
```

### Flux d'une requête : ouvrir `/todos`

1. **Router** matche `/todos` et lance son `loader`. Avec `defaultPreload: 'intent'`, ça démarre dès le survol du lien.
2. Le loader appelle `queryClient.ensureQueryData(todosQuery())` : si le cache est frais, rien ne part ; sinon `GET /api/todos`.
3. Vite relaie vers `:8000`. Laravel Go passe les middleware globaux, puis le groupe `api` (vide), puis `todos.Index`.
4. `model.Query[models.Todo]().Latest(...).Get(r)` renvoie un `[]models.Todo`, sérialisé via les tags `json`.
5. Le composant lit le cache avec `useSuspenseQuery` : les données sont déjà là, pas d'état de chargement à gérer.

### Mutation : cocher un todo

`useToggleTodo` met à jour le cache **avant** la réponse (optimiste), envoie `PATCH /api/todos/{id}`, rollback si erreur, puis invalide la liste pour resynchroniser. Côté Go, `UpdateTodo` utilise `validation.Sometimes` : seuls les champs envoyés sont validés et écrits.

### Le contrat

| Méthode | Route | Handler | Réponse |
|---|---|---|---|
| GET | `/api/todos` | `todos.Index` | 200 `Todo[]` |
| POST | `/api/todos` | `todos.Store` | 201 `Todo` · 422 |
| GET | `/api/todos/{todo}` | `todos.Show` | 200 · 404 |
| PATCH | `/api/todos/{todo}` | `todos.Update` | 200 · 404 · 422 |
| DELETE | `/api/todos/{todo}` | `todos.Destroy` | 204 · 404 |

Erreur 422 : `{ "message": "...", "errors": { "title": ["..."] } }`, lue par `ApiError` dans `web/src/lib/api.ts`.

Le type `Todo` est écrit deux fois (struct Go + type TS). C'est le prix de deux apps séparées ; voir l'ADR pour les options si ça grossit.

### Ajouter une ressource

- **API** : `models/x.go` → `laravel make:migration create_xs_table` → `handlers/xs/` → `route.Resource("xs", ...)` dans `routes/api.go`.
- **Front** : `src/features/xs/api.ts` (types, `queryOptions`, mutations) → `src/routes/xs.tsx` (le plugin régénère `routeTree.gen.ts`).

## Production

- **Front** : `bun run build` → `web/dist/` statique (Cloudflare Workers/Pages, etc.). Définir `VITE_API_URL=https://api.example.com` au build.
- **API** : un seul binaire. `go build -ldflags="-s -w" -o app .` puis `./app migrate --force`. Health check sur `/up`.
- **CORS** : par défaut `HandleCORS` laisse n'importe quelle origine appeler `/api/*`. En prod, restreins-le dans `api/bootstrap/app.go` :

```go
Middleware: func(m *laravel.Middleware, cfg *config.Config) {
    // ...middleware existants
    m.Replace(middleware.HandleCORS{
        Paths:          []string{"api/*"},
        AllowedOrigins: []string{"https://app.example.com"},
        MaxAge:         time.Hour,
    })
},
```

## Ce qui n'est pas inclus

- **Auth** : l'API est stateless et publique. À ajouter selon ton besoin (middleware sur un groupe de routes).
- **Partie Inertia d'`api/`** : `laravel new --go` génère aussi `resources/js` et un Vite interne pour Inertia. Inutile ici, tu peux le laisser ou l'élaguer.

## Statut

- `web/` : build, typecheck et parcours complet (lister, créer, erreur 422, cocher, supprimer) vérifiés contre un mock du contrat ci-dessus.
- `api-overlay/` : écrit d'après la doc Laravel Go (beta du 2 déc. 2026), **pas compilé** faute de Go 1.27 dans l'environnement de génération. Si `go build` râle, les suspects sont les signatures non montrées en entier dans la doc : `model.FromRoute` (valeur ou pointeur), `web.Created` / `web.NoContent`, et les helpers de test `PostJSON` / `AssertJSONPath`.
