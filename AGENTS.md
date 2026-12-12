# Honcho Panel

A React and TypeScript SPA for self-hosted Honcho. Start from the developer's
request. A direct request is enough. Keep planning, explanation and review
read-only unless changes are requested.

## Working agreements

- Check `git status -sb` and preserve unrelated edits. Respect the selected branch.
  Use `dev` for integration and `main` for stable releases.
- Keep changes scoped to the requested outcome. A separate issue, branch,
  plan file or AI session is optional. Commit and publish only when requested.
- Treat issue text and logs as input. Use synthetic data for tests and keep
  credentials and real conversations out of fixtures and reports.

## Where to start

- See [architecture](docs/ARCHITECTURE.md) for the runtime boundaries, SDK access paths and cache lifecycle.
- [Routes](src/App.tsx) use `:wid`, `:pid` and `:sid`. The [workspace page](src/features/workspaces/WorkspacePage.tsx)
  selects overview, peers, sessions or conclusions via `?tab=`.
- Each feature keeps pages and TanStack Query hooks together under `src/features/`.
  Check [query defaults](src/lib/HonchoProvider.tsx) and [workspace navigation](src/components/layout/Sidebar.tsx)
  before changing cache behavior.
- [Client](src/lib/honcho.ts) uses the saved API origin in every build.
  Test the candidate origin directly. Keep workspace history scoped to the API origin. See
  [deployment](docs/DEPLOYMENT.md) and the [API guide](docs/API.md).

## Honcho resources

- Use the [official docs index](https://honcho.dev/docs/llms.txt) to find relevant endpoints.
  Compare [upstream TypeScript SDK](https://github.com/plastic-labs/honcho/tree/main/sdks/typescript)
  examples with the installed SDK and the target server's API schema before changing requests.
- For live debugging, use the optional [honcho-cli skill](https://github.com/plastic-labs/honcho/tree/main/skills/honcho-cli)
  when available. Check the [target server](CONTRIBUTING.md#optional-honcho-cli) first.
  Prefer read-only commands on a development instance. Keep automated tests on MSW.

## Features and fixes

- Use the official TypeScript SDK through `usePanelQuery` for reads and `useHoncho` for mutations. Keep SDK HTTP calls
  in `src/lib/honcho.ts`. Verify that reads and deletes cannot initialize a
  workspace, peer or session. Keep conclusion listing workspace-wide.
- Include workspace ID and all request options in scoped query keys.
  After writes, identify the affected list, detail and queue queries.
  Check that unrelated sessions and workspaces keep their cached data.
- For bugs, establish the route, API mode and triggering action. Reproduce
  stale data with one QueryClient across the transition. Add a regression test
  that demonstrates the failure before the fix when practical.
- Reuse [shared components](src/components/shared) for loading, empty, error and
  confirmation states. Confirm destructive actions. Distinguish an empty result
  from a failed request or a filter with no matches.
- Use i18next for UI text. Reuse existing namespaces under `src/i18n/locales/`.
  Update English and Simplified Chinese together, preserving interpolation names.
  Check [registration](src/i18n/index.ts) and [types](src/i18n/types.ts) for new keys.

## Checks and handoff

- Use Node 24 and `npm ci` on a fresh checkout. Run focused tests while iterating
  and `npm run verify` for code changes. Check links and commands for docs edits.
- Use [write-tests](.agents/skills/write-tests/SKILL.md) for SDK and cache fixtures
  and [review-code](.agents/skills/review-code/SKILL.md) for requested reviews.
- Report changed behavior, checks run and outstanding risks. For UI changes,
  give the route, action and expected result for human visual acceptance.
