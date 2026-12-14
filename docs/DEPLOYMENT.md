# Deploy Honcho Panel

English · [简体中文](DEPLOYMENT.zh-CN.md)

The panel is a static site. Run Honcho separately. Choose [Docker Compose](#docker-compose), [Docker Hub](#docker-hub) or [static hosting](#static-hosting), then [connect to the API](#configure-the-api-url).

## Docker Compose

Run this command from the repository root.

```bash
docker compose up -d --build
```

Open [localhost:8080](http://localhost:8080). [Compose](../docker-compose.yml) maps port 8080 to container port 80. Repeat the command after changing the source or Nginx configuration.

## Docker Hub

Choose a published tag from [kechengzhang028/honcho-panel](https://hub.docker.com/r/kechengzhang028/honcho-panel) for Linux AMD64 or ARM64. There is no `latest` tag. If the example version is unavailable, [build from source](#docker-compose).

```bash
docker run --rm -p 8080:80 kechengzhang028/honcho-panel:1.0.0
```

Open [localhost:8080](http://localhost:8080). This command runs in the foreground and removes the container on exit.

## Static hosting

Extract `honcho-panel-v<version>.zip` from a published GitHub Release, or build and preview with Node.js 24.

```bash
npm ci
npm run build
npm run preview
```

Serve the extracted files or the contents of `dist/` at the site root. Route non-file paths like `/settings` to `index.html` so bookmarks work on reload. See the [Nginx example](../nginx/default.conf).

## Configure the API URL

In **Settings**, enter the HTTP or HTTPS origin without a path such as `/v3`. The default is `http://localhost:8000`.

| Connection | API URL | Required setup |
| --- | --- | --- |
| [Direct](#cross-origin-access) | `http://machine-b:8110` | The browser can reach Honcho and Honcho allows the panel origin. |
| [Same-origin proxy](#same-origin-reverse-proxy) | `https://panel.example.com` | Nginx forwards `/health` and `/v3/` to Honcho. |

![Direct and proxied requests](images/deployment-topologies.svg)

> [!IMPORTANT]
> `localhost` refers to the browser's machine. Each panel origin stores its own settings, so switching ports can change the saved API URL.

**Test Connection** checks `/health` without saving. **Reset** discards edits. **Save** switches servers and resets the cache. If the old address was valid, you have 10 seconds to undo. Check the sidebar for workspace access.

## Same-origin reverse proxy

1. Uncomment both `/health` and `/v3` blocks in [nginx/default.conf](../nginx/default.conf).
2. Replace both occurrences of `honcho-server:8000` with an address reachable from Nginx.
3. Rebuild with `docker compose up -d --build`. For a prebuilt image, mount the edited file at `/etc/nginx/conf.d/default.conf` instead.
4. Save the panel's own origin in Settings. The panel does not detect the proxy automatically.

| Honcho location | Example upstream |
| --- | --- |
| Shared Docker network | `honcho-server:8000` |
| Docker host | `host.docker.internal:8000` |
| Another LAN machine | `machine-b:8110` |

Separate Compose projects have isolated default networks. To resolve service names, attach both services to a shared network, such as an external network with `external: true`. On Linux, the panel service may need `extra_hosts: ["host.docker.internal:host-gateway"]` to reach the host.

## Cross-origin access

For a panel at `http://machine-a:8080` and an API at `http://machine-b:8110`, allow the **panel origin** on Honcho. Match the browser's scheme, hostname or IP, and port exactly.

If your Honcho version accepts `CORS_ORIGINS` as a JSON array, update the **API service** and recreate its container. Keep any other trusted origins.

```yaml
environment:
  CORS_ORIGINS: '["http://machine-a:8080"]'
```

### Verify CORS preflight

Even health checks send `Content-Type: application/json` and `X-Honcho-Host`. Browsers may preflight `GET`, `POST` and `DELETE` separately or reuse cached results. Test workspace listing without writing data.

```bash
curl -i -X OPTIONS http://machine-b:8110/v3/workspaces/list \
  -H "Origin: http://machine-a:8080" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type,x-honcho-host"
```

Check that the response allows the panel origin, `POST` and both headers. To test CORS for deletion, send `OPTIONS` to the resource URL with `Access-Control-Request-Method: DELETE`.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Connection test fails | Check the origin and browser connectivity. `/health` must return `{"status":"ok"}`. An HTML page with status 200 fails. |
| Test passes but workspaces fail | Inspect `POST /v3/workspaces/list` and any preflight in developer tools. Check proxy routing and API permissions. |
| HTTPS panel blocks requests | Use HTTPS for the API or proxy both paths through the panel's HTTPS origin. |

## Local development

Vite listens on all interfaces. To allow extra hostnames, copy [.env.local.example](../.env.local.example) to `.env.local` and edit `VITE_ALLOWED_HOSTS`. Honcho CORS is configured separately. Use [strict port mode](https://vite.dev/config/server-options#server-strictport) to keep the origin stable.

```bash
npm run dev -- --port 5173 --strictPort
```

[Architecture](ARCHITECTURE.md#system-overview) · [API details](API.md) · [Maintainer release steps](../CONTRIBUTING.md#release-checklist)
