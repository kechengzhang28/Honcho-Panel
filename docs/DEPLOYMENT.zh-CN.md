# 部署 Honcho Panel

[English](DEPLOYMENT.md) · 简体中文

Honcho Panel 是静态站点，需要单独运行 Honcho 服务。选择 [Docker Compose](#docker-compose)、[Docker Hub](#docker-hub) 或[静态站点托管](#静态站点托管)，再[配置 API 地址](#配置-api-地址)。

## Docker Compose

在仓库根目录运行以下命令。

```bash
docker compose up -d --build
```

打开 [localhost:8080](http://localhost:8080)。[Compose](../docker-compose.yml) 将宿主机的 8080 端口映射到容器的 80 端口。修改源码或 Nginx 配置后，重新运行上述命令。

## Docker Hub

从 [kechengzhang028/honcho-panel](https://hub.docker.com/r/kechengzhang028/honcho-panel) 选择已发布的版本。镜像支持 Linux AMD64 和 ARM64，不提供 `latest` 标签。如果示例版本尚未发布，请[从源码构建](#docker-compose)。

```bash
docker run --rm -p 8080:80 kechengzhang028/honcho-panel:1.0.0
```

打开 [localhost:8080](http://localhost:8080)。该命令在前台运行，退出时自动删除容器。

## 静态站点托管

从 GitHub Release 下载并解压 `honcho-panel-v<version>.zip`，或使用 Node.js 24 在本地构建并预览。

```bash
npm ci
npm run build
npm run preview
```

把解压后的文件或 `dist/` 目录中的内容放到站点根目录。将 `/settings` 等前端路由回退到 `index.html`，以便直接打开或刷新页面。参见 [Nginx 配置示例](../nginx/default.conf)。

## 配置 API 地址

在「设置」中填写 HTTP 或 HTTPS 源地址，默认值为 `http://localhost:8000`。请勿添加 `/v3` 等路径。

| 连接方式 | API 地址示例 | 配置要求 |
| --- | --- | --- |
| [跨域直连](#跨域访问配置) | `http://machine-b:8110` | 浏览器能访问 Honcho，且 Honcho 已放行面板源地址。 |
| [同源反向代理](#同源反向代理) | `https://panel.example.com` | Nginx 将 `/health` 和 `/v3/` 转发给 Honcho。 |

![跨域直连与同源反向代理示意图](images/deployment-topologies.svg)

> [!IMPORTANT]
> `localhost` 指打开浏览器的设备。浏览器按面板源地址分别保存设置，切换端口后可能需要重新填写 API 地址。

「测试连接」只检查 `/health`，不会保存地址。「重置」放弃修改。「保存」切换服务器并重置缓存。若原地址有效，可在 10 秒内撤销。工作区能否加载，请看侧边栏的连接状态。

## 同源反向代理

1. 打开 [nginx/default.conf](../nginx/default.conf)，取消 `/health` 和 `/v3` 两个配置块的注释。
2. 将两处 `honcho-server:8000` 替换为 Nginx 容器可访问的地址。
3. 运行 `docker compose up -d --build` 重新构建。如果使用预构建镜像，将配置文件挂载到容器内的 `/etc/nginx/conf.d/default.conf` 即可。
4. 在「设置」中保存面板自身的源地址。面板不会自动识别反向代理。

| Honcho 所在位置 | 上游地址示例 |
| --- | --- |
| 同一 Docker 网络 | `honcho-server:8000` |
| Docker 宿主机 | `host.docker.internal:8000` |
| 局域网内其他设备 | `machine-b:8110` |

不同 Compose 项目的默认网络彼此隔离。要用服务名访问，请让两个服务加入同一网络，例如共享外部网络（`external: true`）。在 Linux 上访问宿主机时，可能需要为面板服务添加 `extra_hosts: ["host.docker.internal:host-gateway"]`。

## 跨域访问配置

假设面板位于 `http://machine-a:8080`，API 位于 `http://machine-b:8110`。请在 Honcho 端放行**面板源地址**，协议、主机名或 IP、端口都要与浏览器地址栏一致。

如果你的 Honcho 版本支持 JSON 数组格式的 `CORS_ORIGINS`，请在 **API 服务**上添加以下配置，保留其他受信任的地址，然后重新创建 API 容器。

```yaml
environment:
  CORS_ORIGINS: '["http://machine-a:8080"]'
```

### 检查跨域配置

SDK 在健康检查时也会发送 `Content-Type: application/json` 和 `X-Honcho-Host`。浏览器可能对 `GET`、`POST` 和 `DELETE` 分别发起预检，或复用预检缓存。以下命令可检查工作区列表的预检响应，不会写入数据。

```bash
curl -i -X OPTIONS http://machine-b:8110/v3/workspaces/list \
  -H "Origin: http://machine-a:8080" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type,x-honcho-host"
```

确认响应允许面板源地址、`POST` 和上述两个请求头。检查删除接口的跨域配置时，向目标资源地址发送 `OPTIONS` 请求，并将 `Access-Control-Request-Method` 设为 `DELETE`。

## 常见问题

| 现象 | 排查方法 |
| --- | --- |
| 测试连接失败 | 检查地址和网络。`/health` 应返回 `{"status":"ok"}`。即使状态码是 200，返回 HTML 也会失败。 |
| 测试通过，工作区加载失败 | 在浏览器开发者工具中查看 `POST /v3/workspaces/list` 及其预检请求，检查反代路径和 API 权限。 |
| HTTPS 页面拦截请求 | 为 API 启用 HTTPS，或通过同一个 HTTPS 反向代理转发 `/health` 和 `/v3/`。 |

## 本地开发

Vite 默认监听所有网卡。需要允许其他主机名时，将 [.env.local.example](../.env.local.example) 复制为 `.env.local` 并修改 `VITE_ALLOWED_HOSTS`。Honcho 的跨域配置需单独设置。使用[严格端口模式](https://vite.dev/config/server-options#server-strictport)可避免端口变化。

```bash
npm run dev -- --port 5173 --strictPort
```

[架构概览](ARCHITECTURE.md#system-overview) · [API 说明](API.md) · [维护者发版流程](../CONTRIBUTING.md#维护者发版流程)
