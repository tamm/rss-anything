# Contributing

Thanks for your interest in contributing to rss-anything!

## Development Setup

1. Fork and clone the repo
2. `npm install`
3. Copy the example configs:
   ```bash
   cp wrangler.toml.example wrangler.toml
   cp .env.example .env
   ```
4. Create a KV namespace: `npx wrangler kv namespace create KV`
5. Update `wrangler.toml` with the KV namespace ID
6. Add your Cloudflare API token to `.env`
7. Set up the pre-commit hook to scan for secrets:
   ```bash
   git config core.hooksPath .githooks
   # Requires gitleaks: brew install gitleaks
   ```

## Running Tests

```bash
npm test             # Run all tests
npm run test:watch   # Watch mode
npm run typecheck    # Type-check
```

## Pull Requests

- Keep changes focused — one feature or fix per PR
- Add tests for new functionality
- Make sure `npm test` and `npm run typecheck` pass
- Write clear commit messages

## Code Style

- TypeScript strict mode — no `any` types (except the necessary Workers AI cast)
- No runtime dependencies — keep the worker lean
- Use HTMLRewriter for HTML parsing (it's built into the Workers runtime)
