---
name: write-tests
description: Add Vitest, Testing Library and MSW coverage for Honcho Panel hooks and components.
---

Use synthetic data. No live server or credentials are needed. Place feature tests
beside their hook or component. See src/test/workspace.test.ts for cross-feature cases.

- Import Vitest helpers explicitly. Use createQueryWrapper from src/test/query.tsx
  once per case. Rerender with the same client to exercise workspace or page transitions.
  The wrapper uses gcTime 0. Set an appropriate test cache lifetime before seeding
  inactive entries for invalidation assertions.
- Register MSW handlers with server.use from src/test/setup.ts. Setup blocks unhandled
  requests, records requests and resets handlers and storage. Match window.location.origin
  in development. A proxy-mode test does not cover production URL selection.
- Exercise real SDK conversion with snake_case fixtures. For SDK timeout signals
  use the native AbortController setup in src/test/workspace.test.ts when needed.
  Reset the client for tests that depend on workspace initialization.
- Check request sequence, method and payload when a read might write. See
  src/features/conclusions/hooks.test.ts for a workspace-wide list with no peer creation.
  Distinguish empty results from errors and check unaffected cache entries after writes.

Run a focused case with `npm test -- src/test/workspace` or the affected feature path.
Use `npm run test:watch` while iterating and `npm run verify` for the full check.
