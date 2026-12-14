# Deployment and API configuration

honcho-panel is a static Single-Page Application (SPA) with no backend of its own. You run the Honcho server stack separately, and the browser talks to your Honcho API either directly (using CORS) or through a same-origin Nginx reverse proxy.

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
- **Test Connection** checks the entered address without saving it. **Save** applies a changed origin and starts a new query cache. **Reset** discards an edit. When the previous address was valid, the save notification offers **Undo** for 10 seconds.
- The sidebar indicator reflects the workspace list request. A successful health check alone cannot confirm access to workspaces.

> [!IMPORTANT]
> In every build, `localhost` refers to the **viewer's own machine**, not the host running the panel container. In addition, browser `localStorage` is scoped per panel origin, so development (`:5173`), preview (`:4173`), and Docker (`:8080`) each keep their own saved settings.

## Docker Hub

Use this option after the image has been published. Replace `YOUR_DOCKER_ID` with the publishing account's Docker ID and choose a published version. The repository owner on GitHub and the Docker ID can differ. If the image is unavailable, [build from source](#docker-compose).

```bash
docker run --rm -p 8080:80 YOUR_DOCKER_ID/honcho-panel:1.0.0
```

Open [http://localhost:8080](http://localhost:8080). The image serves the panel only. The command runs in the foreground and removes the container on exit. Use an explicit version because the workflow does not publish `latest`.

## Docker Compose

From the repository root, build and start the panel container:

```bash
docker compose up -d --build
```

Then open [http://localhost:8080](http://localhost:8080).

- [docker-compose.yml](../docker-compose.yml) maps host port `8080` to container port `80` and runs only the panel.
- Re-run `docker compose up -d --build` after modifying application source or [nginx/default.conf](../nginx/default.conf).

## Static hosting

When a published GitHub Release includes a prebuilt ZIP, extract `honcho-panel-v<version>.zip` into the site root. The archive contains `index.html` and its assets. Configure the SPA fallback described below.

Build and preview the production bundle locally with Node.js 24:

```bash
npm ci
npm run build
npm run preview
```

Deploy the contents of `dist/` at your site root. Because honcho-panel uses client-side routing (such as `/settings` and `/workspaces/default`), configure your web server or CDN to fall back to `index.html` for non-file routes. Use [nginx/default.conf](../nginx/default.conf) as a reference.

## Same-origin reverse proxy

Serving the Honcho API under the panel's origin eliminates browser CORS configuration and lets you keep the Honcho API on an internal network.

The steps below use the source checkout and Compose. For a prebuilt image, mount your customized configuration at `/etc/nginx/conf.d/default.conf` instead of rebuilding.

1. Open [nginx/default.conf](../nginx/default.conf) and uncomment **both** optional `location` blocks (`/v3` and `/health`).
2. Replace `honcho-server:8000` with an upstream address reachable from the Nginx container.
3. Rebuild and restart the container with `docker compose up -d --build`.
4. Open **Settings** and save the **panel's full origin** (for example `https://panel.example.com`).

| Incoming path | Destination |
| --- | --- |
| `/health` | Honcho health endpoint |
| `/v3/...` | Honcho API, preserving the request path |
| All other paths | Static files under `/usr/share/nginx/html` with SPA fallback to `index.html` outside `/assets` |

> [!TIP]
> The production client does not auto-detect a reverse proxy. After enabling the proxy, confirm that `GET /health` returns JSON (`{"status":"ok"}`) rather than an HTML fallback page — the connection test rejects HTML responses even with HTTP `200` — and verify that workspace listing also returns JSON.

## Cross-origin access

When hosting the panel and Honcho API on different origins (for example, panel at `http://machine-a:8080` and API at `http://machine-b:8110`):

1. Ensure the viewer's browser has network access to `http://machine-b:8110`.
2. If the panel is served over HTTPS, serve the Honcho API over HTTPS as well to avoid mixed-content blocks.
3. Save `http://machine-b:8110` in **Settings**.
4. Configure Honcho to allow every trusted panel origin, including the exact scheme and port.

For Honcho images that read `CORS_ORIGINS` as a JSON array, the example above needs the following setting on the **Honcho API service**. Retain any other trusted origins you use.

```yaml
environment:
  CORS_ORIGINS: '["http://machine-a:8080"]'
```

Recreate the Honcho API container so the updated environment takes effect. If your Honcho version configures CORS differently, check your server's documentation or use the [same-origin reverse proxy](#same-origin-reverse-proxy). On private networks such as Tailscale, allow the exact hostname or IP shown in the browser address bar.

### Verify CORS preflight

The installed SDK sends `Content-Type: application/json` and `X-Honcho-Host` even on health checks. Browsers can preflight `GET`, `POST` and `DELETE` separately. This example checks workspace listing without sending a write.

```bash
curl -i -X OPTIONS http://machine-b:8110/v3/workspaces/list \
  -H "Origin: http://machine-a:8080" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type,x-honcho-host"
```

Confirm the response includes your panel origin in `Access-Control-Allow-Origin`, permits `POST`, and allows both `content-type` and `x-honcho-host`. For deletion, check `DELETE` with `OPTIONS` on the target resource URL. A preflight sends no deletion. In browser developer tools, check both the `OPTIONS` preflight and the follow-up `POST` request.

## Local development

Configure the API origin from **Settings** (no Vite restart required).

- To allow additional hostnames when accessing the Vite dev server remotely, copy [.env.local.example](../.env.local.example) to `.env.local` and adjust `VITE_ALLOWED_HOSTS`.
- Vite listens on all interfaces in this project. `VITE_ALLOWED_HOSTS` controls accepted hostnames. Change Honcho CORS separately. Use [strict port mode](https://vite.dev/config/server-options#server-strictport) to fail if the port is occupied.

```bash
npm run dev -- --port 5173 --strictPort
```

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| **Test Connection** fails even though the server is running | API URL includes `/v3`, `/health` returns SPA HTML (`200`), or `localhost` points to the wrong machine | Enter only the origin (scheme + host + port), verify `/health` returns `{"status":"ok"}`, and ensure the browser can reach that host. |
| **Test Connection** passes, but workspaces fail to load | The proxy only forwards `/health`, the API denies access, or preflight fails for `POST` | Check the workspace request in developer tools. Verify `/v3` routing, permissions and the preflight above. |
| Requests blocked on an HTTPS panel | Mixed-content block when calling an `http://` Honcho API | Serve Honcho over HTTPS or route `/health` and `/v3` through the same HTTPS reverse proxy. |

For request paths, timeouts, and SDK behavior, see [API usage](API.md).

## Maintainer release steps

### One-time Docker Hub setup

1. Create a Docker Hub repository named `honcho-panel` under your Docker ID. Choose public visibility for anonymous pulls.
2. Create a [personal access token](https://docs.docker.com/security/access-tokens/) with read and write access.
3. In **GitHub → Settings → Secrets and variables → Actions**, set the repository **variable** `DOCKERHUB_USERNAME` to the Docker ID and the repository **secret** `DOCKERHUB_TOKEN` to the token. See [Docker's GitHub Actions guide](https://docs.docker.com/build/ci/github-actions/).

### Tag and verify a release

Follow the [release checklist](../CONTRIBUTING.md#release-checklist) and merge into `main`. In a clean checkout, verify that HEAD is the intended release commit on the remote `main` branch. For example, use these commands to review the commit for 1.0.0.

```bash
git switch main
git pull --ff-only origin main
git log -1 --oneline
```

Once you confirm the commit, create and push the release tag. This triggers publication.

```bash
git tag -a v1.0.0 -m "Honcho Panel 1.0.0"
git push origin v1.0.0
```

Pushing a `v*` tag starts [Release](../.github/workflows/release.yml). The [checks job](../.github/workflows/ci.yml) verifies that the tagged commit belongs to `origin/main` history, the tag matches `v` plus the package version, and the lockfile version agrees. It runs `npm ci` and `npm run verify`, then archives the contents of `dist/`.

After checks pass, inspect **Actions → Release** for two independent jobs.

| Job | Result |
| --- | --- |
| `release` | Creates a GitHub Release draft with generated notes and the ZIP. Review the notes, include the actual image name if available, and publish the draft manually. |
| `dockerhub` | Builds Linux AMD64 and ARM64 images and pushes the version without the leading `v`. For example, `v1.0.0` produces `<docker-id>/honcho-panel:1.0.0`. Tags containing `-` or `+` skip this job. Other nonnumeric version formats fail the image tag check. |

The image can be available before the GitHub Release is public. A failed Docker Hub login does not prevent the separate draft job from running.
