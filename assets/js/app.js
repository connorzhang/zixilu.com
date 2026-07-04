/* ============================================================
   酷学 CoolLearn — 平台逻辑
   levels / categories / search / i18n / themes / collapse
   ============================================================ */
(() => {
  'use strict';

  /* ---------- 常量 ---------- */
  const LS = {
    lang: 'coollearn.lang',
    theme: 'coollearn.theme',
    accent: 'coollearn.accent',
    level: 'coollearn.level',
    collapsed: 'coollearn.sidebar',
  };

  const LEVELS = ['primary', 'junior', 'senior'];

  const CATS = [
    { id: 'all',         icon: '✨', color: 'var(--accent)' },
    { id: 'math',        icon: '🧮', color: 'var(--c-math)' },
    { id: 'physics',     icon: '🧲', color: 'var(--c-physics)' },
    { id: 'chemistry',   icon: '⚗️', color: 'var(--c-chemistry)' },
    { id: 'programming', icon: '💻', color: 'var(--c-programming)' },
    { id: 'science',     icon: '🔬', color: 'var(--c-science)' },
    { id: 'logic',       icon: '🧩', color: 'var(--c-logic)' },
  ];
  /* 小学只显示这些分类 */
  const PRIMARY_CATS = new Set(['all', 'math', 'programming', 'science', 'logic']);

  const ACCENTS = [
    { id: 'candy', sw: '#ff5d8f' },
    { id: 'ocean', sw: '#2f9df4' },
    { id: 'forest', sw: '#2fbf71' },
    { id: 'tangerine', sw: '#ff8a00' },
  ];

  const CHIP_INK = { logic: '#4a3200' }; // 浅色底用深字

  /* ---------- 文案 ---------- */
  const I18N = {
    zh: {
      siteName: '酷学',
      siteSub: 'CoolLearn',
      docTitle: '酷学 CoolLearn · 互动课件学习乐园',
      secLevel: '学段',
      secCats: '分类',
      searchPh: '搜索课件：分数、单摆、编程……',
      heroTitle: '嗨，小小探索家！',
      tipTheme: '切换深浅主题',
      tipLang: 'Switch to English',
      tipCollapse: '收起 / 展开侧栏',
      emptyTitle: '没有找到匹配的课件',
      emptyDesc: '换个关键词，或者去别的分类逛逛吧～',
      emptyReset: '清除筛选',
      footMade: '用 ❤ 为好奇心而建',
      langBtn: 'EN',
      count: (n) => `共 ${n} 个课件`,
      total: (n) => `· ${n} 个课件`,
      pinned: '精选',
      loadErr: '课件清单加载失败，请先运行 npm run build 并通过 npm run preview 访问。',
      levels: { primary: '小学', junior: '初中', senior: '高中' },
      lvShort: { primary: '小', junior: '初', senior: '高' },
      cats: {
        all: '全部', math: '数学', physics: '物理', chemistry: '化学',
        programming: '编程', science: '科学', logic: '逻辑', featured: '精选',
      },
    },
    en: {
      siteName: 'CoolLearn',
      siteSub: '酷学 · K12',
      docTitle: 'CoolLearn · Interactive Courseware Playground',
      secLevel: 'Stage',
      secCats: 'Subjects',
      searchPh: 'Search: fractions, pendulum, coding…',
      heroTitle: 'Hey, little explorer!',
      tipTheme: 'Toggle light / dark theme',
      tipLang: '切换到中文',
      tipCollapse: 'Collapse / expand sidebar',
      emptyTitle: 'No courseware found',
      emptyDesc: 'Try another keyword, or explore other subjects~',
      emptyReset: 'Clear filters',
      footMade: 'Built with ❤ for curiosity',
      langBtn: '中',
      count: (n) => `${n} courseware${n === 1 ? '' : 's'}`,
      total: (n) => `· ${n} items`,
      pinned: 'Featured',
      loadErr: 'Failed to load the manifest. Run `npm run build` then `npm run preview`.',
      levels: { primary: 'Primary', junior: 'Middle', senior: 'High' },
      lvShort: { primary: 'P', junior: 'M', senior: 'H' },
      cats: {
        all: 'All', math: 'Math', physics: 'Physics', chemistry: 'Chemistry',
        programming: 'Coding', science: 'Science', logic: 'Logic', featured: 'Featured',
      },
    },
  };

  /* ---------- 状态 ---------- */
  const params = new URLSearchParams(location.search);
  const state = {
    lang: params.get('lang') || localStorage.getItem(LS.lang) || (navigator.language?.startsWith('zh') ? 'zh' : 'en'),
    theme: localStorage.getItem(LS.theme) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
    accent: localStorage.getItem(LS.accent) || 'candy',
    level: params.get('level') || localStorage.getItem(LS.level) || 'primary',
    cat: params.get('cat') || 'all',
    q: params.get('q') || '',
    courses: [],
  };
  if (!LEVELS.includes(state.level)) state.level = 'primary';
  if (!['zh', 'en'].includes(state.lang)) state.lang = 'zh';
  if (!CATS.some((c) => c.id === state.cat)) state.cat = 'all';
  if (!ACCENTS.some((a) => a.id === state.accent)) state.accent = 'candy';

  const t = () => I18N[state.lang];
  const $ = (s) => document.querySelector(s);

  const el = {
    app: $('#app'), sidebar: $('#sidebar'), backdrop: $('#backdrop'),
    levelSeg: $('#levelSeg'), catList: $('#catList'), accentRow: $('#accentRow'),
    grid: $('#grid'), empty: $('#emptyBox'), search: $('#searchInput'),
    heroTitle: $('#heroTitle'), crumb: $('#crumb'), countText: $('#countText'),
    courseTotal: $('#courseTotal'),
  };

  /* ---------- 主题 / 强调色 / 语言 ---------- */
  function applyChrome() {
    const root = document.documentElement;
    root.dataset.theme = state.theme;
    root.dataset.accent = state.accent;
    root.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t().docTitle;

    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t()[n.dataset.i18n] ?? n.textContent; });
    document.querySelectorAll('[data-i18n-title]').forEach((n) => { n.title = t()[n.dataset.i18nTitle] ?? n.title; });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((n) => { n.placeholder = t()[n.dataset.i18nPlaceholder] ?? ''; });
    $('#langBtn').textContent = t().langBtn;
    el.heroTitle.innerHTML = `${t().heroTitle}<span class="hero__wave">👋</span>`;
  }

  function persist() {
    localStorage.setItem(LS.lang, state.lang);
    localStorage.setItem(LS.theme, state.theme);
    localStorage.setItem(LS.accent, state.accent);
    localStorage.setItem(LS.level, state.level);
    const p = new URLSearchParams();
    if (state.level !== 'primary') p.set('level', state.level);
    if (state.cat !== 'all') p.set('cat', state.cat);
    if (state.q) p.set('q', state.q);
    history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
  }

  /* ---------- 侧栏渲染 ---------- */
  function renderLevels() {
    el.levelSeg.innerHTML = '';
    for (const lv of LEVELS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.role = 'radio';
      b.textContent = t().levels[lv];
      b.setAttribute('aria-checked', String(state.level === lv));
      b.addEventListener('click', () => {
        state.level = lv;
        if (lv === 'primary' && !PRIMARY_CATS.has(state.cat)) state.cat = 'all';
        update();
      });
      el.levelSeg.appendChild(b);
    }
  }

  const inLevel = (c) => c.levels?.includes(state.level);

  function renderCats() {
    el.catList.innerHTML = '';
    const visible = state.level === 'primary' ? CATS.filter((c) => PRIMARY_CATS.has(c.id)) : CATS;
    for (const cat of visible) {
      const n = state.courses.filter((c) => !c.pinned && inLevel(c) && (cat.id === 'all' || c.category === cat.id)).length;
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.style.setProperty('--cat-c', cat.color);
      b.classList.toggle('is-active', state.cat === cat.id);
      b.innerHTML = `<span class="cat__dot">${cat.icon}</span><span class="cat__name"></span><span class="cat__count">${n}</span>`;
      b.querySelector('.cat__name').textContent = t().cats[cat.id];
      b.addEventListener('click', () => { state.cat = cat.id; closeDrawer(); update(); });
      li.appendChild(b);
      el.catList.appendChild(li);
    }
  }

  function renderAccents() {
    el.accentRow.innerHTML = '';
    for (const a of ACCENTS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.style.setProperty('--sw', a.sw);
      b.title = a.id;
      b.classList.toggle('is-active', state.accent === a.id);
      b.addEventListener('click', () => { state.accent = a.id; update(); });
      el.accentRow.appendChild(b);
    }
  }

  /* ---------- 过滤 + 卡片 ---------- */
  function matchQuery(c, q) {
    if (!q) return true;
    const hay = [
      c.title?.zh, c.title?.en, c.description?.zh, c.description?.en,
      ...(c.tags || []), t().cats[c.category] || c.category,
    ].join(' ').toLowerCase();
    return q.toLowerCase().trim().split(/\s+/).every((w) => hay.includes(w));
  }

  function filtered() {
    const q = state.q;
    return state.courses.filter((c) => {
      if (!matchQuery(c, q)) return false;
      if (c.pinned) return true; /* 置顶课件跳过学段/分类筛选 */
      if (!inLevel(c)) return false;
      if (state.cat !== 'all' && c.category !== state.cat) return false;
      return true;
    });
  }

  function catColor(id) {
    return (CATS.find((c) => c.id === id) || {}).color || 'var(--c-featured)';
  }

  function card(c, i) {
    const a = document.createElement('a');
    a.className = 'card';
    a.href = c.path;
    a.style.setProperty('--i', i);
    a.style.setProperty('--cat-c', c.pinned ? 'var(--c-featured)' : catColor(c.category));

    const cover = document.createElement('div');
    cover.className = 'card__cover';
    cover.innerHTML = `<span class="card__emoji">${c.icon || '📘'}</span>`;
    if (c.pinned) cover.insertAdjacentHTML('beforeend', `<span class="card__pin">⭐ ${t().pinned}</span>`);
    if (c.badge === 'new') cover.insertAdjacentHTML('beforeend', `<span class="card__new">✨</span>`);

    const body = document.createElement('div');
    body.className = 'card__body';
    const h = document.createElement('h3');
    h.className = 'card__title';
    h.textContent = c.title[state.lang];
    const p = document.createElement('p');
    p.className = 'card__desc';
    p.textContent = c.description[state.lang];
    body.append(h, p);

    const meta = document.createElement('div');
    meta.className = 'card__meta';
    const chip = document.createElement('span');
    chip.className = 'chip chip--cat';
    chip.textContent = t().cats[c.category] || c.category;
    if (CHIP_INK[c.category]) chip.style.color = CHIP_INK[c.category];
    const lvs = document.createElement('span');
    lvs.className = 'card__levels';
    for (const lv of LEVELS) {
      if (c.levels.includes(lv)) lvs.insertAdjacentHTML('beforeend', `<span class="lv" title="${t().levels[lv]}">${t().lvShort[lv]}</span>`);
    }
    meta.append(chip, lvs);

    a.append(cover, body, meta);
    return a;
  }

  function renderGrid() {
    const list = filtered();
    el.grid.innerHTML = '';
    list.forEach((c, i) => el.grid.appendChild(card(c, i)));
    el.empty.hidden = list.length > 0;
    el.countText.textContent = t().count(list.length);
    el.crumb.innerHTML = `<b>${t().levels[state.level]}</b> · ${t().cats[state.cat]}${state.q ? ` · “${esc(state.q)}”` : ''}`;
    el.courseTotal.textContent = t().total(state.courses.length);
  }

  const esc = (s) => s.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function update() {
    applyChrome();
    renderLevels();
    renderCats();
    renderAccents();
    renderGrid();
    persist();
  }

  /* ---------- 侧栏收拢 / 移动抽屉 ---------- */
  const isMobile = () => matchMedia('(max-width: 860px)').matches;

  function closeDrawer() {
    if (!isMobile()) return;
    el.app.classList.remove('menu-open');
    el.backdrop.hidden = true;
  }

  $('#collapseBtn').addEventListener('click', () => {
    const on = el.app.classList.toggle('is-collapsed');
    localStorage.setItem(LS.collapsed, on ? '1' : '');
  });
  $('#menuBtn').addEventListener('click', () => {
    el.app.classList.add('menu-open');
    el.backdrop.hidden = false;
  });
  el.backdrop.addEventListener('click', closeDrawer);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
  if (localStorage.getItem(LS.collapsed) === '1') el.app.classList.add('is-collapsed');

  /* ---------- 顶栏交互 ---------- */
  $('#themeBtn').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    update();
  });
  $('#langBtn').addEventListener('click', () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    update();
  });
  $('#resetBtn').addEventListener('click', () => {
    state.q = '';
    state.cat = 'all';
    el.search.value = '';
    update();
    el.search.focus();
  });

  let debounce = 0;
  el.search.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => { state.q = el.search.value; update(); }, 120);
  });
  addEventListener('keydown', (e) => {
    if (e.key === '/' && !/^(input|textarea)$/i.test(document.activeElement?.tagName || '')) {
      e.preventDefault();
      el.search.focus();
    }
  });

  /* ---------- 启动 ---------- */
  el.search.value = state.q;
  applyChrome();

  fetch('courseware/index.json')
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((m) => { state.courses = m.courses || []; update(); })
    .catch(() => {
      el.grid.innerHTML = '';
      el.empty.hidden = false;
      el.empty.querySelector('.empty__scope').textContent = '⚠️';
      el.empty.querySelector('h3').removeAttribute('data-i18n');
      el.empty.querySelector('h3').textContent = t().loadErr;
      el.empty.querySelector('p').textContent = '';
      el.empty.querySelector('p').removeAttribute('data-i18n');
      $('#resetBtn').hidden = true;
    });
})();
