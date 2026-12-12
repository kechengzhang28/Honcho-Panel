# Contributing to Honcho-Panel

Honcho-Panel is a React and TypeScript dashboard. We use `dev` for integration and `main` for stable releases.

The [architecture diagrams](docs/ARCHITECTURE.md) show how the browser reaches Honcho and how the SDK and query cache fit together.

## Run locally

Use Node.js 24. Run Honcho separately for live data. From the repository root, install the locked dependencies and start Vite.

```bash
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173).

The development server proxies `/health` and `/v3` to `http://localhost:8000` by default. To use another Honcho server, set `VITE_PROXY_TARGET` in `.env.local` and restart Vite. The address saved in **Settings** applies to production builds. See [.env.local.example](.env.local.example) for available options.

## Optional Honcho CLI

The [official CLI](https://honcho.dev/docs/v3/documentation/reference/cli) lets you compare
panel results with a development server. The panel and its tests run without it.
With [uv](https://docs.astral.sh/uv/) installed, run `uv tool install honcho-cli` once.

Point the CLI at the same API as the panel. It does not read the panel's Settings
or Vite proxy configuration. For example, in a separate PowerShell session with
a local test server, list the workspaces and compare them with the sidebar.

```powershell
$env:HONCHO_BASE_URL = "http://127.0.0.1:8000"
honcho workspace list --json
```

The [official agent skill](https://github.com/plastic-labs/honcho/blob/0be37c2f0b4c4b1b9ee331914259e1ef90ef11c4/skills/honcho-cli/SKILL.md)
provides usage guidance separately from the executable. To install it in a fresh checkout,
save the linked file's raw contents as `.agents/skills/honcho-cli/SKILL.md`.
This directory is ignored by Git. Keep credentials and CLI output with private data out of commits.

## Check your changes

| Command | Purpose |
| --- | --- |
| `npm test` | Run Vitest with mocked API responses. No live Honcho server is needed. |
| `npm run check` | Check TypeScript without building. |
| `npm run build` | Check TypeScript and build static files in `dist/`. |
| `npm run verify` | Run Biome, translation checks, tests, and the production build. |

Run `npm run verify` before submitting code changes. For UI changes, include the route and steps a reviewer can use to check the result.

See [project conventions](AGENTS.md) for code organization and [API usage](docs/API.md) for request behavior and SDK side effects.
