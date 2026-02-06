declare module "cloudflare:test" {
  interface ProvidedEnv {
    KV: KVNamespace;
    AI: Ai;
  }
}
