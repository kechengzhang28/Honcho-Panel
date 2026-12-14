# Honcho Panel

[English](README.md) · 简体中文

[![Docker Hub](https://img.shields.io/docker/v/kechengzhang028/honcho-panel?sort=semver)](https://hub.docker.com/r/kechengzhang028/honcho-panel/tags)
[![Docker pulls](https://img.shields.io/docker/pulls/kechengzhang028/honcho-panel)](https://hub.docker.com/r/kechengzhang028/honcho-panel)
[![Image size 1.0.0](https://img.shields.io/docker/image-size/kechengzhang028/honcho-panel/1.0.0)](https://hub.docker.com/r/kechengzhang028/honcho-panel/tags)

为自托管 [Honcho](https://github.com/plastic-labs/honcho) 打造的轻量级管理面板。在浏览器中查看会话、查询记忆、监控后台任务，无需为面板单独部署后端。

[快速开始](#快速开始) · [部署指南](docs/DEPLOYMENT.zh-CN.md) · [文档索引](#文档索引)

![工作区概览，展示最近会话、队列状态和失败记录](docs/images/overview.png)

*所有截图均使用模拟数据。*

## 功能特性

| 功能 | 可以做什么 |
| --- | --- |
| 工作区 | 切换项目，查看最近会话和失败记录。概览页在前台时每 15 秒刷新一次队列。 |
| 实体（Peer） | 查看用户或 AI 智能体的表征和名片，通过对话查询相关记忆。 |
| 作用域（Scope） | 在实体页勾选「显示作用域」，查看元数据、成员会话和回填进度。 |
| 会话 | 阅读简短摘要和详细摘要，按时间顺序浏览消息。 |
| 结论 | 浏览所有观察者的结论，按正文或被观察实体筛选，按时间排序。 |
| 批量操作 | 复制 ID 或结论正文，删除会话或结论前需确认，可查看进度并重试失败项。 |
| 语言 | 在设置中切换简体中文和英文。 |

## 快速开始

准备好 Docker 和浏览器可访问的自托管 Honcho v3 API。镜像仅包含面板，Honcho 服务需单独部署。面板不提供 API Key 输入框，也不支持登录 Honcho Cloud。

### 1. 使用 Docker Hub 镜像启动面板

```bash
docker run --rm -p 127.0.0.1:8080:80 kechengzhang028/honcho-panel:1.0.0
```

首次运行时，Docker 会自动从 [Docker Hub](https://hub.docker.com/r/kechengzhang028/honcho-panel) 拉取镜像。使用期间请保持终端打开，按 Ctrl+C 即可停止面板。

你也可以[使用 Docker Compose 从源码构建](docs/DEPLOYMENT.zh-CN.md#docker-compose)或[托管静态文件](docs/DEPLOYMENT.zh-CN.md#静态站点托管)。

### 2. 连接 Honcho

1. 打开 [localhost:8080](http://localhost:8080)，点击左下角的「设置」（Settings）。
2. 输入 API 源地址，例如 `http://localhost:8000`。不要添加 `/v3` 等路径。
3. 如果面板与 API 的协议、主机名或端口不同，请[配置跨域访问](docs/DEPLOYMENT.zh-CN.md#跨域访问配置)或[使用同源反向代理](docs/DEPLOYMENT.zh-CN.md#同源反向代理)。
4. 点击「测试连接」检查 `/health`。如果修改了地址，请点击「保存」。
5. 点击「前往工作区」，确认侧边栏能加载工作区列表。面板会为每个 API 地址记住上次选中的工作区。

<details>
<summary><strong>更多界面截图</strong>（实体详情、会话历史、记忆结论）</summary>

![实体详情页，展示实体表征以及名片、对话标签页](docs/images/peer-detail.png)

![会话详情页，顶部为会话摘要，下方按时间顺序展示对话消息](docs/images/session-view.png)

![结论页面，展示搜索框、被观察实体筛选、排序控件及关联资源链接](docs/images/conclusions.png)

</details>

## 使用须知

- 搜索和筛选仅作用于当前页。分享链接前，请检查网址中是否包含搜索词。
- 在同一实体内切换标签页会保留对话和草稿。离开详情页或刷新浏览器后会清空。
- 读取和删除操作不会自动创建缺失的资源。**删除不可撤销。** 批量删除时，即使部分失败，已删除的记录也不会恢复。

## 文档索引

[中文部署指南](docs/DEPLOYMENT.zh-CN.md)

英文文档 · [架构设计](docs/ARCHITECTURE.md) · [API 说明](docs/API.md) · [设计规范](DESIGN.md) · [参与贡献](CONTRIBUTING.md) · [版本历史](https://github.com/kechengzhang28/honcho-panel/releases) · [路线图](ROADMAP.md)

## 许可证

[MIT](LICENSE) © [Kecheng Zhang](https://github.com/kechengzhang28)
