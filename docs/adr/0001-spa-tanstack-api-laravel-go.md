# ADR-0001 : SPA TanStack + API JSON Laravel Go

**Statut :** Accepté
**Date :** 2026-12-03
**Décideur :** Ryan

## Contexte

Front en React avec l'écosystème TanStack (Router, Query, et plus tard Form/Table). Back en Go avec Laravel Go, sorti en beta le 2 décembre 2026.

Laravel Go est pensé d'abord pour Inertia : le serveur Go route les pages et passe les props directement aux composants React, sans API. TanStack Router, lui, route côté client. Les deux modèles se recouvrent, il faut en choisir un.

## Décision

Deux apps séparées dans un même repo :

- `web/` : SPA Vite + React + TanStack Router + Query. Elle possède le routing et le cache.
- `api/` : Laravel Go en API JSON, routes dans `routes/api.go` uniquement, stateless.

Elles communiquent uniquement par HTTP/JSON sous `/api`.

## Options considérées

### A : SPA TanStack + API JSON (retenue)

| Dimension | Évaluation |
|---|---|
| Complexité | Moyenne : deux apps, un contrat à maintenir |
| Coût | Front statique quasi gratuit, API = un binaire |
| Scalabilité | Front et API se déploient et scalent séparément |
| Familiarité | Forte : même découpage que les autres projets (front/back) |

**Pour :** tout l'écosystème TanStack utilisable (Router typé, loaders, preload, devtools) ; API réutilisable par d'autres clients (mobile, scripts) ; front hébergeable sur un CDN.
**Contre :** types dupliqués Go/TS ; CORS et auth à gérer soi-même ; pas de SSR (SEO faible sur les pages publiques).

### B : Monolithe Inertia (Laravel Go + React)

| Dimension | Évaluation |
|---|---|
| Complexité | Faible : une app, pas d'API |
| Coût | Un seul déploiement |
| Scalabilité | Front et back couplés |
| Familiarité | Nouvelle façon de penser (routing serveur) |

**Pour :** chemin officiel de Laravel Go ; auth par session et CSRF fournis ; props typées sans couche API.
**Contre :** pas de TanStack Router (Inertia route) ; pas d'API réutilisable ; plus loin des habitudes actuelles.

### C : TanStack Start + API Laravel Go

**Pour :** SSR et SEO.
**Contre :** deux serveurs à faire tourner (Node + Go) pour un gain inutile sur une app derrière un login.

## Analyse

L'objectif est d'utiliser l'écosystème TanStack à fond, avec Go comme back. Seule l'option A le permet sans compromis. B est plus simple mais retire Router. C ajoute un runtime serveur pour du SSR qui n'est pas un besoin aujourd'hui.

## Conséquences

- **Plus simple :** tester l'API seule (`go test`), changer de front ou ajouter un client mobile, déployer le front sur un CDN.
- **Plus dur :** garder les types Go et TS alignés, configurer CORS en prod, mettre en place l'auth.
- **À revoir :**
  - Si le contrat grossit : générer les types TS depuis l'API (OpenAPI) plutôt que les écrire à la main.
  - Quand l'auth arrive : cookie de session (même domaine parent) ou token Bearer.
  - Laravel Go est en beta : vérifier les breaking changes avant chaque montée de version.
  - Si des pages publiques ont besoin de SEO : migrer vers TanStack Start (option C) sans toucher à l'API.

## Actions

1. [ ] Lancer `setup.sh`, vérifier que `api/` compile et que `go test ./...` passe.
2. [ ] Choisir et implémenter l'auth.
3. [ ] Restreindre CORS avant la mise en prod.
