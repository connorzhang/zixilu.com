/* ============================================================
   🌉 桥梁大亨 · CoolLearn 双语/主题模板
   —— 「语言 & 主题」段落是平台约定，整段复制、按需加 key，勿改机制
   ============================================================ */
(() => {
  'use strict';

  /* ================= 语言 & 主题 · Language & Theme ================= */
  const I18N = {
    zh: {
      doc: '桥梁大亨 · CoolLearn',
      back: '返回平台',
      title: '桥梁大亨',
      tip0: '点网格建节点，拖到另一个节点连杆；先铺水平路面，再按通车测试。',
      eyebrow: '工程设计挑战 · 设计 → 测试 → 改进',
      heroTitle: '用三角形救一辆卡车',
      levelLabel: '关卡', budgetLabel: '预算', modeLabel: '材料',
      woodTool: '🪵 木杆', steelTool: '🔩 钢梁', deckTool: '🛣️ 路面', moveTool: '✋ 调点', deleteTool: '🧽 删除',
      testBtn: '🚚 通车测试', stopBtn: '停止测试', undoBtn: '撤销', clearBtn: '清空',
      stressLow: '稳', stressMid: '吃力', stressHigh: '危险', coachName: '总工程师河狸',
      improveBtn: '回到搭建改进', nextBtn: '下一关 →', closeBtn: '继续设计',
      lv1: '① 小溪沟 · 建立信心', lv2: '② 标准峡谷 · 三角撑', lv3: '③ 重卡 · 钢木搭配',
      lv4: '④ 宽峡谷 · 中间石柱', lv5: '⑤ 预算紧缩 · 最便宜通车', lv6: '⑥ 地狱关 · 连续两辆车',
      coachStart: '先用路面板铺出卡车能走的水平线，再用木杆/钢梁把路面吊住。三角形是桥梁的秘密武器！',
      coachBudget: (left) => `预算只剩 ${left}，试试短一点的杆件，或删掉多余材料。`,
      coachTooLong: (name, max) => `${name} 太长会软趴趴，这种材料最多约 ${max} 格。`,
      coachDeckLevel: '路面板只能水平铺，卡车轮子才不会磕磕绊绊。',
      coachLimit: '材料上限 60 根。工程师也要学会少即是多！',
      coachNeedDeck: '还没有连续路面！先用 🛣️ 路面板从左岸铺到右岸。',
      coachTesting: '测试中：看杆件颜色，绿色很稳，黄色吃力，红色快断啦！',
      coachFail: '失败不是坏事，这是工程师最值钱的数据。回去加斜撑、缩短杆件或换钢梁！',
      coachWin: '漂亮！你的桥把重量分散进三角形里，卡车稳稳过河。',
      coachBrace: '小动画：同样的四边形会歪，加一根斜撑变成两个三角形，就突然硬气了。',
      reportFailTitle: '工程报告：桥塌了', reportWinTitle: '通车成功！', reportMagicTitle: '第一座合格桥诞生！',
      reportFail: (where) => `最先断裂的是${where}附近的杆件。建议：给路面下方加三角斜撑，或把这根换成钢梁。司机已跳伞，安全！`,
      reportWin: (spent, budget) => `卡车安全抵达右岸。花费 ${spent}/${budget}，结构在测试后仍保持稳定。`,
      reportBudgetRank: (best) => `本关最低通车花费：${best}`,
      firstBreakUnknown: '桥中央',
      designer: '设计师：你', safe: '安全抵达', collapse: '慢镜头坠谷',
      noUndo: '没有可撤销的步骤啦。', cleared: '清空画布，重新设计一座更聪明的桥。',
      deleteHint: '点一根杆件/节点删除；也可以右键快速删除杆件。', moveHint: '拖动普通节点微调，悬崖锚点是固定的。',
      materialHint: (name) => `当前材料：${name}。点/拖两个节点连成杆件。`,
      deckHint: '路面板有自重，只能水平铺；让它们从左岸接到右岸。',
      levelIntro: (name, span, budget) => `${name}：跨度 ${span}，预算 ${budget}。`,
      rankEmpty: '还没有通车记录',
    },
    en: {
      doc: 'Bridge Tycoon · CoolLearn',
      back: 'Back to platform',
      title: 'Bridge Tycoon',
      tip0: 'Tap the grid to create nodes, drag between nodes to add beams; place road decks, then run the truck test.',
      eyebrow: 'Engineering cycle · Design → Test → Improve',
      heroTitle: 'Save a truck with triangles',
      levelLabel: 'Level', budgetLabel: 'Budget', modeLabel: 'Material',
      woodTool: '🪵 Wood', steelTool: '🔩 Steel', deckTool: '🛣️ Deck', moveTool: '✋ Move', deleteTool: '🧽 Delete',
      testBtn: '🚚 Truck test', stopBtn: 'Stop test', undoBtn: 'Undo', clearBtn: 'Clear',
      stressLow: 'steady', stressMid: 'working', stressHigh: 'danger', coachName: 'Chief Beaver Engineer',
      improveBtn: 'Improve design', nextBtn: 'Next level →', closeBtn: 'Keep designing',
      lv1: '① Creek · confidence', lv2: '② Canyon · triangle bracing', lv3: '③ Heavy truck · materials',
      lv4: '④ Wide canyon · center pier', lv5: '⑤ Tight budget · cheapest bridge', lv6: '⑥ Inferno · two trucks',
      coachStart: 'Build a level road for the truck, then support it with wood or steel. Triangles are the secret weapon!',
      coachBudget: (left) => `Only ${left} budget left — use shorter members or delete extra material.`,
      coachTooLong: (name, max) => `${name} gets floppy when too long. Max length is about ${max} grid units.`,
      coachDeckLevel: 'Deck panels must be horizontal so the wheels can roll smoothly.',
      coachLimit: '60-member limit reached. Engineers learn that less can be more!',
      coachNeedDeck: 'No continuous road yet! Use 🛣️ deck panels from the left bank to the right bank.',
      coachTesting: 'Testing: green is calm, yellow is working hard, red is about to snap!',
      coachFail: 'Failure is valuable engineering data. Add bracing, shorten beams, or swap to steel!',
      coachWin: 'Beautiful! Your bridge spreads the load through triangles and the truck rolls across.',
      coachBrace: 'Mini demo: the same rectangle shears, but one diagonal makes two triangles and becomes stiff.',
      reportFailTitle: 'Engineering report: collapse', reportWinTitle: 'Truck test passed!', reportMagicTitle: 'First certified bridge!',
      reportFail: (where) => `The first member broke near ${where}. Try adding diagonal bracing under the deck or replacing it with steel. The driver parachuted safely!`,
      reportWin: (spent, budget) => `The truck reached the far bank. Cost ${spent}/${budget}; the structure remained stable after testing.`,
      reportBudgetRank: (best) => `Best passing cost on this level: ${best}`,
      firstBreakUnknown: 'midspan',
      designer: 'Designer: you', safe: 'safe arrival', collapse: 'slow-motion drop',
      noUndo: 'No more steps to undo.', cleared: 'Canvas cleared. Design a smarter bridge!',
      deleteHint: 'Tap a beam/node to delete; right-click a beam for quick delete.', moveHint: 'Drag normal nodes to refine; cliff anchors are fixed.',
      materialHint: (name) => `Material: ${name}. Tap/drag two nodes to connect them.`,
      deckHint: 'Deck panels are heavy and must be horizontal; connect left bank to right bank.',
      levelIntro: (name, span, budget) => `${name}: span ${span}, budget ${budget}.`,
      rankEmpty: 'No passing record yet',
    },
  };

  const LS = { lang: 'coollearn.lang', theme: 'coollearn.theme' };
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* 忽略 */ } },
  };

  let lang = store.get(LS.lang) || (navigator.language?.startsWith('zh') ? 'zh' : 'en');
  if (!I18N[lang]) lang = 'zh';
  let theme = store.get(LS.theme)
    || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  if (theme !== 'light' && theme !== 'dark') theme = 'light';

  /** 取当前语言文案；函数型 key 直接返回函数供调用方传参 */
  const t = (key) => I18N[lang][key] ?? I18N.zh[key] ?? key;
  /** 读取 CSS 主题变量（Canvas/three.js 取色必须走这里，勿硬编码） */
  const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  const langBtn = document.getElementById('langBtn');
  const themeBtn = document.getElementById('themeBtn');

  function applyLang() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('doc');
    document.querySelectorAll('[data-t]').forEach((n) => {
      const v = I18N[lang][n.dataset.t];
      if (typeof v === 'string') n.textContent = v;
    });
    if (langBtn) langBtn.textContent = lang === 'zh' ? 'EN' : '中';
    if (typeof buildLevelOptions === 'function' && document.getElementById('levelSelect')) buildLevelOptions();
    render(); // 语言切换后重绘动态文案
  }

  function applyTheme() {
    document.documentElement.dataset.theme = theme;
    if (themeBtn) themeBtn.textContent = theme === 'light' ? '🌙' : '☀️';
    /* Canvas / three.js 课件监听该事件重取 cssVar 配色 */
    dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
    render();
  }

  langBtn?.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    store.set(LS.lang, lang);
    applyLang();
  });
  themeBtn?.addEventListener('click', () => {
    theme = theme === 'light' ? 'dark' : 'light';
    store.set(LS.theme, theme);
    applyTheme();
  });

  /* ======================= ✏️ 游戏区 · Game ======================= */
  // 状态、Canvas 初始化、玩法逻辑写在这里。
  //    - 触屏：用 pointerdown/pointermove/pointerup
  //    - 画布：监听 resize 与 themechange
  //    - 音频：AudioContext 在首次用户手势里 resume()

  const $ = (sel) => document.querySelector(sel);
  const canvas = $('#stage');
  const ctx = canvas.getContext('2d');
  const levelSelect = $('#levelSelect');
  const spentEl = $('#spent');
  const budgetEl = $('#budget');
  const tipEl = $('#tip');
  const coachBubble = $('#coachBubble');
  const coachFace = $('#coachFace');
  const report = $('#report');
  const reportEmoji = $('#reportEmoji');
  const reportTitle = $('#reportTitle');
  const reportText = $('#reportText');
  const rankBox = $('#rankBox');
  const nextBtn = $('#nextBtn');
  const improveBtn = $('#improveBtn');
  const testBtn = $('#testBtn');
  const stopBtn = $('#stopBtn');
  const undoBtn = $('#undoBtn');
  const clearBtn = $('#clearBtn');

  const MATERIALS = {
    wood: { id: 'wood', name: { zh: '木杆', en: 'wood' }, cost: 0.55, max: 180, threshold: 0.095, iter: 0.74, mass: 0.35 },
    steel: { id: 'steel', name: { zh: '钢梁', en: 'steel' }, cost: 1.35, max: 270, threshold: 0.17, iter: 0.88, mass: 0.65 },
    deck: { id: 'deck', name: { zh: '路面板', en: 'deck' }, cost: 1.05, max: 145, threshold: 0.12, iter: 0.82, mass: 1.35 },
  };

  const LEVELS = [
    { id: 'creek', key: 'lv1', budget: 650, span: 390, left: 270, right: 660, deckY: 260, load: 0.62, speed: 44, trucks: 1, unlock: 0 },
    { id: 'canyon', key: 'lv2', budget: 900, span: 520, left: 220, right: 740, deckY: 250, load: 0.95, speed: 38, trucks: 1, unlock: 0 },
    { id: 'heavy', key: 'lv3', budget: 1180, span: 560, left: 210, right: 770, deckY: 242, load: 1.45, speed: 34, trucks: 1, unlock: 0 },
    { id: 'pier', key: 'lv4', budget: 1120, span: 680, left: 150, right: 830, deckY: 244, load: 1.1, speed: 36, trucks: 1, pier: 500, unlock: 0 },
    { id: 'budget', key: 'lv5', budget: 760, span: 560, left: 210, right: 770, deckY: 250, load: 1.02, speed: 37, trucks: 1, ranked: true, unlock: 0 },
    { id: 'inferno', key: 'lv6', budget: 1450, span: 650, left: 180, right: 830, deckY: 242, load: 1.28, speed: 36, trucks: 2, unlock: 0 },
  ];

  const SAVE_KEY = 'coollearn.bridgeTycoon';
  const save = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch { return {}; } })();
  save.passed = save.passed || {};
  save.failures = save.failures || {};
  save.best = save.best || {};
  save.magicSeen = !!save.magicSeen;
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ } };

  const state = {
    levelIndex: 0,
    mode: 'build',
    tool: 'wood',
    nodes: [],
    beams: [],
    history: [],
    nextNodeId: 1,
    nextBeamId: 1,
    pointer: null,
    hover: null,
    selectedNode: null,
    selectedBeam: null,
    dragNode: null,
    preview: null,
    sim: null,
    particles: [],
    fireworks: [],
    message: '',
    reportOpen: false,
    braceDemo: 0,
    magic: 0,
    lastCost: 0,
    lastTime: 0,
  };

  const view = { w: 1, h: 1, dpr: 1, scale: 1, ox: 0, oy: 0 };
  let colors = {};
  let lastFrame = performance.now();
  let accumulator = 0;
  let actx = null;
  let soundReady = false;

  function level() { return LEVELS[state.levelIndex]; }
  function levelName(lv = level()) { return t(lv.key); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function snap(v, step = 20) { return Math.round(v / step) * step; }
  function fmt(n) { return String(Math.round(n)); }
  function materialName(id) { return MATERIALS[id].name[lang] || MATERIALS[id].name.zh; }

  function refreshColors() {
    colors = {
      paper: cssVar('--paper'), paper2: cssVar('--paper-2'), card: cssVar('--card'), ink: cssVar('--ink'), inkOnAccent: cssVar('--ink-on-accent'),
      soft: cssVar('--ink-soft'), faint: cssVar('--ink-faint'), line: cssVar('--line'), strong: cssVar('--line-strong'),
      sky: cssVar('--sky'), sky2: cssVar('--sky-2'), grass: cssVar('--grass'), grass2: cssVar('--grass-2'),
      rock: cssVar('--rock'), rock2: cssVar('--rock-2'), water: cssVar('--water'), water2: cssVar('--water-2'),
      wood: cssVar('--wood'), steel: cssVar('--steel'), deck: cssVar('--deck'), accent: cssVar('--accent'),
      accent2: cssVar('--accent-2'), calm: cssVar('--stress-calm'), warm: cssVar('--stress-warm'),
      hot: cssVar('--stress-hot'), bad: cssVar('--stress-break'), glow: cssVar('--glow'), dust: cssVar('--dust'),
    };
  }

  function initLevel(idx = state.levelIndex) {
    state.levelIndex = idx;
    state.mode = 'build';
    state.nodes = [];
    state.beams = [];
    state.history = [];
    state.nextNodeId = 1;
    state.nextBeamId = 1;
    state.pointer = null;
    state.hover = null;
    state.selectedNode = null;
    state.selectedBeam = null;
    state.dragNode = null;
    state.preview = null;
    state.sim = null;
    state.particles = [];
    state.fireworks = [];
    state.reportOpen = false;
    report.hidden = true;
    document.body.classList.remove('celebrating');
    const lv = level();
    addAnchor(lv.left - 70, lv.deckY, 'left');
    addAnchor(lv.left - 35, lv.deckY - 82, 'left');
    addAnchor(lv.left - 35, lv.deckY + 82, 'left');
    addAnchor(lv.right + 70, lv.deckY, 'right');
    addAnchor(lv.right + 35, lv.deckY - 82, 'right');
    addAnchor(lv.right + 35, lv.deckY + 82, 'right');
    if (lv.pier) {
      addAnchor(lv.pier, lv.deckY + 92, 'pier');
      addAnchor(lv.pier, lv.deckY + 175, 'pier');
    }
    setCoach(t('levelIntro')(levelName(lv), lv.span, lv.budget), '🦫');
    render();
  }

  function addAnchor(x, y, side) {
    state.nodes.push({ id: state.nextNodeId++, x, y, oldx: x, oldy: y, fixed: true, side, mass: 2 });
  }

  function snapshot() {
    state.history.push(JSON.stringify({ nodes: state.nodes, beams: state.beams, nextNodeId: state.nextNodeId, nextBeamId: state.nextBeamId }));
    if (state.history.length > 40) state.history.shift();
  }

  function undo() {
    if (state.mode !== 'build') return;
    const raw = state.history.pop();
    if (!raw) { setCoach(t('noUndo'), '🦫'); return; }
    const data = JSON.parse(raw);
    state.nodes = data.nodes;
    state.beams = data.beams;
    state.nextNodeId = data.nextNodeId;
    state.nextBeamId = data.nextBeamId;
    state.selectedNode = null;
    state.selectedBeam = null;
    render();
  }

  function clearDesign() {
    if (state.mode !== 'build') return;
    snapshot();
    state.nodes = state.nodes.filter((n) => n.fixed);
    state.beams = [];
    state.selectedNode = null;
    state.selectedBeam = null;
    setCoach(t('cleared'), '🧹');
    render();
  }

  function costOfBeam(b) {
    const m = MATERIALS[b.material];
    return b.rest * m.cost;
  }

  function spent() { return state.beams.reduce((sum, b) => sum + costOfBeam(b), 0); }
  function budgetLeft() { return level().budget - spent(); }

  function worldToScreen(p) { return { x: view.ox + p.x * view.scale, y: view.oy + p.y * view.scale }; }
  function screenToWorld(x, y) { return { x: (x - view.ox) / view.scale, y: (y - view.oy) / view.scale }; }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    view.dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    view.w = Math.max(320, rect.width);
    view.h = Math.max(360, rect.height);
    canvas.width = Math.round(view.w * view.dpr);
    canvas.height = Math.round(view.h * view.dpr);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    view.scale = Math.min((view.w - 28) / 1000, (view.h - 16) / 540);
    view.ox = (view.w - 1000 * view.scale) / 2;
    view.oy = (view.h - 540 * view.scale) / 2;
    render();
  }

  function canvasPoint(e) {
    const r = canvas.getBoundingClientRect();
    return screenToWorld(e.clientX - r.left, e.clientY - r.top);
  }

  function getNode(id) { return state.nodes.find((n) => n.id === id); }
  function findNode(p, radius = 19) {
    let best = null;
    let bestD = radius / view.scale;
    for (const n of state.nodes) {
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      if (d < bestD) { best = n; bestD = d; }
    }
    return best;
  }

  function pointLineDistance(p, a, b) {
    const vx = b.x - a.x, vy = b.y - a.y;
    const len2 = vx * vx + vy * vy || 1;
    const u = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / len2, 0, 1);
    return Math.hypot(p.x - (a.x + vx * u), p.y - (a.y + vy * u));
  }

  function findBeam(p, radius = 14) {
    let best = null;
    let bestD = radius / view.scale;
    for (const b of state.beams) {
      const a = getNode(b.a), c = getNode(b.b);
      if (!a || !c) continue;
      const d = pointLineDistance(p, a, c);
      if (d < bestD) { best = b; bestD = d; }
    }
    return best;
  }

  function makeOrGetNode(p) {
    const hit = findNode(p, 18);
    if (hit) return hit;
    const lv = level();
    const node = {
      id: state.nextNodeId++,
      x: clamp(snap(p.x), 80, 920),
      y: clamp(snap(p.y), 110, 430),
      oldx: 0,
      oldy: 0,
      fixed: false,
      mass: 1,
    };
    node.oldx = node.x; node.oldy = node.y;
    if (node.x < lv.left - 25 || node.x > lv.right + 25) node.y = clamp(node.y, lv.deckY - 100, lv.deckY + 100);
    state.nodes.push(node);
    return node;
  }

  function beamExists(a, b, material) {
    return state.beams.some((x) => ((x.a === a.id && x.b === b.id) || (x.a === b.id && x.b === a.id)) && x.material === material);
  }

  function canReach(a, b, material) {
    const length = dist(a, b);
    const m = MATERIALS[material];
    if (material === 'deck' && Math.abs(a.y - b.y) > 5) { setCoach(t('coachDeckLevel'), '🛣️'); return false; }
    if (length > m.max) { setCoach(t('coachTooLong')(materialName(material), m.max / 20), '📏'); return false; }
    if (spent() + length * m.cost > level().budget + 0.001) { setCoach(t('coachBudget')(fmt(budgetLeft())), '💸'); return false; }
    return true;
  }

  function addBeam(a, b, material) {
    if (!a || !b || a.id === b.id) return false;
    if (beamExists(a, b, material)) return false;
    if (state.beams.length >= 60) { setCoach(t('coachLimit'), '📦'); return false; }
    if (!canReach(a, b, material)) return false;
    snapshot();
    if (material === 'deck') b.y = a.y;
    state.beams.push({ id: state.nextBeamId++, a: a.id, b: b.id, material, rest: dist(a, b), stress: 0, broken: false });
    state.selectedBeam = state.beams[state.beams.length - 1].id;
    state.selectedNode = null;
    sfx(material === 'deck' ? 'deck' : 'beam');
    render();
    return true;
  }

  function removeBeam(beam) {
    if (!beam) return;
    snapshot();
    state.beams = state.beams.filter((b) => b.id !== beam.id);
    state.selectedBeam = null;
    sfx('delete');
    render();
  }

  function removeNode(node) {
    if (!node || node.fixed) return;
    snapshot();
    state.beams = state.beams.filter((b) => b.a !== node.id && b.b !== node.id);
    state.nodes = state.nodes.filter((n) => n.id !== node.id);
    state.selectedNode = null;
    sfx('delete');
    render();
  }

  function isRoadContinuous() {
    const lv = level();
    const intervals = [];
    for (const b of state.beams) {
      if (b.material !== 'deck') continue;
      const a = getNode(b.a), c = getNode(b.b);
      if (!a || !c || Math.abs(a.y - c.y) > 8) continue;
      const x1 = Math.min(a.x, c.x), x2 = Math.max(a.x, c.x);
      if (Math.abs(((a.y + c.y) / 2) - lv.deckY) < 46) intervals.push([x1, x2]);
    }
    intervals.sort((a, b) => a[0] - b[0]);
    let reach = lv.left - 2;
    for (const [a, b] of intervals) {
      if (a > reach + 16) return false;
      reach = Math.max(reach, b);
      if (reach >= lv.right + 2) return true;
    }
    return reach >= lv.right;
  }

  function beginTest() {
    if (state.mode === 'test') { stopTest(); return; }
    if (!isRoadContinuous()) { setCoach(t('coachNeedDeck'), '🚧'); pulseMissingRoad(); return; }
    state.mode = 'test';
    state.sim = buildSimulation();
    state.particles = [];
    state.fireworks = [];
    state.magic = 0;
    report.hidden = true;
    document.body.classList.remove('celebrating');
    setCoach(t('coachTesting'), '🚚');
    sfx('start');
    render();
  }

  function stopTest() {
    state.mode = 'build';
    state.sim = null;
    state.particles = [];
    document.body.classList.remove('celebrating');
    setCoach(t('coachStart'), '🦫');
    render();
  }

  function buildSimulation() {
    const nodes = state.nodes.map((n) => ({
      id: n.id, x: n.x, y: n.y, oldx: n.x, oldy: n.y, fixed: n.fixed, mass: n.mass || 1,
      fx: 0, fy: 0,
    }));
    const index = new Map(nodes.map((n, i) => [n.id, i]));
    const beams = state.beams.map((b) => ({
      id: b.id, a: index.get(b.a), b: index.get(b.b), material: b.material,
      rest: b.rest, stress: 0, broken: false, flash: 0,
    }));
    for (const c of beams) {
      const m = MATERIALS[c.material].mass;
      nodes[c.a].mass += m * 0.5;
      nodes[c.b].mass += m * 0.5;
    }
    const lv = level();
    return {
      nodes, beams, brokenPieces: [], time: 0, accumulator: 0, firstBroken: null, failed: false, success: false,
      slowmo: 1, failureReason: '', truckIndex: 0, truck: makeTruck(lv), glow: 0, plate: 0,
    };
  }

  function makeTruck(lv) {
    return {
      x: lv.left - 84, y: lv.deckY - 28, vy: 0, w: 76, h: 34, wheel: 46,
      speed: lv.speed, load: lv.load, falling: false, parachute: 0, arrived: false,
    };
  }

  function simNodeByDesignId(id) {
    if (!state.sim) return null;
    return state.sim.nodes.find((n) => n.id === id);
  }

  function stepSimulation(dt) {
    const sim = state.sim;
    if (!sim || sim.success) return;
    const lv = level();
    sim.time += dt;
    const gravity = 620;
    for (const n of sim.nodes) {
      if (n.fixed) continue;
      const vx = (n.x - n.oldx) * 0.992;
      const vy = (n.y - n.oldy) * 0.992;
      n.oldx = n.x; n.oldy = n.y;
      n.x += vx;
      n.y += vy + gravity * dt * dt;
      if (n.y > 520) n.y = 520;
    }
    updateTruckContact(dt);
    for (let i = 0; i < 10; i++) {
      solveConstraints(0.9);
      solveTruckContact(i);
    }
    breakOverstressed();
    updateParticles(dt);
    updateFireworks(dt);
    if (sim.truck.y > 505 && !sim.failed) failTest('fall');
  }

  function solveConstraints(globalK) {
    const sim = state.sim;
    for (const c of sim.beams) {
      if (c.broken) continue;
      const a = sim.nodes[c.a], b = sim.nodes[c.b];
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 0.001;
      const diff = (len - c.rest) / len;
      const mat = MATERIALS[c.material];
      const w1 = a.fixed ? 0 : 1 / a.mass;
      const w2 = b.fixed ? 0 : 1 / b.mass;
      const sum = w1 + w2 || 1;
      const k = mat.iter * globalK;
      const px = dx * diff * k;
      const py = dy * diff * k;
      if (!a.fixed) { a.x += px * (w1 / sum); a.y += py * (w1 / sum); }
      if (!b.fixed) { b.x -= px * (w2 / sum); b.y -= py * (w2 / sum); }
      c.stress = Math.abs(len - c.rest) / c.rest;
    }
  }

  function roadSegments() {
    const sim = state.sim;
    if (!sim) return [];
    const out = [];
    for (const c of sim.beams) {
      if (c.broken || c.material !== 'deck') continue;
      const a = sim.nodes[c.a], b = sim.nodes[c.b];
      if (!a || !b) continue;
      const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x);
      out.push({ c, a, b, x1, x2 });
    }
    return out;
  }

  function supportAt(x) {
    for (const s of roadSegments()) {
      if (x < s.x1 - 5 || x > s.x2 + 5) continue;
      const k = clamp((x - s.a.x) / ((s.b.x - s.a.x) || 1), 0, 1);
      return { seg: s, x, y: lerp(s.a.y, s.b.y, k), k };
    }
    return null;
  }

  function updateTruckContact(dt) {
    const sim = state.sim;
    const tr = sim.truck;
    if (sim.failed) {
      tr.vy += 520 * dt;
      tr.y += tr.vy * dt;
      tr.x += tr.speed * 0.16 * dt;
      tr.parachute = Math.min(1, tr.parachute + dt * 0.8);
      return;
    }
    tr.x += tr.speed * dt;
    const left = supportAt(tr.x - tr.wheel / 2);
    const right = supportAt(tr.x + tr.wheel / 2);
    if (left && right) {
      tr.falling = false;
      tr.vy = 0;
      tr.y = (left.y + right.y) / 2 - 30;
    } else if (tr.x > level().left - 12 && tr.x < level().right + 12) {
      tr.falling = true;
      tr.vy += 580 * dt;
      tr.y += tr.vy * dt;
    }
    if (tr.x > level().right + 86 && !tr.falling) truckArrived();
  }

  function solveTruckContact(iteration) {
    const sim = state.sim;
    if (!sim || sim.failed) return;
    const tr = sim.truck;
    const wheels = [tr.x - tr.wheel / 2, tr.x + tr.wheel / 2];
    for (const wx of wheels) {
      const hit = supportAt(wx);
      if (!hit) continue;
      const { a, b } = hit.seg;
      const weight = tr.load * (iteration < 5 ? 0.18 : 0.08);
      const ka = 1 - hit.k, kb = hit.k;
      if (!a.fixed) a.y += weight * ka;
      if (!b.fixed) b.y += weight * kb;
      hit.seg.c.stress += tr.load * 0.004;
    }
  }

  function breakOverstressed() {
    const sim = state.sim;
    if (!sim || sim.success) return;
    for (const c of sim.beams) {
      if (c.broken) continue;
      const mat = MATERIALS[c.material];
      if (c.stress > mat.threshold) {
        c.broken = true;
        c.flash = 1;
        const a = sim.nodes[c.a], b = sim.nodes[c.b];
        if (!sim.firstBroken) sim.firstBroken = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, material: c.material };
        addBrokenPieces(a, b, c.material);
        spawnDust((a.x + b.x) / 2, (a.y + b.y) / 2, 22);
        sfx('break');
        if (c.material === 'deck' || c.stress > mat.threshold * 1.3) failTest('break');
      }
    }
  }

  function truckArrived() {
    const sim = state.sim;
    const lv = level();
    sim.truckIndex += 1;
    if (sim.truckIndex < lv.trucks) {
      sim.truck = makeTruck(lv);
      sim.truck.y -= 8;
      setCoach(lang === 'zh' ? '第一辆通过，第二辆接着来！桥还撑得住吗？' : 'First truck passed; here comes the second. Can it still hold?', '🚚');
      return;
    }

    function addBrokenPieces(a, b, material) {
      const sim = state.sim;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const kick = material === 'steel' ? 70 : 95;
      sim.brokenPieces.push(
        { x1: a.x, y1: a.y, x2: mx, y2: my, vx: -kick * 0.35, vy: -kick, rot: -0.08, material, age: 0, life: 2.8 },
        { x1: mx, y1: my, x2: b.x, y2: b.y, vx: kick * 0.35, vy: -kick * 0.8, rot: 0.1, material, age: 0, life: 2.8 },
      );
    }
    sim.success = true;
    sim.glow = 1;
    sim.plate = 0;
    state.lastCost = Math.round(spent());
    state.lastTime = sim.time;
    save.passed[lv.id] = true;
    if (lv.ranked) {
      const old = save.best[lv.id];
      if (!old || state.lastCost < old) save.best[lv.id] = state.lastCost;
    }
    persist();
    sfx('win');
    startCelebration();
    setCoach(t('coachWin'), '🏆');
    setTimeout(() => showWinReport(), 950);
  }

  function failTest(reason) {
    const sim = state.sim;
    if (!sim || sim.failed || sim.success) return;
    sim.failed = true;
    sim.failureReason = reason;
    sim.truck.falling = true;
    sim.truck.vy = Math.max(sim.truck.vy, 40);
    save.failures[level().id] = (save.failures[level().id] || 0) + 1;
    persist();
    setCoach(t('coachFail'), '🪂');
    if (level().id === 'canyon' && save.failures[level().id] >= 2) state.braceDemo = 5.8;
    setTimeout(() => showFailReport(), 1150);
  }

  function firstBreakText() {
    const p = state.sim?.firstBroken;
    if (!p) return t('firstBreakUnknown');
    if (lang === 'zh') {
      if (p.x < level().left + level().span * 0.33) return '左侧桥面';
      if (p.x > level().right - level().span * 0.33) return '右侧桥面';
      return '桥中央';
    }
    if (p.x < level().left + level().span * 0.33) return 'the left approach';
    if (p.x > level().right - level().span * 0.33) return 'the right approach';
    return 'midspan';
  }

  function showFailReport() {
    if (state.mode !== 'test' || !state.sim?.failed || state.reportOpen) return;
    state.reportOpen = true;
    reportEmoji.textContent = '🪂';
    reportTitle.textContent = t('reportFailTitle');
    reportText.textContent = t('reportFail')(firstBreakText());
    rankBox.hidden = true;
    nextBtn.hidden = true;
    improveBtn.textContent = t('improveBtn');
    report.hidden = false;
  }

  function showWinReport() {
    if (state.mode !== 'test' || !state.sim?.success || state.reportOpen) return;
    state.reportOpen = true;
    const firstMagic = !save.magicSeen;
    if (firstMagic) { save.magicSeen = true; persist(); }
    reportEmoji.textContent = firstMagic ? '🌟' : '🏁';
    reportTitle.textContent = firstMagic ? t('reportMagicTitle') : t('reportWinTitle');
    reportText.textContent = t('reportWin')(state.lastCost, level().budget);
    if (level().ranked) {
      rankBox.hidden = false;
      rankBox.textContent = t('reportBudgetRank')(save.best[level().id] || t('rankEmpty'));
    } else rankBox.hidden = true;
    nextBtn.hidden = state.levelIndex >= LEVELS.length - 1;
    improveBtn.textContent = t('closeBtn');
    report.hidden = false;
  }

  function returnToBuild() {
    report.hidden = true;
    state.reportOpen = false;
    const keepSuccess = state.sim?.success;
    state.mode = 'build';
    state.sim = null;
    state.particles = [];
    document.body.classList.toggle('celebrating', !!keepSuccess);
    render();
  }

  function nextLevel() {
    report.hidden = true;
    state.reportOpen = false;
    initLevel(Math.min(LEVELS.length - 1, state.levelIndex + 1));
  }

  function pulseMissingRoad() {
    state.beams.forEach((b) => { if (b.material === 'deck') b.flash = 1; });
  }

  function spawnDust(x, y, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 30 + Math.random() * 120;
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.7 + Math.random() * 0.8, age: 0, r: 2 + Math.random() * 5 });
    }
  }

  function updateParticles(dt) {
    for (const p of state.particles) {
      p.age += dt;
      p.vy += 260 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    state.particles = state.particles.filter((p) => p.age < p.life);
    const sim = state.sim;
    if (sim?.brokenPieces) {
      for (const piece of sim.brokenPieces) {
        piece.age += dt;
        piece.vy += 360 * dt;
        piece.x1 += piece.vx * dt; piece.x2 += piece.vx * dt;
        piece.y1 += piece.vy * dt; piece.y2 += piece.vy * dt;
        const cx = (piece.x1 + piece.x2) / 2, cy = (piece.y1 + piece.y2) / 2;
        const ca = Math.cos(piece.rot), sa = Math.sin(piece.rot);
        for (const key of [['x1', 'y1'], ['x2', 'y2']]) {
          const dx = piece[key[0]] - cx, dy = piece[key[1]] - cy;
          piece[key[0]] = cx + dx * ca - dy * sa;
          piece[key[1]] = cy + dx * sa + dy * ca;
        }
      }
      sim.brokenPieces = sim.brokenPieces.filter((p) => p.age < p.life);
    }
  }

  function startCelebration() {
    document.body.classList.add('celebrating');
    for (let i = 0; i < 46; i++) {
      state.fireworks.push({
        x: level().left + Math.random() * level().span,
        y: 110 + Math.random() * 160,
        vx: (Math.random() - 0.5) * 90,
        vy: -40 - Math.random() * 120,
        life: 0.9 + Math.random() * 1.4,
        age: 0,
        kind: i % 4,
      });
    }
  }

  function updateFireworks(dt) {
    const sim = state.sim;
    if (sim?.success) {
      sim.glow = Math.max(0, sim.glow - dt * 0.08);
      sim.plate = Math.min(1, sim.plate + dt * 0.7);
    }
    for (const f of state.fireworks) {
      f.age += dt;
      f.vy += 120 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
    }
    state.fireworks = state.fireworks.filter((f) => f.age < f.life);
  }

  function setCoach(msg, face = '🦫') {
    coachFace.textContent = face;
    coachBubble.textContent = msg;
    coachBubble.classList.remove('pop');
    void coachBubble.offsetWidth;
    coachBubble.classList.add('pop');
    state.message = msg;
  }

  function setTool(tool) {
    if (state.mode !== 'build') return;
    state.tool = tool;
    document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('on', b.dataset.tool === tool));
    if (tool === 'delete') setCoach(t('deleteHint'), '🧽');
    else if (tool === 'move') setCoach(t('moveHint'), '✋');
    else if (tool === 'deck') setCoach(t('deckHint'), '🛣️');
    else setCoach(t('materialHint')(materialName(tool)), tool === 'wood' ? '🪵' : '🔩');
  }

  function handlePointerDown(e) {
    if (state.mode !== 'build') return;
    soundReady = true;
    resumeAudio();
    canvas.setPointerCapture?.(e.pointerId);
    const p = canvasPoint(e);
    state.pointer = p;
    state.hover = null;
    if (e.button === 2) {
      const b = findBeam(p);
      if (b) removeBeam(b);
      return;
    }
    if (state.tool === 'delete') {
      const b = findBeam(p);
      if (b) { removeBeam(b); return; }
      const n = findNode(p);
      if (n) removeNode(n);
      return;
    }
    if (state.tool === 'move') {
      const n = findNode(p);
      if (n && !n.fixed) {
        state.dragNode = n.id;
        state.selectedNode = n.id;
        state.selectedBeam = null;
        snapshot();
      }
      return;
    }
    const start = makeOrGetNode(p);
    state.selectedNode = start.id;
    state.selectedBeam = null;
    state.preview = { from: start.id, to: p, ok: true };
    render();
  }

  function handlePointerMove(e) {
    const p = canvasPoint(e);
    state.pointer = p;
    if (state.mode !== 'build') return;
    if (state.dragNode) {
      const n = getNode(state.dragNode);
      if (n && !n.fixed) {
        n.x = clamp(snap(p.x), 80, 920);
        n.y = clamp(snap(p.y), 105, 430);
        for (const b of state.beams) if (b.a === n.id || b.b === n.id) b.rest = dist(getNode(b.a), getNode(b.b));
        render();
      }
      return;
    }
    if (state.preview) {
      const from = getNode(state.preview.from);
      const toNode = findNode(p, 21);
      const target = toNode || { x: snap(p.x), y: snap(p.y) };
      state.preview.to = target;
      state.preview.ok = !!from && from.id !== toNode?.id && canPreview(from, target, state.tool);
      render();
      return;
    }
    state.hover = findNode(p, 16) || findBeam(p, 10);
    render();
  }

  function canPreview(a, b, material) {
    const length = Math.hypot(a.x - b.x, a.y - b.y);
    if (!MATERIALS[material]) return false;
    if (material === 'deck' && Math.abs(a.y - b.y) > 5) return false;
    if (length > MATERIALS[material].max) return false;
    if (spent() + length * MATERIALS[material].cost > level().budget + 0.001) return false;
    return true;
  }

  function handlePointerUp(e) {
    if (state.mode !== 'build') return;
    const p = canvasPoint(e);
    if (state.dragNode) {
      state.dragNode = null;
      sfx('beam');
      render();
      return;
    }
    if (!state.preview) return;
    const a = getNode(state.preview.from);
    let b = findNode(p, 22);
    if (!b) b = makeOrGetNode(p);
    addBeam(a, b, state.tool);
    state.preview = null;
    render();
  }

  function sfx(name) {
    if (!soundReady) return;
    resumeAudio();
    if (!actx) return;
    const now = actx.currentTime;
    const notes = {
      beam: [[540, 0.06, 'triangle', 0.08], [760, 0.08, 'triangle', 0.06, 0.04]],
      deck: [[280, 0.06, 'square', 0.05], [410, 0.09, 'triangle', 0.07, 0.05]],
      delete: [[180, 0.08, 'sawtooth', 0.05]],
      start: [[220, 0.08, 'square', 0.05], [330, 0.08, 'square', 0.04, 0.08], [440, 0.12, 'square', 0.04, 0.16]],
      break: [[80, 0.22, 'sawtooth', 0.09], [130, 0.18, 'sawtooth', 0.04, 0.03]],
      win: [[523, 0.12, 'triangle', 0.08], [659, 0.12, 'triangle', 0.08, 0.09], [784, 0.16, 'triangle', 0.08, 0.18], [1047, 0.22, 'triangle', 0.07, 0.3]],
    }[name] || [];
    for (const [freq, dur, type, gain, delay = 0] of notes) tone(freq, dur, type, gain, now + delay);
  }

  function resumeAudio() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
    } catch { /* ignore */ }
  }

  function tone(freq, dur, type, gain, when) {
    try {
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(gain, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + dur);
      o.connect(g).connect(actx.destination);
      o.start(when);
      o.stop(when + dur + 0.02);
    } catch { /* ignore */ }
  }

  function drawBackground() {
    ctx.clearRect(0, 0, view.w, view.h);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, view.h);
    skyGrad.addColorStop(0, colors.sky);
    skyGrad.addColorStop(1, colors.paper2);
    ctx.fillStyle = skyGrad;
    roundRect(0, 0, view.w, view.h, 16, true, false);
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    drawGrid();
    drawCliffs();
    drawWater();
    drawBraceDemo();
    ctx.restore();
  }

  function drawGrid() {
    ctx.save();
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1 / view.scale;
    ctx.globalAlpha = 0.48;
    for (let x = 80; x <= 920; x += 20) line(x, 90, x, 430);
    for (let y = 110; y <= 430; y += 20) line(80, y, 920, y);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawCliffs() {
    const lv = level();
    const floor = 480;
    ctx.save();
    ctx.fillStyle = colors.rock;
    ctx.strokeStyle = colors.strong;
    ctx.lineWidth = 3 / view.scale;
    rockShape(0, lv.left - 82, lv.deckY - 120, floor, 'left');
    rockShape(lv.right + 82, 1000, lv.deckY - 120, floor, 'right');
    if (lv.pier) {
      ctx.fillStyle = colors.rock2;
      roundRect(lv.pier - 35, lv.deckY + 96, 70, floor - lv.deckY - 48, 14, true, true);
      ctx.fillStyle = colors.grass;
      roundRect(lv.pier - 45, lv.deckY + 86, 90, 22, 12, true, true);
    }
    ctx.fillStyle = colors.grass;
    roundRect(0, lv.deckY - 140, lv.left - 74, 26, 12, true, true);
    roundRect(lv.right + 74, lv.deckY - 140, 1000 - lv.right - 74, 26, 12, true, true);
    ctx.restore();
  }

  function rockShape(x1, x2, top, floor, side) {
    ctx.beginPath();
    if (side === 'left') {
      ctx.moveTo(x1, top); ctx.lineTo(x2 - 26, top + 8); ctx.lineTo(x2, floor); ctx.lineTo(x1, floor);
    } else {
      ctx.moveTo(x1 + 26, floor); ctx.lineTo(x1, top + 8); ctx.lineTo(x2, top); ctx.lineTo(x2, floor);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = colors.rock2; ctx.lineWidth = 2 / view.scale; ctx.globalAlpha = 0.72;
    for (let y = top + 48; y < floor - 20; y += 48) line(x1 + 22, y, x2 - 18, y + (side === 'left' ? 12 : -12));
    ctx.globalAlpha = 1;
  }

  function drawWater() {
    const g = ctx.createLinearGradient(0, 410, 0, 530);
    g.addColorStop(0, colors.water);
    g.addColorStop(1, colors.water2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 430);
    for (let x = 0; x <= 1000; x += 40) ctx.quadraticCurveTo(x + 20, 420 + Math.sin((performance.now() / 550) + x) * 4, x + 40, 430);
    ctx.lineTo(1000, 540); ctx.lineTo(0, 540); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = colors.card; ctx.lineWidth = 2 / view.scale; ctx.globalAlpha = 0.55;
    for (let x = 250; x < 760; x += 90) line(x, 458 + Math.sin(x) * 4, x + 42, 458 + Math.cos(x) * 4);
    ctx.globalAlpha = 1;
  }

  function drawDesign() {
    const sim = state.sim;
    if (sim) drawSimBeams();
    else drawBuildBeams();
    drawNodes(sim ? sim.nodes : state.nodes);
    drawPreview();
    drawParticles();
    drawBrokenPieces();
    drawFireworks();
    if (sim) drawTruck();
    if (sim?.success) drawPlaque(sim.plate);
  }

  function drawBuildBeams() {
    for (const b of state.beams) drawBeam(getNode(b.a), getNode(b.b), b, b.id === state.selectedBeam ? 1 : 0, b.stress || 0);
  }

  function drawSimBeams() {
    const sim = state.sim;
    for (const b of sim.beams) {
      if (b.broken) continue;
      const selected = sim.firstBroken && Math.abs((sim.nodes[b.a].x + sim.nodes[b.b].x) / 2 - sim.firstBroken.x) < 1 ? 1 : 0;
      drawBeam(sim.nodes[b.a], sim.nodes[b.b], b, selected, b.stress);
    }
  }

  function drawBeam(a, b, beam, selected, stress) {
    if (!a || !b) return;
    const mat = beam.material;
    const width = mat === 'deck' ? 14 : mat === 'steel' ? 8 : 7;
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stressColor(stress, mat);
    ctx.lineWidth = (width + selected * 5) / view.scale * view.scale;
    if (selected) {
      ctx.shadowColor = colors.accent2;
      ctx.shadowBlur = 18;
    }
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    if (mat === 'deck') {
      ctx.strokeStyle = colors.strong;
      ctx.lineWidth = 2 / view.scale;
      line(a.x, a.y - 8, b.x, b.y - 8);
      line(a.x, a.y + 8, b.x, b.y + 8);
      for (let k = 0.15; k < 1; k += 0.22) {
        const x = lerp(a.x, b.x, k), y = lerp(a.y, b.y, k);
        line(x, y - 7, x, y + 7);
      }
    } else if (mat === 'wood') {
      ctx.strokeStyle = colors.strong;
      ctx.lineWidth = 1.5 / view.scale;
      ctx.globalAlpha = 0.42;
      line(a.x, a.y, b.x, b.y);
    }
    ctx.restore();
  }

  function stressColor(stress, mat) {
    if (state.sim?.success) return Math.sin(performance.now() / 230) > 0 ? colors.calm : colors.glow;
    if (stress > MATERIALS[mat].threshold * 0.8) return colors.bad;
    if (stress > MATERIALS[mat].threshold * 0.55) return colors.hot;
    if (stress > MATERIALS[mat].threshold * 0.28) return colors.warm;
    if (state.mode === 'test') return colors.calm;
    return mat === 'steel' ? colors.steel : mat === 'deck' ? colors.deck : colors.wood;
  }

  function drawNodes(nodes) {
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    for (const n of nodes) {
      const selected = n.id === state.selectedNode;
      ctx.fillStyle = n.fixed ? colors.accent2 : colors.card;
      ctx.strokeStyle = selected ? colors.accent : colors.strong;
      ctx.lineWidth = (selected ? 4 : 2.5) / view.scale;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.fixed ? 10 : 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (n.fixed) {
        ctx.fillStyle = colors.strong;
        ctx.font = `${18 / view.scale}px ${cssVar('--font')}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('⚓', n.x, n.y - 1);
      }
    }
    ctx.restore();
  }

  function drawPreview() {
    if (!state.preview) return;
    const a = getNode(state.preview.from);
    if (!a) return;
    const b = state.preview.to;
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    ctx.setLineDash([10 / view.scale, 8 / view.scale]);
    ctx.strokeStyle = state.preview.ok ? colors.accent : colors.bad;
    ctx.lineWidth = 5 / view.scale;
    line(a.x, a.y, b.x, b.y);
    ctx.restore();
  }

  function drawTruck() {
    const sim = state.sim;
    const tr = sim.truck;
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    ctx.translate(tr.x, tr.y);
    const wobble = Math.sin(sim.time * 12) * (tr.falling ? 0.22 : 0.04);
    ctx.rotate(wobble);
    ctx.fillStyle = colors.accent;
    ctx.strokeStyle = colors.strong;
    ctx.lineWidth = 2.5 / view.scale;
    roundRect(-38, -20, 76, 32, 7, true, true);
    ctx.fillStyle = colors.accent2;
    roundRect(4, -38, 30, 22, 5, true, true);
    ctx.fillStyle = colors.card;
    roundRect(10, -34, 15, 10, 3, true, true);
    ctx.fillStyle = colors.strong;
    for (const x of [-23, 23]) {
      ctx.beginPath(); ctx.arc(x, 15, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = colors.card;
      ctx.beginPath(); ctx.arc(x, 15, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = colors.strong;
    }
    ctx.restore();
    if (tr.falling || sim.failed) drawParachute(tr);
  }

  function drawParachute(tr) {
    const k = tr.parachute || 0;
    if (k <= 0) return;
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    const x = tr.x - 22, y = tr.y - 56 - k * 50;
    ctx.strokeStyle = colors.strong;
    ctx.lineWidth = 1.5 / view.scale;
    line(x, y, tr.x - 10, tr.y - 13);
    line(x + 44, y, tr.x - 10, tr.y - 13);
    ctx.fillStyle = colors.card;
    ctx.beginPath();
    ctx.arc(x + 22, y, 24 * k, Math.PI, Math.PI * 2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.font = `${24 / view.scale}px ${cssVar('--font')}`;
    ctx.fillText('🧑‍✈️', tr.x - 12, tr.y - 8);
    ctx.restore();
  }

  function drawParticles() {
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    for (const p of state.particles) {
      const alpha = 1 - p.age / p.life;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = colors.dust;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawBrokenPieces() {
    const pieces = state.sim?.brokenPieces || [];
    if (!pieces.length) return;
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    ctx.lineCap = 'round';
    for (const p of pieces) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.strokeStyle = p.material === 'steel' ? colors.steel : p.material === 'deck' ? colors.deck : colors.wood;
      ctx.lineWidth = (p.material === 'deck' ? 9 : 6) / view.scale;
      line(p.x1, p.y1, p.x2, p.y2);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawFireworks() {
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    const palette = [colors.accent, colors.accent2, colors.calm, colors.water];
    for (const f of state.fireworks) {
      ctx.globalAlpha = 1 - f.age / f.life;
      ctx.fillStyle = palette[f.kind] || colors.accent;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.age * 8);
      roundRect(-4, -6, 8, 12, 2, true, false);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawPlaque(k) {
    const lv = level();
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    const y = lv.deckY - 130 * k;
    ctx.globalAlpha = k;
    ctx.fillStyle = colors.accent2;
    ctx.strokeStyle = colors.strong;
    ctx.lineWidth = 2.5 / view.scale;
    roundRect(lv.right + 93, y - 42, 122, 56, 10, true, true);
    ctx.fillStyle = colors.inkOnAccent;
    ctx.font = `${15 / view.scale}px ${cssVar('--font')}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t('designer'), lv.right + 154, y - 14);
    line(lv.right + 112, y + 14, lv.right + 112, lv.deckY + 16);
    line(lv.right + 196, y + 14, lv.right + 196, lv.deckY + 16);
    ctx.restore();
  }

  function drawBraceDemo() {
    if (state.braceDemo <= 0) return;
    const k = Math.min(1, state.braceDemo / 5.8);
    state.braceDemo = Math.max(0, state.braceDemo - 1 / 60);
    const x = 398, y = 112;
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 2);
    ctx.fillStyle = colors.card;
    ctx.strokeStyle = colors.strong;
    ctx.lineWidth = 2 / view.scale;
    roundRect(x - 120, y - 54, 250, 102, 18, true, true);
    ctx.font = `${16 / view.scale}px ${cssVar('--font')}`;
    ctx.fillStyle = colors.ink;
    ctx.textAlign = 'center';
    ctx.fillText(lang === 'zh' ? '加一根斜撑，四边形变两个三角形' : 'One diagonal turns a rectangle into two triangles', x + 5, y - 30);
    ctx.strokeStyle = colors.bad; ctx.lineWidth = 5 / view.scale;
    const shear = Math.sin(performance.now() / 220) * 10;
    line(x - 92 + shear, y - 5, x - 28 + shear, y - 5); line(x - 28 + shear, y - 5, x - 18 - shear, y + 35);
    line(x - 18 - shear, y + 35, x - 82 - shear, y + 35); line(x - 82 - shear, y + 35, x - 92 + shear, y - 5);
    ctx.strokeStyle = colors.calm;
    line(x + 35, y - 5, x + 100, y - 5); line(x + 100, y - 5, x + 100, y + 35);
    line(x + 100, y + 35, x + 35, y + 35); line(x + 35, y + 35, x + 35, y - 5); line(x + 35, y + 35, x + 100, y - 5);
    if (state.braceDemo < 5.65 && state.braceDemo > 5.2) setCoach(t('coachBrace'), '📐');
    ctx.restore();
  }

  function roundRect(x, y, w, h, r, fill, stroke) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  function renderHud() {
    spentEl.textContent = fmt(spent());
    budgetEl.textContent = ` / ${level().budget}`;
    const over = spent() > level().budget;
    spentEl.style.color = over ? 'var(--stress-break)' : 'var(--accent)';
    testBtn.hidden = state.mode === 'test';
    stopBtn.hidden = state.mode !== 'test';
    undoBtn.disabled = state.mode !== 'build' || !state.history.length;
    clearBtn.disabled = state.mode !== 'build';
    levelSelect.value = String(state.levelIndex);
    tipEl.textContent = state.mode === 'test' ? t('coachTesting') : t('tip0');
  }

  /** 每帧/每次状态变化的统一渲染入口（语言、主题切换都会调用） */
  function render() {
    refreshColors();
    renderHud();
    drawBackground();
    drawDesign();
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (state.mode === 'test' && state.sim && !state.reportOpen) {
      accumulator += dt;
      const step = 1 / 60;
      let guard = 0;
      while (accumulator >= step && guard < 5) {
        stepSimulation(step * (state.sim.failed ? 0.38 : 1));
        accumulator -= step;
        guard++;
      }
    } else {
      updateParticles(dt);
      updateFireworks(dt);
      if (state.braceDemo > 0) state.braceDemo = Math.max(0, state.braceDemo - dt);
    }
    render();
    requestAnimationFrame(tick);
  }

  function buildLevelOptions() {
    levelSelect.innerHTML = '';
    LEVELS.forEach((lv, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = t(lv.key);
      levelSelect.appendChild(opt);
    });
    levelSelect.value = String(state.levelIndex);
  }

  document.querySelectorAll('.tool').forEach((btn) => btn.addEventListener('click', () => setTool(btn.dataset.tool)));
  testBtn.addEventListener('click', beginTest);
  stopBtn.addEventListener('click', stopTest);
  undoBtn.addEventListener('click', undo);
  clearBtn.addEventListener('click', clearDesign);
  improveBtn.addEventListener('click', returnToBuild);
  nextBtn.addEventListener('click', nextLevel);
  levelSelect.addEventListener('change', () => initLevel(Number(levelSelect.value)));
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerup', handlePointerUp);
  canvas.addEventListener('pointercancel', handlePointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('resize', resize);
  addEventListener('themechange', () => { refreshColors(); render(); });

  /* ============================ 启动 ============================ */
  buildLevelOptions();
  resize();
  initLevel(0);
  applyTheme();
  applyLang();
  requestAnimationFrame(tick);
})();
