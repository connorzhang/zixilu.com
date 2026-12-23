/* 自习路站点访问计数：向自建接收端 POST 记一次访问并写回页脚 PV/UV。
 * 构建时由 scripts/build.mjs 注入主站 index.html（详见 docs/analytics.md）。
 * 本地预览地址（localhost / 127.0.0.1 / ::1 / 局域网私有网段）不上报，
 * 避免 npm run preview 与 Playwright e2e 污染生产计数。 */
(() => {
  const ENDPOINT = '__VISITS_ENDPOINT__';
  const KEY = 'zixilu.visits';

  const LOCAL = /^(localhost|127(\.\d+){3}|\[?::1\]?|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2})$/i;
  try {
    if (LOCAL.test(location.hostname)) return;
  } catch { /* 忽略 */ }

  let isNewUv = true;
  try {
    if (localStorage.getItem(KEY)) isNewUv = false;
    else localStorage.setItem(KEY, '1');
  } catch (error) {
    /* 隐私模式/禁用存储：按新访客计，不影响展示 */
  }

  const paint = (data) => {
    if (!data) return;
    const pv = document.getElementById('visit-pv');
    const uv = document.getElementById('visit-uv');
    if (pv && data.site_pv != null) pv.textContent = String(data.site_pv);
    if (uv && data.site_uv != null) uv.textContent = String(data.site_uv);
  };

  const json = (url, init) =>
    fetch(url, init).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));

  const run = () => {
    json(`${ENDPOINT}/api/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isNewUv }),
      keepalive: true,
    })
      .then(paint)
      .catch(() => {
        /* 计数失败（离线/被拦截）时退化为只读展示，不重复计数 */
        json(`${ENDPOINT}/api/visits`).then(paint).catch(() => {});
      });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();
