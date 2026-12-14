# Changelog

## 1.0.0

Honcho Panel is a browser-based dashboard for self-hosted Honcho v3. It supports English and Simplified Chinese.

### Highlights

- Switch workspaces, review queue progress and follow failed tasks to matching sessions.
- Browse peer profiles, cards, scope membership and backfill status. Switching tabs within a peer keeps pending chat replies and restores drafts after failures.
- Read session summaries and paginated conversations. Search and filter conclusions across observers on the current page.
- Copy selections or confirm deletion of sessions and conclusions. Each batch runs up to four requests at once, reports progress and leaves failed items selected for a manual retry.
- Keep workspace history and cached results separate when changing API servers.

### Deployment and upgrade

Serve the contents of `honcho-panel-v1.0.0.zip` at the site root with an SPA fallback to `index.html`, or build the Docker image from the release source. The panel needs a separate Honcho server. See the [deployment guide](docs/DEPLOYMENT.md) for CORS and same-origin proxy setup.

The panel requires no database migration. When the panel origin changes, re-enter the API origin in Settings. Honcho Cloud credentials are unsupported.
