/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origin of the guild node API, e.g. https://node.example.com (empty = same origin) */
  readonly VITE_API_URL?: string;
}
