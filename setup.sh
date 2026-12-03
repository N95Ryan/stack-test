#!/usr/bin/env bash
# Crée l'API Laravel Go, y applique l'overlay du starter, installe le front.
# Prérequis : Go 1.27+, Laravel CLI (https://laravel.com/go/docs/installation), Bun.
set -euo pipefail
cd "$(dirname "$0")"

command -v laravel >/dev/null || { echo "❌ Laravel CLI introuvable (laravel.com/go/docs/installation)"; exit 1; }
command -v bun >/dev/null || { echo "❌ Bun introuvable"; exit 1; }

# 1. Squelette officiel Laravel Go (interactif : choisis PostgreSQL).
if [ ! -f api/go.mod ]; then
  laravel new api --go
fi

# 2. Fichiers du starter (route API, handlers, modèle, migration, tests).
cp -R api-overlay/. api/

# 3. Enregistre la migration dans migrations.All si elle n'y est pas déjà.
MIG=api/database/migrations/migrations.go
if ! grep -q create_todos_table "$MIG"; then
  sed -i.bak '/var All = \[\]db.Migration{/a\
	{Name: "2026_12_03_000000_create_todos_table", Run: createTodosTable},
' "$MIG"
  rm -f "$MIG.bak"
fi

# 4. Front.
(cd web && bun install)

cat <<'EOF'

✅ Prêt.
  docker compose up -d          # PostgreSQL
  cd api && laravel migrate     # tables
  cd api && laravel dev         # API → http://127.0.0.1:8000
  cd web && bun dev             # Front → http://localhost:3000
EOF
