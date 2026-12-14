# honcho-panel

A lightweight, browser-based dashboard for inspecting and managing your self-hosted [Honcho](https://github.com/plastic-labs/honcho) server. Switch between workspaces, monitor the processing queue, read conversation histories, and inspect what Honcho has learned about each peer — all with no separate application backend.

[Quick start](#quick-start) · [Deployment guide](docs/DEPLOYMENT.md) · [Architecture](docs/ARCHITECTURE.md) · [API usage](docs/API.md) · [Contributing](CONTRIBUTING.md)

![honcho-panel workspace overview showing session and peer counts, recent sessions, and live queue status](docs/images/overview.png)

## Features

- **Workspaces & queue monitoring** — Switch between workspaces from the sidebar, view session and peer totals, jump into recent sessions, and track processing queue progress in real time.
- **Peers** — Inspect peer representations and profile cards, or query a peer in chat. Enable **Show scopes** to browse scope metadata, member sessions and backfill status.
- **Sessions** — Read short and detailed summaries and browse paginated message histories in chronological order.
- **Conclusions** — Review workspace-wide conclusions across all observers, filter the loaded page by text or observed peer, and sort by age.
- **Bulk actions** — Copy selected IDs or conclusion text. Confirm single or batch deletion of sessions and conclusions, follow progress, and retry failed items.
- **Bilingual & zero-backend** — Runs entirely in the browser with English and Simplified Chinese interfaces. Reads and deletes never auto-create missing workspaces, peers, or sessions.

<details>
<summary><strong>More screenshots</strong> (Peer detail, Session history, Conclusions)</summary>

<br>

**Peer representation, card, and chat**

![Peer detail page displaying a peer representation with tabs for Card and Chat](docs/images/peer-detail.png)

**Session summary and message history**

![Session view displaying a session summary above chronological conversation messages](docs/images/session-view.png)

**Workspace-wide conclusions**

![Conclusions page showing search, observed peer filter, sort control, and linked resources](docs/images/conclusions.png)

</details>

## Quick start

### Prerequisites

- A running self-hosted Honcho API (v3)
- Docker with Docker Compose (for the containerized setup), or Node.js 24 (for [local development](CONTRIBUTING.md#run-locally))

> [!NOTE]
> The included `docker-compose.yml` runs **only** honcho-panel. Your Honcho API, deriver, PostgreSQL, and Redis services run separately.

### 1. Start the panel

```bash
git clone https://github.com/kechengzhang28/honcho-panel.git
cd honcho-panel
docker compose up -d --build
```

### 2. Connect to your Honcho server

1. Open the panel at [http://localhost:8080](http://localhost:8080) and open **Settings** in the bottom-left sidebar.
2. Enter your Honcho API's HTTP or HTTPS origin (for example `http://localhost:8000` for a local server). Leave off path suffixes such as `/v3`.
3. If the panel and API run on different origins, allow the panel's address in [Honcho's CORS settings](docs/DEPLOYMENT.md#cross-origin-access).
4. Click **Test** to verify the connection, then **Save** the address.
5. Pick a workspace in the sidebar. honcho-panel remembers your last selected workspace per server origin.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Changelog](CHANGELOG.md) | Release highlights and upgrade notes |
| [Deployment guide](docs/DEPLOYMENT.md) | Docker Compose, static hosting, Nginx same-origin reverse proxy, CORS setup, and troubleshooting |
| [Architecture](docs/ARCHITECTURE.md) | System boundaries, SDK data access, URL routing, and query cache lifecycle |
| [API usage](docs/API.md) | Honcho v3 endpoints, request timeouts, retry rules, error handling, and conclusions pagination |
| [Contributing](CONTRIBUTING.md) | Local Node.js 24 setup, optional `honcho-cli` workflow, test commands, and PR checklist |

## License

[MIT](LICENSE) © [Kecheng Zhang](https://github.com/kechengzhang28)
