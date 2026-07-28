/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CSTR_MINT?: string
  readonly VITE_GENESIS?: string
  readonly VITE_MRCAT_API?: string
  readonly VITE_RPC_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
