# Honcho Panel

English · [简体中文](README.zh-CN.md)

[![Docker Hub](https://img.shields.io/docker/v/kechengzhang028/honcho-panel?sort=semver)](https://hub.docker.com/r/kechengzhang028/honcho-panel/tags)
[![Docker pulls](https://img.shields.io/docker/pulls/kechengzhang028/honcho-panel)](https://hub.docker.com/r/kechengzhang028/honcho-panel)
[![Image size 1.0.0](https://img.shields.io/docker/image-size/kechengzhang028/honcho-panel/1.0.0)](https://hub.docker.com/r/kechengzhang028/honcho-panel/tags)

A lightweight dashboard for self-hosted [Honcho](https://github.com/plastic-labs/honcho). Browse conversations, inspect memories and monitor background tasks in your browser. No separate panel backend required.

[Quick start](#quick-start) · [Deployment](docs/DEPLOYMENT.md) · [Documentation](#documentation)

![Workspace overview with recent sessions, queue status and failed tasks](docs/images/overview.png)

*All screenshots use synthetic data.*

## Features

| Feature | What you can do |
| --- | --- |
| Workspaces | Switch projects and review recent sessions and failures. Overview refreshes the queue every 15 seconds in the foreground. |
| Peers | View a user's or agent's representation and card, or ask questions about their memories. |
| Scopes | Enable **Show scopes** on Peers to inspect scope metadata, member sessions and backfill progress. |
| Sessions | Read short and detailed summaries and browse messages in chronological order. |
| Conclusions | Browse conclusions from all observers, filter by text or observed peer and sort by date. |
| Bulk actions | Copy IDs or conclusion text. Confirm deletion of sessions or conclusions, track progress and retry failed items. |
| Languages | Switch between English and Simplified Chinese in Settings. |

## Quick start

You need Docker and a self-hosted Honcho v3 API reachable from your browser. The image runs only the panel. The panel has no API key field or Honcho Cloud sign-in.

### 1. Run the Docker Hub image

```bash
docker run --rm -p 127.0.0.1:8080:80 kechengzhang028/honcho-panel:1.0.0
```

Docker pulls the image from [Docker Hub](https://hub.docker.com/r/kechengzhang028/honcho-panel) on first use. Leave the terminal open while using the panel. Press Ctrl+C to stop it.

Other options include [building from source with Docker Compose](docs/DEPLOYMENT.md#docker-compose) and [hosting the static files](docs/DEPLOYMENT.md#static-hosting).

### 2. Connect to Honcho

1. Open [localhost:8080](http://localhost:8080) and choose **Settings**.
2. Enter the API origin, such as `http://localhost:8000`. Omit paths like `/v3`.
3. If the scheme, host or port differs, [configure CORS](docs/DEPLOYMENT.md#cross-origin-access) or [use a reverse proxy](docs/DEPLOYMENT.md#same-origin-reverse-proxy).
4. Click **Test Connection** to check `/health`. Save any changes.
5. Choose **Open workspace** and check the sidebar. The panel remembers your last workspace per API origin.

<details>
<summary><strong>More screenshots</strong> (Peer detail, Session history, Conclusions)</summary>

![Peer detail page displaying a peer representation with tabs for Card and Chat](docs/images/peer-detail.png)

![Session view displaying a session summary above chronological conversation messages](docs/images/session-view.png)

![Conclusions page showing search, observed peer filter, sort control, and linked resources](docs/images/conclusions.png)

</details>

## Usage notes

- Search and filters apply to the current page. Check the URL for search terms before sharing.
- Chat history and drafts survive tab changes within a peer. Leaving that peer or reloading clears them.
- Reads and deletes never create missing resources. **Deletion is permanent.** If a batch partially fails, successful deletions still apply.

## Documentation

[Deployment](docs/DEPLOYMENT.md) · [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Design](DESIGN.md) · [Contributing](CONTRIBUTING.md) · [Releases](https://github.com/kechengzhang28/honcho-panel/releases) · [Roadmap](ROADMAP.md)

## License

[MIT](LICENSE) © [Kecheng Zhang](https://github.com/kechengzhang28)
