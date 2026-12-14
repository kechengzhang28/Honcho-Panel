# Contributing to honcho-panel

Thank you for your interest in contributing! honcho-panel is a React and TypeScript SPA for self-hosted Honcho servers.

- **Branch workflow** — We use `dev` for ongoing integration and `main` for stable releases.
- **Before diving in** — Read the [architecture guide](docs/ARCHITECTURE.md) to see how the browser reaches Honcho and how the SDK and TanStack Query cache fit together, plus [project conventions](AGENTS.md) for codebase rules.

## Run locally

### Prerequisites

- **Node.js 24** (pinned in [.nvmrc](.nvmrc))
- A running Honcho API if you want live data (automated tests run against mocked responses)

### Install and start Vite

From the repository root:

```bash
npm ci
npm run dev
```

Open the URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). To require that port, run `npm run dev -- --port 5173 --strictPort`. See [local development](docs/DEPLOYMENT.md#local-development) for hostname settings.

The browser talks to Honcho directly in both development and production. Open **Settings**, use **Test Connection** on your API origin (default `http://localhost:8000`), and click **Save** if the address changed. Make sure the exact Vite origin is allowed in [Honcho's CORS configuration](docs/DEPLOYMENT.md#cross-origin-access). Changing the API address takes effect immediately without restarting Vite.

## Project layout

```text
src/
├── App.tsx                  # Routes (:wid, :pid, :sid) and top-level error boundary
├── components/
│   ├── layout/              # Shell, sidebar, and workspace switcher
│   ├── shared/              # Reusable loading, empty, error, pagination, and delete UI
│   └── ui/                  # Base Radix/Tailwind primitives
├── features/                # Feature pages paired with sibling TanStack Query hooks.ts
│   ├── workspaces/          # Workspace entry, tabs container, overview, and queue status
│   ├── peers/               # Peer list, representation, card, and chat
│   ├── sessions/            # Session list, summaries, and paginated message history
│   ├── conclusions/         # Workspace-wide conclusions list and local filters
│   └── settings/            # API origin configuration, health probe, and language switcher
├── i18n/                    # i18next registration, types, and en / zh-CN locale files
├── lib/                     # SDK client (honcho.ts), provider, query keys, navigation, selection and deletion
└── test/                    # Vitest setup, MSW fixtures, SDK and cache isolation tests
```

### Data access and UI conventions

Use [query keys](src/lib/queryKeys.ts) for reads and cache operations. Follow the [cache lifecycle](docs/ARCHITECTURE.md#state-and-cache-boundaries) when adding writes. Share list deletion state through [useListDeletion](src/lib/useListDeletion.ts) and confirmation UI through [ConfirmDialog](src/components/shared/ConfirmDialog.tsx). Keep live debugging separate from automated tests, which use [MSW](src/test/setup.ts) and synthetic data.

See the [design guide](DESIGN.md) for responsive behavior and [translation checks](scripts/check-i18n.mjs) for key and interpolation validation.

## Optional Honcho CLI

The [official Honcho CLI](https://honcho.dev/docs/v3/documentation/reference/cli) is useful for comparing panel views against a live development server. The panel and its test suite do not require it.

With [uv](https://docs.astral.sh/uv/) installed, install the CLI once:

```bash
uv tool install honcho-cli
```

Point the CLI at the same API origin as the panel (it does not read the panel's browser Settings). For example, to list workspaces from a local test server and compare them with the sidebar:

**PowerShell**

```powershell
$env:HONCHO_BASE_URL = "http://127.0.0.1:8000"
honcho workspace list --json
```

**Bash / Zsh**

```bash
HONCHO_BASE_URL="http://127.0.0.1:8000" honcho workspace list --json
```

If you use an AI coding assistant, the [official agent skill](https://github.com/plastic-labs/honcho/blob/0be37c2f0b4c4b1b9ee331914259e1ef90ef11c4/skills/honcho-cli/SKILL.md) documents CLI usage separately from the executable. In a fresh checkout, save its raw contents to `.agents/skills/honcho-cli/SKILL.md` (this path is ignored by Git). Never commit credentials or CLI output containing private data.

## Check your changes

| Command | Purpose |
| --- | --- |
| `npm run verify` | Run the full check suite: Biome lint, translation checks, Vitest tests, and production build. |
| `npm test` | Run Vitest once with MSW-mocked API responses (no live Honcho server needed). |
| `npm run test:watch` | Run Vitest in watch mode while iterating. |
| `npm run check` | Type-check TypeScript without emitting files. |
| `npm run lint` | Run Biome checks across `src/` and `scripts/`. |
| `npm run format` | Format files in `src/` with Biome. |
| `npm run check:i18n` | Verify English and Simplified Chinese translation key parity. |
| `npm run build` | Type-check and build production assets into `dist/`. |

## Release checklist

1. Update `package.json`, both root version fields in `package-lock.json` and the [changelog](CHANGELOG.md). Replace the unreleased marker when preparing the final release notes.
2. Run `npm run verify`, `npm audit` and `docker compose config --quiet`. Check the version displayed under **Settings → About**.
3. Follow the [maintainer release steps](docs/DEPLOYMENT.md#maintainer-release-steps) after merging into `main`. The GitHub Release stays in draft until a maintainer publishes it. Docker Hub publication runs independently.

## Pull request checklist

- Run `npm run verify` and confirm all checks pass.
- Update both `src/i18n/locales/en/` and `src/i18n/locales/zh-CN/` together for any UI copy changes, preserving interpolation variables.
- Add or update regression tests for bug fixes and SDK/cache changes.
- For UI changes, include the route, actions, and expected result (plus screenshots when helpful) so reviewers can verify visually.

See [API usage](docs/API.md) for request behavior and SDK side effects, and [project conventions](AGENTS.md) for detailed engineering guidelines.
