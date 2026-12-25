# Marlobbz's Blog

一个使用 Astro 和 Starlight 的静态博客。代码仓库：`Marlobbz/marlobbz-blog-site`。正式站点：[marlobbz.github.io/marlobbz-blog-site/](https://marlobbz.github.io/marlobbz-blog-site/)。

## 本地开发

- Node.js：本地和 CI 固定为 **24.15.0**（见 `.nvmrc`）；项目声明的最低版本是 **22.23.4**。
- pnpm：**9.14.4**（见 `package.json` 的 `packageManager`）。

| 命令 | 用途 |
| --- | --- |
| `pnpm install` | 安装锁文件中的依赖。 |
| `pnpm dev` | 启动开发服务器。本仓库按 `AGENTS.md` 使用后台形式 `pnpm dev --background`。 |
| `pnpm check` | 运行 Astro 类型检查。 |
| `pnpm build` | 构建站点到 `dist/`。 |
| `pnpm preview` | 在本地预览已生成的 `dist/`。 |

本地开发或预览时，在终端显示的本地 origin 后加 `/marlobbz-blog-site/` 访问站点。文章位于 `src/content/docs/`；新建站内链接时要保留 `/marlobbz-blog-site` 基路径。

## GitHub Pages 部署

在仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。`.github/workflows/pages.yml` 在 `main` 推送时构建和部署；也可从 Actions 手动运行，部署仍只允许 `main`。

工作流使用 `pnpm install --frozen-lockfile --strict-peer-dependencies` 安装，然后依次运行 `pnpm check` 和 `pnpm build`，上传整个 `dist/` 并部署到 `github-pages` 环境。无需提交 `dist/` 或添加 `.nojekyll`。
