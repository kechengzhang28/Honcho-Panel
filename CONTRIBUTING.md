# Contributing to Honcho-Panel

Honcho-Panel is a React and TypeScript dashboard. We use `dev` for integration and `main` for stable releases.

## Run locally

Use Node.js 24. From the repository root, install the locked dependencies and start Vite.

```bash
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173).

The development server proxies `/health` and `/v3` to `http://localhost:8000` by default. To use another Honcho server, set `VITE_PROXY_TARGET` in `.env.local` and restart Vite. The address saved in **Settings** applies to production builds. See [.env.local.example](.env.local.example) for available options.

## Check your changes

| Command | Purpose |
| --- | --- |
| `npm test` | Run Vitest with mocked API responses. No live Honcho server is needed. |
| `npm run check` | Check TypeScript without building. |
| `npm run build` | Check TypeScript and build static files in `dist/`. |
| `npm run verify` | Run Biome, translation checks, tests, and the production build. |

Run `npm run verify` before submitting code changes. For UI changes, include the route and steps a reviewer can use to check the result.

See [project conventions](AGENTS.md) for code organization and [API usage](docs/API.md) for request behavior and SDK side effects.
