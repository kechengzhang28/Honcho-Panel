# Verification

Use Node 24 from `.nvmrc` and install the lockfile with `npm ci`. Tests run in jsdom without a Honcho instance or credentials.

| Command | Purpose |
| --- | --- |
| `npm test -- src/features/conclusions` | Run the workspace listing regression |
| `npm test -- src/test/workspace` | Exercise SDK requests, pagination, workspace isolation and message cache invalidation |
| `npm test -- scripts/` | Exercise task orchestration and command routing without credentials or external calls |
| `npm run test:watch` | Iterate on tests |
| `npm run check:i18n` | Compare English and Simplified Chinese keys and interpolation variables |
| `npm run verify` | Check formatting, lint, types, translations, tests and production build |

## Adding coverage

Place `*.test.ts(x)` beside the implementation. Import Vitest helpers explicitly.
Use [createQueryWrapper](../src/test/query.tsx) once per test so rerenders share a cache and different cases remain isolated.
Register handlers with `server.use(...)` from [setup.ts](../src/test/setup.ts). Unhandled MSW requests are blocked. The setup resets handlers, recorded requests, rendered trees and local storage after each case.
Use `requests` to assert the exact method, path and payload when side effects matter.

In development, match `window.location.origin` for proxied requests. The [settings tests](../src/features/settings/hooks.test.ts) cover this mode. Production URL resolution and real browser layout require separate verification.
See the [conclusion tests](../src/features/conclusions/hooks.test.ts) for pagination, multiple observers and error cases.
