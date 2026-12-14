# Changelog

## 1.0.0 (unreleased)

Honcho Panel supports self-hosted Honcho v3 with English and Simplified Chinese interfaces.

- Monitor queue failures by session and inspect peer memories, scopes and backfill progress.
- Keep chat replies and drafts across peer tab changes. Switching servers isolates cached data and workspace history.
- Browse session summaries and filter conclusions on the current page.
- Delete sessions or conclusions with up to four concurrent requests per batch. Track progress and retry failed items.

### Deployment and upgrade

[Deployment options](docs/DEPLOYMENT.md) include Compose, a static ZIP and Linux AMD64/ARM64 images. No panel database migration is required. If the panel origin changes, re-enter the API address in Settings. Honcho Cloud sign-in is unsupported.
