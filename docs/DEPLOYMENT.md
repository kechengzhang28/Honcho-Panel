# Deployment and API configuration

Honcho-Panel is a static Single-Page Application (SPA) with no backend of its own. You run the Honcho server stack separately, and the browser talks to your Honcho API either directly (using CORS) or through a same-origin Nginx reverse proxy.

See the [system overview](ARCHITECTURE.md#system-overview) for the runtime boundaries between the browser, static host, and Honcho server.

## Choosing a deployment topology

![Comparison between direct cross-origin CORS access and same-origin Nginx reverse proxy deployment topologies](images/deployment-topologies.svg)

| Topology | Best for | API URL in Settings | CORS required? |
| --- | --- | --- | --- |
| **Direct cross-origin** | Local development, quick LAN setups, or separate hosts | Honcho API origin (e.g. `http://machine-b:8110`) | Yes — allow the panel origin on Honcho |
| **Same-origin reverse proxy** | Production hosting, HTTPS domains, or keeping Honcho on a private network | Panel origin (e.g. `https://panel.example.com`) | No — Nginx proxies `/health` and `/v3/*` |

## How the panel resolves the API URL

Development, preview, and Docker builds all use the same [SDK client](../src/lib/honcho.ts):

- The active server origin is stored in browser `localStorage` under `honcho_api_url` and defaults to `http://localhost:8000`.
- Open **Settings** and enter a full browser-reachable HTTP or HTTPS origin (for example `https://api.example.com`). Omit paths such as `/v3`; a trailing slash is optional and normalized on save.
- **Test** probes the entered address without saving it. **Save** stores the normalized origin and resets the panel's query cache when switching servers.

> [!IMPORTANT]
> In every build, `localhost` refers to the **viewer's own machine**, not the host running the panel container. In addition, browser `localStorage` is scoped per panel origin, so development (`:5173`), preview (`:4173`), and Docker (`:8080`) each keep their own saved settings.

## Docker Hub

The [release workflow](../.github/workflows/release.yml) publishes stable tags such as `v1.0.0` as `DOCKERHUB_USERNAME/honcho-panel:1.0.0` for Linux AMD64 and ARM64. It does not move `latest`. The image is pushed after verification, independently of the GitHub Release draft.

### One-time maintainer setup

1. Create a Docker Hub repository named `honcho-panel` under your Docker ID. Choose public visibility for anonymous pulls.
2. Create a [Docker Hub personal access token](https://docs.docker.com/security/access-tokens/) with read and write access.
3. Under **GitHub → Settings → Secrets and variables → Actions**, add `DOCKERHUB_USERNAME` as a repository **variable** and `DOCKERHUB_TOKEN` as a repository **secret**. Use the Docker ID for the variable and the token for the secret.
4. Merge the release commit into `main`. Confirm the package and lockfile versions match the intended tag. From a clean, up-to-date checkout of that commit, run the following commands for 1.0.0.

```bash
git tag -a v1.0.0 -m "Honcho Panel 1.0.0"
git push origin v1.0.0
```

Check **Actions → Release → dockerhub**. After publication, replace `YOUR_DOCKER_ID` in the example below with the configured Docker ID.

```bash
docker run --rm -p 8080:80 YOUR_DOCKER_ID/honcho-panel:1.0.0
```

## Docker Compose

From the repository root, build and start the panel container:

```bash
docker compose up -d --build
```

Then open [http://localhost:8080](http://localhost:8080).

- [docker-compose.yml](../docker-compose.yml) maps host port `8080` to container port `80` and runs only the panel.
- Re-run `docker compose up -d --build` after modifying application source or [nginx/default.conf](../nginx/default.conf).

## Static hosting

For a prebuilt release, extract `honcho-panel-v<version>.zip` into the site root. The archive contains `index.html` and its assets. Configure the SPA fallback described below.

Build and preview the production bundle locally with Node.js 24:

```bash
npm ci
npm run build
npm run preview
```

Deploy the contents of `dist/` at your site root. Because Honcho-Panel uses client-side routing (such as `/settings` and `/workspaces/default`), configure your web server or CDN to fall back to `index.html` for non-file routes. Use [nginx/default.conf](../nginx/default.conf) as a reference.

## Same-origin reverse proxy

Serving the Honcho API under the panel's origin eliminates browser CORS configuration and lets you keep the Honcho API on an internal network.

1. Open [nginx/default.conf](../nginx/default.conf) and uncomment **both** optional `location` blocks (`/v3` and `/health`).
2. Replace `honcho-server:8000` with an upstream address reachable from the Nginx container.
3. Rebuild and restart the container with `docker compose up -d --build`.
4. Open **Settings** and save the **panel's full origin** (for example `https://panel.example.com`).

| Incoming path | Destination |
| --- | --- |
| `/health` | Honcho health endpoint |
| `/v3/...` | Honcho API, preserving the request path |
| All other paths | Static assets in `dist/` or SPA fallback to `index.html` |

> [!TIP]
> The production client does not auto-detect a reverse proxy. After enabling the proxy, confirm that `GET /health` returns JSON (`{"status":"ok"}`) rather than an HTML fallback page — the connection test rejects HTML responses even with HTTP `200` — and verify that workspace listing also returns JSON.

## Cross-origin access

When hosting the panel and Honcho API on different origins (for example, panel at `http://machine-a:8080` and API at `http://machine-b:8110`):

1. Ensure the viewer's browser has network access to `http://machine-b:8110`.
2. If the panel is served over HTTPS, serve the Honcho API over HTTPS as well to avoid mixed-content blocks.
3. Save `http://machine-b:8110` in **Settings**.
4. Configure Honcho to allow every trusted panel origin, including the exact scheme and port.

For Honcho images that read `CORS_ORIGINS` as a JSON array, add your panel origins to the API service's Compose environment (keeping any other origins your deployment needs):

```yaml
environment:
  CORS_ORIGINS: '["http://localhost:5173","http://127.0.0.1:5173","http://localhost:4173","http://127.0.0.1:4173","http://localhost:8080","http://127.0.0.1:8080"]'
```

Recreate the Honcho API container so the updated environment takes effect. If your Honcho version configures CORS differently, check your server's documentation or use the [same-origin reverse proxy](#same-origin-reverse-proxy). On private networks such as Tailscale, allow the exact hostname or IP shown in the browser address bar.

### Verify CORS preflight

A passing `/health` check does not confirm that `POST` JSON requests succeed. Test the preflight request directly:

```bash
curl -i -X OPTIONS http://machine-b:8110/v3/workspaces/list \
  -H "Origin: http://machine-a:8080" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type,x-honcho-host"
```

Confirm the response includes your panel origin in `Access-Control-Allow-Origin`, permits `POST`, and allows `content-type`. In browser developer tools, check both the `OPTIONS` preflight and the follow-up `POST` request.

## Local development

Configure the API origin from **Settings** (no Vite restart required).

- To allow additional hostnames when accessing the Vite dev server remotely, copy [.env.local.example](../.env.local.example) to `.env.local` and adjust `VITE_ALLOWED_HOSTS`.
- To bind a fixed port so your CORS origin stays stable, pass `--port`:

```bash
npm run dev -- --port 5173
```

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| **Test** fails even though the server is running | API URL includes `/v3`, `/health` returns SPA HTML (`200`), or `localhost` points to the wrong machine | Enter only the origin (scheme + host + port), verify `/health` returns `{"status":"ok"}`, and ensure the browser can reach that host. |
| **Test** passes, but workspaces fail to load | CORS allows simple `GET /health` requests but blocks `POST` JSON preflight | Add the exact panel origin (scheme + host + port) to `CORS_ORIGINS` and verify with the `curl -X OPTIONS` check above. |
| Requests blocked on an HTTPS panel | Mixed-content block when calling an `http://` Honcho API | Serve Honcho over HTTPS or route `/health` and `/v3` through the same HTTPS reverse proxy. |

For request paths, timeouts, and SDK behavior, see [API usage](API.md).
