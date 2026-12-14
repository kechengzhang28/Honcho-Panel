# honcho-panel

A lightweight, browser-based dashboard for inspecting and managing your self-hosted [Honcho](https://github.com/plastic-labs/honcho) server. Switch between workspaces, monitor the processing queue, read conversation histories, and inspect what Honcho has learned about each peer — all with no separate application backend.

[Quick start](#quick-start) · [Deployment guide](docs/DEPLOYMENT.md) · [Architecture](docs/ARCHITECTURE.md) · [API usage](docs/API.md) · [Contributing](CONTRIBUTING.md)

![Workspace overview showing session and peer counts, recent sessions, queue status and error records](docs/images/overview.png)

*Screenshots use synthetic data from a demo workspace.*

## Features

- **Workspaces & queue monitoring** — Switch between workspaces from the sidebar, view session and peer totals, jump into recent sessions, and inspect session-level failures. Overview refreshes the queue every 15 seconds in the foreground.
- **Peers** — Inspect peer representations and profile cards, or query a peer in chat. Enable **Show scopes** to browse scope metadata, member sessions and backfill status.
- **Sessions** — Read short and detailed summaries and browse paginated message histories in chronological order.
- **Conclusions** — Review workspace-wide conclusions across all observers, filter the loaded page by text or observed peer, and sort by age.
- **Bulk actions** — Copy selected IDs or conclusion text. Confirm single or batch deletion of sessions and conclusions, follow progress, and retry failed items.
- **Browser-only panel** — Runs entirely in the browser with English and Simplified Chinese interfaces. Reads and deletes never auto-create missing workspaces, peers, or sessions.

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

- A self-hosted Honcho v3 API reachable from your browser, directly or through a reverse proxy. The panel has no API key field or Honcho Cloud sign-in.
- Docker with Docker Compose (for the containerized setup), or Node.js 24 (for [local development](CONTRIBUTING.md#run-locally))

> [!NOTE]
> The included `docker-compose.yml` runs **only** honcho-panel. Your Honcho API, deriver, PostgreSQL, and Redis services run separately.

### 1. Start the panel

Build from source with Docker Compose. This works without a published image or release archive.

```bash
git clone https://github.com/kechengzhang28/honcho-panel.git
cd honcho-panel
docker compose up -d --build
```

For a published version, you can also [run the Docker Hub image](docs/DEPLOYMENT.md#docker-hub) or [serve the release ZIP](docs/DEPLOYMENT.md#static-hosting). Check the release for available assets and the image namespace.

### 2. Connect to your Honcho server

1. Open the panel at [http://localhost:8080](http://localhost:8080) and open **Settings** in the bottom-left sidebar.
2. Enter your Honcho API's HTTP or HTTPS origin (for example `http://localhost:8000` for a local server). Leave off path suffixes such as `/v3`.
3. If the panel and API run on different origins, allow the panel's address in [Honcho's CORS settings](docs/DEPLOYMENT.md#cross-origin-access).
4. Click **Test Connection** to check `/health`. If you changed the address, click **Save**. Choose **Open workspace** to check that workspace listing also works.
5. Pick a workspace in the sidebar. honcho-panel remembers your last selected workspace per server origin.

## Browsing and editing

- Search on Peers, Sessions and Conclusions applies to the current page. Filters travel in the URL, so check it before sharing a link.
- Peer chat history and unsent text survive tab changes within one peer. Leaving the detail page or reloading clears them.
- Use a development workspace to try deletion. Confirming a batch sends a separate request for each selected item. Successful deletions remain in effect if another item fails.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Design guide](DESIGN.md) | Layout, shared components and visual checks |
| [Roadmap](ROADMAP.md) | Proposed diagnostics and current limits |
| [Changelog](CHANGELOG.md) | Release highlights and upgrade notes |
| [Deployment guide](docs/DEPLOYMENT.md) | Docker Compose, static hosting, Nginx same-origin reverse proxy, CORS setup, and troubleshooting |
| [Architecture](docs/ARCHITECTURE.md) | System boundaries, SDK data access, URL routing, and query cache lifecycle |
| [API usage](docs/API.md) | Honcho v3 endpoints, request timeouts, retry rules, error handling, and conclusions pagination |
| [Contributing](CONTRIBUTING.md) | Local Node.js 24 setup, optional `honcho-cli` workflow, test commands, and PR checklist |

## License

[MIT](LICENSE) © [Kecheng Zhang](https://github.com/kechengzhang28)
