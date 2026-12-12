# Honcho-Panel

Explore your self-hosted [Honcho](https://github.com/plastic-labs/honcho) server in a browser. Switch between workspaces, read conversations, and see what Honcho has learned about each peer.

## What you can do

- **Workspaces** — Check the processing queue and jump into recent sessions.
- **Peers** — View peer cards and representations, or ask a peer questions in chat.
- **Sessions** — Browse full message histories, read summaries and delete sessions.
- **Conclusions** — Filter the current page by text or observed peer and delete individual conclusions.

The interface is available in English and Simplified Chinese.

## Quick start

You’ll need Docker Compose and a running Honcho API. The Compose file starts only the panel.

```bash
git clone https://github.com/kechengzhang28/Honcho-Panel.git
cd Honcho-Panel
docker compose up -d --build
```

1. Open [Honcho-Panel](http://localhost:8080) and go to **Settings**.
2. Enter the server's HTTP or HTTPS address, such as `http://localhost:8000` for a local server. Leave off paths such as `/v3`.
3. Allow the panel's address in [Honcho's CORS settings](docs/DEPLOYMENT.md#cross-origin-access) if the two origins differ. Test the connection and save the address.
4. Select a workspace in the sidebar. The home page remembers your last workspace for each server.

Hosting the panel and API on different machines? See the [deployment guide](docs/DEPLOYMENT.md) for cross-origin access, reverse proxies, and static hosting.

## Contributing

See the [contributing guide](CONTRIBUTING.md) to get started or view the [architecture diagrams](docs/ARCHITECTURE.md).

## License

[MIT](LICENSE) © [Kecheng Zhang](https://github.com/kechengzhang28)
