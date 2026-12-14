# Contributing to Honcho Panel

Use `dev` for integration and `main` for stable releases. See the [project conventions](AGENTS.md) and [architecture](docs/ARCHITECTURE.md).

[Run locally](#run-locally) · [Checks](#check-your-changes) · [Release checklist](#release-checklist) · [维护者发版流程](#维护者发版流程)

## Run locally

Use [Node.js 24](.nvmrc). Run these commands from the repository root.

```bash
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173). For live data, [configure the API](docs/DEPLOYMENT.md#configure-the-api-url) and allow the Vite origin in [Honcho CORS](docs/DEPLOYMENT.md#cross-origin-access). See [local development](docs/DEPLOYMENT.md#local-development) for host and port settings.

## Project layout

| Area | Where to start |
| --- | --- |
| Routes and views | [App.tsx](src/App.tsx) and each [feature](src/features) with its own `hooks.ts` |
| UI | [Layout](src/components/layout), [shared components](src/components/shared), [primitives](src/components/ui) and [design guide](DESIGN.md) |
| Data | [SDK client](src/lib/honcho.ts), [query keys](src/lib/queryKeys.ts) and [cache lifecycle](docs/ARCHITECTURE.md#state-and-cache-boundaries) |
| Deletion | [List state](src/lib/useListDeletion.ts), [confirmation](src/components/shared/ConfirmDialog.tsx) and [cache updates](src/lib/deletion.ts) |
| Translation | [Locales](src/i18n/locales), [types](src/i18n/types.ts) and [validation](scripts/check-i18n.mjs) |
| Tests | [MSW setup](src/test/setup.ts) and [query wrapper](src/test/query.tsx). Use synthetic data. |

## Optional Honcho CLI

Use the [Honcho CLI](https://honcho.dev/docs/v3/documentation/reference/cli) to compare the sidebar with a development server. Install it with [uv](https://docs.astral.sh/uv/).

```bash
uv tool install honcho-cli
```

Set the CLI address separately from browser Settings.

**PowerShell**

```powershell
$env:HONCHO_BASE_URL = "http://127.0.0.1:8000"
honcho workspace list --json
```

**Bash / Zsh**

```bash
HONCHO_BASE_URL="http://127.0.0.1:8000" honcho workspace list --json
```

For coding assistants, save the raw [CLI skill](https://github.com/plastic-labs/honcho/blob/0be37c2f0b4c4b1b9ee331914259e1ef90ef11c4/skills/honcho-cli/SKILL.md) to `.agents/skills/honcho-cli/SKILL.md` (ignored by Git). Keep credentials and private data out of commits.

## Check your changes

| Command | Purpose |
| --- | --- |
| `npm run verify` | Run the full check suite: Biome lint, translation checks, Vitest tests, and production build. |
| `npm test` | Run Vitest once with MSW-mocked API responses (no live Honcho server needed). |
| `npm run test:watch` | Run Vitest in watch mode while iterating. |
| `npm run check` | Type-check TypeScript without emitting files. |
| `npm run lint` | Run Biome checks across `src/` and `scripts/`. |
| `npm run format` | Format files in `src/` with Biome. |
| `npm run check:i18n` | Verify English and Simplified Chinese translation key parity. |
| `npm run build` | Type-check and build production assets into `dist/`. |

## Pull request checklist

- Run `npm run verify` and add regression tests for bug fixes and SDK or cache changes.
- Update English and Simplified Chinese together. Keep interpolation names consistent.
- For UI changes, include the route, action, expected result and screenshots with synthetic data.

## Release checklist

1. Create a Docker Hub repository named `honcho-panel` and a [personal access token](https://docs.docker.com/security/access-tokens/personal-access-tokens/) with Read, Write and Delete permissions. Use public visibility for anonymous pulls.
2. In **GitHub → Settings → Secrets and variables → Actions**, set the repository variable `DOCKERHUB_USERNAME` to your Docker ID and the secret `DOCKERHUB_TOKEN` to the token. See [Docker's guide](https://docs.docker.com/build/ci/github-actions/).
3. Update the version in `package.json` and both root version fields in `package-lock.json`.
4. Run `npm run verify`, `npm audit` and `docker compose config --quiet`. Check **Settings → About**, merge into `main` and [verify the release commit](#tag-and-publish).

## 维护者发版流程

1. 首次发布前，在 Docker Hub 创建 `honcho-panel` 仓库和具有读、写、删除权限的[个人访问令牌](https://docs.docker.com/security/access-tokens/personal-access-tokens/)。如需匿名拉取，请将仓库设为公开。
2. 在 GitHub 仓库的 **Settings → Secrets and variables → Actions** 中，将 Docker ID 填入变量 `DOCKERHUB_USERNAME`，将令牌填入密钥 `DOCKERHUB_TOKEN`。
3. 更新 `package.json` 中的版本号，并同步修改 `package-lock.json` 中的两处根版本号。
4. 运行 `npm run verify`、`npm audit` 和 `docker compose config --quiet`。核对「设置 → 关于」中的版本号，合入 `main` 后按下方步骤发布。

## Docker Hub README

[Docker Hub README](.github/workflows/dockerhub-readme.yml) syncs the English README and short description when either the README or the workflow changes on `main`. It shares `DOCKERHUB_TOKEN` with the image release job. The [sync action](https://github.com/peter-evans/dockerhub-description#action-inputs) requires Delete permission. Retry from **Actions → Docker Hub README → Run workflow** on `main` without rebuilding images.

当英文 README 或同步工作流的改动合入 `main` 时，Docker Hub 会同步仓库简介和 Overview。同步与镜像发布共用 `DOCKERHUB_TOKEN`，其中[同步操作](https://github.com/peter-evans/dockerhub-description#action-inputs)要求令牌具有删除权限。在 **Actions → Docker Hub README → Run workflow** 选择 `main` 可单独重试。

## Tag and publish

Start with a clean checkout. Check the commit before tagging.

在干净的工作区中更新 `main`，核对待发布的提交。

```bash
git switch main
git pull --ff-only origin main
git log -1 --oneline
```

Push the tag only when ready to publish. Replace `1.0.0` with your version.

确认后再推送标签，以下以 `1.0.0` 为例。

```bash
git tag -a v1.0.0 -m "Honcho Panel 1.0.0"
git push origin v1.0.0
```

[Release](.github/workflows/release.yml) runs [CI](.github/workflows/ci.yml) on `v*` tags. The commit must be in `origin/main` history and the tag must match `v` plus the package and lockfile version. After `npm ci` and `npm run verify`, both jobs run independently. Check each under **Actions → Release**.

推送 `v*` 标签后，CI 会检查提交是否属于 `origin/main` 历史，标签是否与包版本及锁文件一致。验证通过后，在 **Actions → Release** 中分别查看两个任务的结果。

| Job | Result | 发布结果 |
| --- | --- | --- |
| `release` | Review the generated GitHub Release draft and ZIP. Add highlights, deployment commands and any upgrade notes before publishing manually. | 核对自动生成的 GitHub Release 草稿和 ZIP 包，补充版本亮点、部署命令及必要的升级说明后手动发布。 |
| `dockerhub` | Stable `vX.Y.Z` tags publish Linux AMD64 and ARM64 images as `X.Y.Z` and update `latest`. | 正式标签发布双架构镜像，版本号去掉 `v`，同时更新 `latest`。 |

The image job skips tags containing `-` or `+` and rejects other formats outside `vX.Y.Z`. In this repository, `v1.0.0` produces `kechengzhang028/honcho-panel:1.0.0`.

镜像任务会跳过含 `-` 或 `+` 的标签，其余标签必须符合 `vX.Y.Z` 格式。本仓库的 `v1.0.0` 对应镜像 `kechengzhang028/honcho-panel:1.0.0`。
