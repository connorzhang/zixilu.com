# 交互行为分析（Analytics）

回答一个问题：**哪个交互本身好玩**——哪些课件孩子主动回来玩第二次、玩十几分钟不腻、在哪一步退出、有没有把一个动作重复玩 50 次的"循环行为"。

原则：**语义事件 + 计数，不是录屏**。不采热力图/鼠标轨迹（25/34 课件是 canvas，坐标毫无意义），不采任何个人信息，尊重 DNT/GPC 与本地退出开关（`localStorage: kidslab.track = 'off'`）。

## 架构

```
课件页面 ──sendBeacon(text/plain JSON)──▶ nginx(443, *.rry.net 证书) ──▶ Rust 接收端 ──▶ SQLite
   ▲                                     cl-api.rry.net                server/analytics   kidslab_events.db
   └── scripts/track.js 构建时内联注入（scripts/build.mjs）
```

- **埋点脚本** `scripts/track.js`：约 2KB，构建时压缩内联进每个课件的 `index.html`。endpoint 优先取 env `KIDSLAB_ANALYTICS_ENDPOINT`，否则取 `package.json` 的 `kidslab.analyticsEndpoint`，**均未配置则完全不注入**，构建产物与从前一致。**本地预览地址**（`localhost` / `127.0.0.1` / `::1` / 局域网私有网段）与 DNT / GPC / `kidslab.track='off'` 一样整体空转：远端构建紧接着要跑 Playwright e2e（`127.0.0.1:4173`），这道守卫保证测试流量绝不写进生产库。
- **接收端** `server/analytics/`：自建 Rust 服务（axum + rusqlite），无第三方依赖。请求体协议、状态码、体量上限与字段截断规则都刻意与旧 Cloudflare Worker 对齐，前端无需改动。部署与运维见下方「运维」。
- **数据看板**：接收端内嵌只读看板页，浏览器打开 `https://cl-api.rry.net/` 登录后即见（账号来自 `users` 表，见下方「数据看板与账号」）。不引入第三方 BI。

## 事件字典

自动事件（课件零改动即有）：

| 事件 | 触发 | 携带 |
|---|---|---|
| `enter` | 进入课件 | 该设备第几次玩（`visits`）、是否首次（`first`） |
| `beat` | 可见状态每 30s（60 分钟封顶） | 累计活跃秒数、区间点击数 |
| `leave` | 切后台/关页（`sendBeacon` 保送达） | 累计活跃秒数、当前阶段 → **退出点** |

课件可选 API（埋点由构建注入，**务必用可选链调用**，未注入时自然空操作）：

```js
window.cool?.stage('level2');            // 阶段切换 → 哪一步退出/哪一步开始探索
window.cool?.track('flip');              // 语义动作 → 重复次数/循环行为
window.cool?.track('score', {value: 3}); // 可带数值；{stage: 'x'} 可覆盖当前阶段
```

给动作起名的口诀：**给"孩子做了什么"起名，不给"点了哪个按钮"起名**（`flip`、`drop-block`、`mix-color`，而不是 `btn3-click`）。每个课件挑 5~10 个核心动作即可。

防刷设计：同名动作连发在客户端合并成一行（`k`=次数，`streak`=最长连击），孩子连点 50 次 = 1 行 `k=50`；自定义事件每会话 ≤500 条。

## 页脚访问计数（PV/UV）

主站首页页脚显示站点累计 PV / UV，**由自建接收端提供**（不依赖任何第三方计数）：

- 脚本 `scripts/visits.js`：构建时经 `scripts/build.mjs` 压缩内联注入主站 `index.html`（与埋点同一 endpoint）；本地预览/私有网段地址同样不上报。
- `POST /api/visit`：body `{"isNewUv":bool}`，PV 恒 +1，`isNewUv` 为真时 UV +1，返回 `{site_pv,site_uv}` 写回页脚 `#visit-pv` / `#visit-uv`。是否新访客由浏览器 `localStorage: zixilu.visits` 判定。
- `GET /api/visits`：只读返回 `{site_pv,site_uv}`，计数失败时前端退化为只读展示（不重复计数）。
- 计数落在 `visit_counts` 单行表；`init_db` 仅在首次建表时写入种子 `site_pv=1419 / site_uv=1270`（承接迁移前第三方现值，之后的访问在此之上累加）。

## 数据表

事件单表 `events`，一行一个事件（另有 `visit_counts` 单行计数器与 `users` 账号表，见上）：

| 列 | 含义 | | 列 | 含义 |
|---|---|---|---|---|
| `ts` | 服务端收到的秒级时间戳 | | `t_ms` | 距进入毫秒数 |
| `name` | 事件名（`enter`/`beat`/`leave`/`stage`/`act:*`） | | `k` | 合并重复计数 |
| `course` | 课件 id | | `streak` | 连续同动作次数 |
| `session` | 会话 id | | `val` | 自定义数值 |
| `device` | 匿名设备 id | | `visits` | 该设备第几次玩 |
| `stage` | 阶段 | | `first` | 是否首次 1/0 |
| `lang` | 语言 zh/en | | `active_s` | 累计活跃秒数 |
| `pointer` | touch/mouse | | `taps` | 区间点击数 |
| `country` | 国家（粗粒度，仅反代显式提供时才落） | | | |

## 数据看板与账号

接收端自己就是看板，不需要额外的站点或第三方 BI：

| 路由 | 鉴权 | 说明 |
|---|---|---|
| `GET /` | 需登录 | 看板页（PV/UV + 六张报表）；未登录跳 `GET /login` |
| `GET /login` | 公开 | 登录页 |
| `POST /api/login` | 公开 | body `{username,password}`；成功下发 `kla_session` Cookie |
| `POST /api/logout` | 需登录 | 注销当前会话 |
| `GET /api/me` | 需登录 | `{username,admin}` |
| `POST /api/password` | 需登录 | 改自己的密码，body `{current,password}` |
| `GET /api/users` | 仅管理员 | 用户列表 |
| `POST /api/users/create` | 仅管理员 | body `{username,password,admin}` |
| `POST /api/users/delete` | 仅管理员 | body `{username}`；不能删自己，也不能删掉最后一个管理员 |
| `POST /api/users/password` | 仅管理员 | 重置他人密码，body `{username,password}` |
| `GET /api/report?days=N` | 需登录或 Bearer | 六张报表原始行 |
| `GET /healthz` | 公开 | 探活（原 `GET /` 的健康检查已让位给看板） |
| `GET /api/visits`、`POST /api/visit`、`POST /` | 公开 | 主站页脚计数与课件埋点采集，保持匿名 |

- 账号存在 `users` 表（`username` 唯一、`pass_hash` 为 Argon2 哈希、`is_admin`）；用户名 3–32 位，仅限字母/数字/`_`/`.`/`-`，密码至少 6 位。
- 登录态是进程内存里的会话 + `kla_session` Cookie（`HttpOnly`、`SameSite=Lax`、有效期 7 天且随访问续期）。**重启服务即全部登出**，需重新登录。
- 初始管理员只在 `users` 表为空时创建一次：用户名取 `KIDSLAB_ADMIN_USER`（默认 `admin`），密码取 `KIDSLAB_ADMIN_PASSWORD`；未设置该变量则随机生成 12 位密码并打印到运行日志，请从 `/www/wwwlogs/go/kidslab_analytics.log` 取回后立刻登录改密。

## 运维（自建接收端）

服务跑在 A6 的宝塔「Go 项目」里（项目名 `kidslab_analytics`），开机自启由面板托管：

| 项 | 值 |
|---|---|
| 可执行文件 | `/www/wwwroot/go/kidslab_analytics/kidslab_analytics` |
| 监听 | `127.0.0.1:20880`（仅本机，外网一律走 nginx 反代） |
| 数据库 | `/www/wwwroot/go/kidslab_analytics/kidslab_events.db`（WAL） |
| 对外入口 | `https://cl-api.rry.net`（复用 `*.rry.net` 泛域名证书） |
| 启动脚本 | `/www/server/go_project/vhost/scripts/kidslab_analytics.sh` |
| 运行日志 | `/www/wwwlogs/go/kidslab_analytics.log` |
| 访问日志 | `/www/wwwlogs/kidslab_analytics.log` |

环境变量（在面板项目设置里，或改 `env_list`）：`KIDSLAB_BIND`、`KIDSLAB_DB`、`KIDSLAB_ALLOWED_ORIGINS`（逗号分隔来源白名单，留空则不校验）、`KIDSLAB_ADMIN_USER`、`KIDSLAB_ADMIN_PASSWORD`（仅首次建号时生效）、`KIDSLAB_API_TOKEN`（可选的只读令牌，供 CLI 报表等程序化访问 `/api/report`）。

重新构建与发布：

```bash
# 1. 远程编译（Rust 一律走 remote-ai-build），产物与 Cargo.lock 回捞
python C:\Users\connor\.local\bin\mutagen\mutagen_build.py --no-sync \
  --pull=server/analytics/dist/kidslab-analytics \
  --pull=server/analytics/Cargo.lock \
  'export PATH="$HOME/.cargo/bin:$PATH" && export CARGO_TARGET_DIR=/dev/shm/target_coollearn && \
   cd server/analytics && cargo build --release && mkdir -p dist && \
   cp $CARGO_TARGET_DIR/release/kidslab-analytics dist/ && sha256sum dist/kidslab-analytics'
# 2. 上传替换 /www/wwwroot/go/kidslab_analytics/kidslab_analytics（chmod 755, www:www）
# 3. 重启 Go 项目 kidslab_analytics；核对 sha256 与体积
```

第 2、3 步一键完成（上传产物 → 原子替换 → 重启 → 探活 → 打印一次性管理员密码）：

```bash
python bt_analytics_deploy.py inspect   # 只看远端目录/启动脚本/进程
python bt_analytics_deploy.py deploy    # 上传并重启（凭据读自 .env）
```

**重启方式**：该 Go 项目**没有 systemd 单元**，由宝塔用 `nohup` 拉起、PID 写进 `/var/tmp/gopids/kidslab_analytics.pid`，所以 `systemctl restart kidslab_analytics` 无效。正确做法是按 PID 文件杀掉旧进程，再以 `www` 身份重跑启动脚本：

```bash
kill $(cat /var/tmp/gopids/kidslab_analytics.pid); sleep 1
su -s /bin/bash www -c 'bash /www/server/go_project/vhost/scripts/kidslab_analytics.sh'
```

（`bt_analytics_deploy.py` 已内置该逻辑。注意**别用 `pkill -f <二进制路径>`**：部署脚本自己的命令行里也含该路径，会把自身 shell 一起杀掉。）重启后服务以 `www` 运行，目录与 DB 保持 `www:www`，避免 root 生成的文件破坏面板下次重启。

## 查询

最省事的方式——浏览器打开看板：

```
https://cl-api.rry.net/        # 未登录会跳到 /login，用 users 表里的账号登录
```

页面上有站点累计 PV/UV、时间范围切换（7/30/90/365 天）和下面六张表；管理员右上角还能进「用户管理」（增删用户、重置密码、设管理员）。看板只读，改数据仍走 SQL。

命令行方式——仓库自带终端报表（复玩率/沉浸度/退出点/探索路径/循环行为/触屏对比一次出全）：

```bash
npm run report            # 最近 7 天
npm run report -- 30      # 最近 30 天
```

它直接调接收端的 `GET /api/report?days=N`，一次拿回下面六张表的原始行；`KIDSLAB_ANALYTICS_URL` 可覆盖基址（本机调试用 `http://127.0.0.1:20880`）。该接口需要鉴权，程序化调用时设置 `KIDSLAB_ANALYTICS_TOKEN`（与服务器 `KIDSLAB_API_TOKEN` 同值），脚本会带上 `Authorization: Bearer`。

要自己写查询时，在服务器上直接开 SQLite：

```bash
sqlite3 /www/wwwroot/go/kidslab_analytics/kidslab_events.db
```

**① 哪些课件孩子主动回来玩第二次（复玩率）**

```sql
SELECT course AS courseware,
       COUNT(DISTINCT device) AS devices,
       COUNT(*) AS opens,
       SUM(CASE WHEN visits >= 2 THEN 1 ELSE 0 END) AS repeat_opens
FROM events
WHERE name = 'enter' AND ts > strftime('%s','now') - 7*86400
GROUP BY course ORDER BY repeat_opens DESC
```

**② 哪些课件玩了 10 分钟还不腻**

```sql
SELECT course AS courseware, COUNT(*) AS sessions_over_10min
FROM (SELECT course, session, MAX(active_s) AS m FROM events
      WHERE ts > strftime('%s','now') - 7*86400 GROUP BY course, session)
WHERE m >= 600
GROUP BY course ORDER BY sessions_over_10min DESC
```

**③ 平均停留时长**

```sql
SELECT course AS courseware, AVG(m) AS avg_active_s, MAX(m) AS max_active_s
FROM (SELECT course, session, MAX(active_s) AS m FROM events
      WHERE ts > strftime('%s','now') - 7*86400 GROUP BY course, session)
GROUP BY course ORDER BY avg_active_s DESC
```

（按 `session` 取 `MAX(active_s)`——`leave` 在每次切后台都会发，直接对 `leave` 求均值会偏低。）

**④ 哪一步退出**

```sql
SELECT course AS courseware, stage, COUNT(*) AS leaves
FROM events WHERE name = 'leave' AND ts > strftime('%s','now') - 7*86400
GROUP BY course, stage ORDER BY leaves DESC
```

**⑤ 哪一步开始探索（各阶段到达率与到达耗时）**

```sql
SELECT course AS courseware, stage,
       COUNT(DISTINCT session) AS sessions_reached,
       AVG(t_ms) / 1000 AS avg_seconds_to_reach
FROM events WHERE name = 'stage' AND ts > strftime('%s','now') - 7*86400
GROUP BY course, stage ORDER BY course, avg_seconds_to_reach
```

**⑥ 循环行为——被孩子重复玩最多的动作**

```sql
SELECT course AS courseware, SUBSTR(name, 5) AS action,
       MAX(streak) AS longest_streak,
       SUM(k) AS total_times
FROM events WHERE name LIKE 'act:%' AND ts > strftime('%s','now') - 7*86400
GROUP BY course, action ORDER BY longest_streak DESC LIMIT 20
```

`longest_streak >= 50` 的动作就是你要找的"这个动作本身就很好玩"——考虑把它做成一个正式玩法。

**⑦ 触屏 vs 鼠标的活跃度差异（拖拽体验回归）**

```sql
SELECT course AS courseware, pointer, AVG(active_s) AS avg_active_s
FROM events WHERE name = 'leave' AND ts > strftime('%s','now') - 7*86400
GROUP BY course, pointer
```

## 隐私边界（面向儿童，从严）

- 设备 id 是浏览器本地生成的随机串，无法关联真实身份；接收端**不落 IP、不落 UA、不落坐标**，国家码只在反向代理显式给出 `cf-ipcountry` / `x-country-code` 时才记录（宝塔 nginx 默认不给，因此通常为空）。
- 尊重 `DNT: 1` 与 Global Privacy Control；家长/学校可设 `localStorage.setItem('kidslab.track', 'off')` 一键退出。
- 数据留在自己的服务器上，不流向任何第三方；仅用于课件迭代，不用于画像。留存时长由自己掌握，需要时直接清表或定期清理。
