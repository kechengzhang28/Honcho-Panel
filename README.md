# Honcho-Panel

A static React dashboard for a self-hosted [Honcho](https://github.com/plastic-labs/honcho) server.

- Switch workspaces and inspect the processing queue and recent sessions.
- Explore peers, view their representations and cards, and chat with them.
- Browse sessions, read message timelines and delete sessions.
- Browse conclusions, filter the current page by text or observed peer, and delete conclusions.
- Switch between English and Simplified Chinese.

## Run with Docker Compose

Start your Honcho API separately. From a checkout of this repository run

```bash
docker compose up -d --build
```

Open [the panel](http://localhost:8080). In **Settings**, enter the full API base URL
reachable from your browser, such as `http://localhost:8000`. Test the connection
and save the address. Select a workspace in the sidebar.

For static hosting, reverse proxies and cross-origin access see
[deployment](docs/DEPLOYMENT.md).

## Develop

Use Node.js 24. The development server proxies requests to `http://localhost:8000`
by default. To change the target set `VITE_PROXY_TARGET` in `.env.local` before starting.

```bash
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm test` | Run Vitest against mocked API responses |
| `npm run check` | Check TypeScript without building |
| `npm run verify` | Run Biome, translation checks, tests and the production build including TypeScript |
| `npm run build` | Build static files in `dist/` |

See [AGENTS.md](AGENTS.md) for project conventions and [API.md](docs/API.md) for request behavior.

## License

[MIT](LICENSE) © [Kecheng Zhang](https://github.com/kechengzhang28)
