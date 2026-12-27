interface ImportMetaEnv {
  /** Google sign-in Client ID (specs/stage-3.md). Not a secret: only VITE_ variables reach the browser. */
  readonly VITE_GOOGLE_CLIENT_ID?: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
