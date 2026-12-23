#!/usr/bin/env node
/**
 * KidsLab 行为分析报表 —— 查询自建埋点服务并打印终端报表
 *
 *   npm run report            # 最近 7 天
 *   npm run report -- 30      # 最近 30 天
 *
 * 数据源：自建 Rust 接收端（server/analytics），默认 https://cl-api.rry.net，
 * 可用 env KIDSLAB_ANALYTICS_URL 覆盖（如本机调试 http://127.0.0.1:20880）。
 * `/api/report` 需要鉴权：设置 env KIDSLAB_ANALYTICS_TOKEN（对应服务端 KIDSLAB_API_TOKEN）
 * 走 `Authorization: Bearer`；未设置时按匿名请求，服务端会返回 401。
 * 事件字典与列映射见 docs/analytics.md。
 */

const BASE = (process.env.KIDSLAB_ANALYTICS_URL || 'https://cl-api.rry.net').replace(/\/+$/, '');
const TOKEN = (process.env.KIDSLAB_ANALYTICS_TOKEN || '').trim();
const DAYS = Math.max(1, parseInt(process.argv[2], 10) || 7);

async function fetchReport(days) {
  const init = TOKEN ? { headers: { authorization: `Bearer ${TOKEN}` } } : undefined;
  let res;
  try {
    res = await fetch(`${BASE}/api/report?days=${days}`, init);
  } catch (err) {
    console.error(`✗ 无法连接埋点服务 ${BASE}：${err.message}`);
    process.exit(1);
  }
  if (!res.ok) {
    console.error(`✗ 埋点服务返回 ${res.status}：${(await res.text()).slice(0, 200)}`);
    process.exit(1);
  }
  return res.json();
}

function table(title, rows, note) {
  console.log(`\n\x1b[1m▌ ${title}\x1b[0m${note ? `\x1b[2m  —— ${note}\x1b[0m` : ''}`);
  if (!rows || !rows.length) { console.log('  (暂无数据)'); return; }
  const cols = Object.keys(rows[0]);
  const width = cols.map((c) => Math.max(c.length, ...rows.map((r) => String(r[c] ?? '').length)));
  const line = (vals) => '  ' + vals.map((v, i) => String(v ?? '').padEnd(width[i] + 2)).join('');
  console.log('\x1b[2m' + line(cols) + '\x1b[0m');
  rows.forEach((r) => console.log(line(cols.map((c) => r[c]))));
}

const data = await fetchReport(DAYS);

console.log(`\x1b[1mKidsLab · 交互行为报表（最近 ${DAYS} 天）\x1b[0m\x1b[2m  ${BASE}\x1b[0m`);

table('复玩率 —— 哪些课件孩子回来玩第二次', data.repeat);

table('沉浸度 —— 每会话活跃时长', data.immersion,
  '按会话取峰值活跃分钟数；over_10min = 玩了 10 分钟还没走的会话数');

table('退出点 —— 孩子在哪一步离开', data.exit);

table('探索路径 —— 各阶段到达情况', data.path, '需要课件调用 cool.stage()');

table('循环行为 —— 被重复玩最多的动作 ⭐', data.loop,
  'longest_streak ≥ 50 ⇒ 这个动作本身就好玩，考虑做成正式玩法');

table('触屏 vs 鼠标', data.pointer);

console.log('\n\x1b[2m更多查询与列映射：docs/analytics.md\x1b[0m');
