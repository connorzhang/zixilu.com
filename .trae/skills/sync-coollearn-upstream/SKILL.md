---
name: "sync-coollearn-upstream"
description: "自动同步 CoolLearn 上游新课件，保留本地自习路品牌定制与访问统计，并一键编译部署到 A6 宝塔。当用户要求同步原作者内容或拉取新游戏时触发。"
---

# Sync CoolLearn Upstream & Deploy

此技能用于自动化将上游仓库（jamiesun/coollearn）的最新代码和课件同步到本地，并在保留“自习路”品牌化和定制化修改的前提下，自动编译并无感部署到 A6 宝塔服务器。

## 执行流程 (Execution Steps)

当调用本技能时，请严格按照以下顺序执行：

### 1. 检查并添加上游仓库 (Check Upstream)
```bash
git remote -v
# 如果没有 upstream，则执行：
git remote add upstream https://github.com/talkincode/kidslab.git
```

### 2. 获取并合并上游更新 (Fetch & Merge)
```bash
git fetch upstream
git merge upstream/main --no-edit
```

### 3. 智能解决冲突与品牌保护 (Resolve Conflicts & Preserve Branding)
如果在合并过程中出现冲突，必须**优先保留我们本地的品牌化定制**：
- **`index.html`**：
  - 必须保留 `<title>` 为：`自习路 ZiXiLu · 紫犀鹿陪你探索知识的每一步`
  - 必须保留 `<meta name="description">` 中的“自习路”、“紫犀鹿”定制文案。
  - 必须保留页脚 (`<footer class="foot">`) 的访问统计 DOM（`#visit-pv` / `#visit-uv`），但**不得**引入或保留第三方统计（如 Vercount 的 `cn.vercount.one/js`）：PV/UV 一律由自建接收端 `cl-api.rry.net` 提供，脚本 `scripts/visits.js` 由构建内联注入。也**不需要保留** `Based on CoolLearn` 的署名链接（已隐藏）。
- **`assets/js/app.js`**：
  - 必须保留 `zh` 语言包中的 `siteName: '自习路'` 和 `siteSub: '探索知识的每一步'` 以及 `docTitle`。
- **`src/welcome/main.js` & `src/welcome/course.json`**：
  - 必须保留“紫犀鹿陪你探索知识”等定制文案。
- **`src/welcome/index.html` & `src/welcome/style.css`**：
  - 必须保留右下角的排版布局（`.stage` align-items/justify-content 为 flex-end）。
  - 必须保留 `<html data-theme="dark">` 默认深色模式。
  - 必须保留 `<title>` 中的“自习路”，以及 kicker 为“探索知识的每一步”，`<h1>` 标题为“自习路”（去除 ZiXiLu 字样）。
- **视觉资产**：
  - 确保 `assets/logo.svg` 和 `assets/favicon.svg` 使用的是我们的“紫犀鹿”图形，不被上游覆盖。

*处理完冲突后，执行提交：*
```bash
git add .
git commit -m "[IChanged] Sync upstream courses and preserve local ZiXiLu branding"
```

### 4. 重新构建 (Build)
```bash
npm run build
```

### 5. 打包与部署至 A6 宝塔 (Package & Deploy)
1. 将产物打包成 zip 文件：
```powershell
Remove-Item -Path deploy -Recurse -Force -ErrorAction SilentlyContinue
mkdir deploy
Copy-Item -Path index.html, sw.js, manifest.webmanifest, assets, courseware -Destination deploy -Recurse
python -c "import os, zipfile; zf = zipfile.ZipFile('deploy.zip', 'w', zipfile.ZIP_DEFLATED); [zf.write(os.path.join(r, f), os.path.relpath(os.path.join(r, f), 'deploy').replace('\\\\', '/')) for r, d, files in os.walk('deploy') for f in files]; zf.close()"
```
2. 动态生成 SSH 部署脚本 `ssh_deploy.py` (使用 `paramiko` 直连服务器上传文件并静默解压，以突破宝塔 API 对大文件 Base64 的截断限制)。
3. 执行部署脚本：
```bash
python ssh_deploy.py
```

### 6. 清理现场 (Clean Up)
```powershell
Remove-Item -Path ssh_deploy.py, deploy.zip, deploy -Recurse -Force -ErrorAction SilentlyContinue
```

## 汇报
执行完毕后，分析 `courseware/index.json` 或合并日志，向用户汇报本次同步带来了哪些全新的互动课件。