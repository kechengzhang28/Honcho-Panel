# Deployment and API configuration

The panel is a static SPA. Run Honcho separately. The included Compose file
builds and serves only the panel. See the [system overview](ARCHITECTURE.md#system-overview)
for the boundary between the browser, static host and Honcho server.

## Which URL does the panel use?

| Environment | API destination |
| --- | --- |
| `npm run dev` | [Vite](../vite.config.ts) proxies `/health` and `/v3` to `VITE_PROXY_TARGET`, defaulting to `http://localhost:8000`. |
| Docker, static build or `npm run preview` | [The client](../src/lib/honcho.ts) reads `honcho_api_url` from browser local storage and falls back to `http://localhost:8000`. |

For a production build, open **Settings** and enter the complete browser-reachable
origin, for example `https://api.example.com`. Use HTTP or HTTPS and omit paths
such as `/v3`. A trailing slash is optional.
Test the connection, then save. The browser remembers the address for that panel
origin. Saving a different server origin resets the panel's query cache.

In a production browser, `localhost` refers to the viewer's machine. In development,
the Vite proxy connects from the machine running Vite. Testing a URL in development
checks the proxy target even when a different URL is entered in Settings.

## Docker Compose

From the repository root, run

```bash
docker compose up -d --build
```

Open [the panel](http://localhost:8080). Repeat the build after changing source
or Nginx configuration. [Compose](../docker-compose.yml) maps host port 8080
to container port 80.

## Static hosting

Use Node.js 24 to build and preview the production bundle locally.

```bash
npm ci
npm run build
npm run preview
```

Deploy the contents of `dist/` at the site root. Serve `index.html` for client
routes such as `/settings` and `/workspaces/default` so direct links and reloads
work. Use the [Nginx configuration](../nginx/default.conf) as a reference.

## Same-origin reverse proxy

To serve the API under the panel's origin, enable both commented location blocks
in [nginx/default.conf](../nginx/default.conf) and replace `honcho-server:8000`
with an address reachable from the Nginx container. Rebuild the image.

| Incoming path | Destination |
| --- | --- |
| `/health` | Honcho health endpoint |
| `/v3/...` | Honcho API, preserving the path |
| Other paths | Static files or SPA fallback |

Set the full panel origin, such as `https://panel.example.com`, in Settings.
The production client does not auto-detect a proxy. Confirm that `/health`
returns JSON with `{"status":"ok"}`. The connection test rejects an HTML
fallback even if the HTTP status is 200. Check that the
workspace list request also returns JSON.

## Cross-origin access

For a panel at `http://machine-a:8080` and API at `http://machine-b:8110`,
save `http://machine-b:8110` in Settings. The browser needs network access to
machine B. If the panel uses HTTPS, also use HTTPS for the API.

Configure the Honcho backend to allow the panel's exact origin, including its
scheme and port. For Honcho installations supporting `HONCHO_CORS_ORIGINS`,
an example backend environment setting is

```dotenv
HONCHO_CORS_ORIGINS=http://machine-a:8080,http://machine-a:4173
```

Apply the setting to the API service and restart it. For other backend versions,
check the installed server's CORS configuration or use the same-origin proxy.
For a private network such as Tailscale, use the hostname or IP the browser
actually used to open the panel.

To check a JSON request preflight, run

```bash
curl -i -X OPTIONS http://machine-b:8110/v3/workspaces/list \
  -H "Origin: http://machine-a:8080" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type"
```

Check the response for the allowed panel origin, POST method and content-type
header. In browser developer tools, inspect both the preflight and the actual
request. A working health check alone does not establish that list requests work.

## Local development

Copy [.env.local.example](../.env.local.example) to `.env.local` for overrides.
Set `VITE_PROXY_TARGET` to the backend origin. `VITE_ALLOWED_HOSTS` accepts
comma-separated hostnames for the Vite server. Restart Vite after changes.

```bash
npm run dev -- --port 5173
```

For request paths and SDK behavior see [API usage](API.md).
