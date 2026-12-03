/// <reference types="vite/client" />

interface ImportMetaEnv {
  // URL de l'API en prod (ex. https://api.example.com). Vide en dev : Vite relaie /api.
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
