---
name: write-tests
description: Add Vitest, Testing Library and MSW coverage for Honcho Panel components or hooks.
---

Follow docs/TESTING.md. Use the real SDK conversion with typed snake_case fixtures. For workspace transitions, rerender the same hook with a changed ID and verify that data stays scoped. For reads with possible writes, assert the complete request sequence. Keep server errors distinct from successful empty responses.
