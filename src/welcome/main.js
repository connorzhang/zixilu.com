/* ============================================================
   欢迎来到酷学星云 · Welcome to the CoolLearn Nebula
   Three.js: 能量核心 + 知识符号轨道 + 星河视差
   ============================================================ */
import * as THREE from './vendor/three.module.min.js';

/* ---------- 双语 ---------- */
const I18N = {
  zh: {
    back: '返回平台', kicker: 'K12 · 互动课件学习乐园', title: '酷学',
    subtitle: '让每一次学习，都像一场冒险', cta: '进入课程乐园 →',
    hint: '移动鼠标，拨动星河', credit: '为 6–18 岁的好奇心而造',
    nogl: '你的浏览器暂不支持 WebGL，但学习的星辰依然为你闪耀 ✨',
    doc: '欢迎来到酷学星云 · CoolLearn', langBtn: 'EN', lang: 'zh-CN',
  },
  en: {
    back: 'Back to platform', kicker: 'K12 · Interactive Courseware Playground', title: 'CoolLearn',
    subtitle: 'Make every lesson feel like an adventure', cta: 'Enter the playground →',
    hint: 'Move your mouse to stir the stars', credit: 'Built for curious minds aged 6–18',
    nogl: 'Your browser does not support WebGL, but the stars of learning still shine for you ✨',
    doc: 'Welcome to the CoolLearn Nebula', langBtn: '中', lang: 'en',
  },
};
let lang = localStorage.getItem('coollearn.lang') || (navigator.language?.startsWith('zh') ? 'zh' : 'en');
if (!I18N[lang]) lang = 'zh';

function applyLang() {
  const d = I18N[lang];
  document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = d[n.dataset.t]; });
  const title = document.getElementById('title');
  title.textContent = d.title;
  title.classList.toggle('title--en', lang === 'en');
  document.getElementById('langBtn').textContent = d.langBtn;
  document.documentElement.lang = d.lang;
  document.title = d.doc;
}
document.getElementById('langBtn').addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  localStorage.setItem('coollearn.lang', lang);
  applyLang();
});
applyLang();

/* ---------- 纹理工厂 ---------- */
function softCircle(size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.5)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

function glyphTexture(ch, color) {
  const s = 160;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.font = `700 ${s * 0.58}px "Baloo 2", ui-rounded, "PingFang SC", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = color;
  g.shadowBlur = s * 0.16;
  g.fillStyle = color;
  g.fillText(ch, s / 2, s / 2 + s * 0.03);
  g.shadowBlur = 0;
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.fillText(ch, s / 2, s / 2 + s * 0.03);
  return new THREE.CanvasTexture(c);
}

/* ---------- 场景 ---------- */
const canvas = document.getElementById('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch {
  document.getElementById('nogl').hidden = false;
  canvas.remove();
  throw new Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0d0a26, 0.016);

const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 200);
camera.position.set(0, 1.2, 30);

const root = new THREE.Group();
scene.add(root);

const PALETTE = [0xffd166, 0xff5d8f, 0x4cc9f0, 0xb388ff, 0x80ffdb];
const dot = softCircle();

/* 星河 starfield —— 三层深度 */
function makeStars(count, spread, size, opacity) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread;
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.62;
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
    c.set(PALETTE[(Math.random() * PALETTE.length) | 0]);
    c.lerp(new THREE.Color(0xffffff), Math.random() * 0.65);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size, map: dot, vertexColors: true, transparent: true, opacity,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}
const starsFar = makeStars(1600, 130, 0.55, 0.75);
const starsMid = makeStars(700, 80, 0.85, 0.9);
const starsNear = makeStars(220, 46, 1.35, 0.95);
root.add(starsFar, starsMid, starsNear);

/* 能量核心 energy core */
const core = new THREE.Group();
const icoWire = new THREE.Mesh(
  new THREE.IcosahedronGeometry(4.4, 1),
  new THREE.MeshBasicMaterial({ color: 0x4cc9f0, wireframe: true, transparent: true, opacity: 0.5 })
);
const icoInner = new THREE.Mesh(
  new THREE.IcosahedronGeometry(2.5, 0),
  new THREE.MeshBasicMaterial({ color: 0xff5d8f, transparent: true, opacity: 0.85 })
);
const icoInnerWire = new THREE.Mesh(
  new THREE.IcosahedronGeometry(2.52, 0),
  new THREE.MeshBasicMaterial({ color: 0xffd166, wireframe: true, transparent: true, opacity: 0.9 })
);
const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: dot, color: 0xff5d8f, transparent: true, opacity: 0.55,
  depthWrite: false, blending: THREE.AdditiveBlending,
}));
coreGlow.scale.setScalar(17);
core.add(icoWire, icoInner, icoInnerWire, coreGlow);
core.position.y = 0.4;
root.add(core);

/* 轨道环 orbit rings —— 电子云 */
const rings = [];
function makeRing(radius, tiltX, tiltZ, count, color, speed) {
  const grp = new THREE.Group();
  grp.rotation.set(tiltX, 0, tiltZ);
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = radius + (Math.random() - 0.5) * 0.5;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 0.3;
    pos[i * 3 + 2] = Math.sin(a) * r;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.34, map: dot, color, transparent: true, opacity: 0.85,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  grp.add(pts);
  /* 轨道上的亮星 comet */
  const comet = new THREE.Sprite(new THREE.SpriteMaterial({
    map: dot, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  comet.scale.setScalar(2.2);
  grp.add(comet);
  root.add(grp);
  rings.push({ grp, comet, radius, speed, phase: Math.random() * Math.PI * 2 });
}
makeRing(8.2, 0.45, 0.2, 90, 0xffd166, 0.55);
makeRing(10.6, -0.6, 0.5, 110, 0x4cc9f0, -0.38);
makeRing(13.2, 0.25, -0.75, 130, 0xb388ff, 0.28);

/* 知识符号 knowledge glyphs */
const GLYPHS = ['π', '∑', '√', 'ƒ(x)', 'Δ', '∞', 'E=mc²', 'H₂O', '{ }', '♪', '☾', '01', '∠', '⚡', '?!', '★'];
const glyphs = [];
GLYPHS.forEach((ch, i) => {
  const color = `#${new THREE.Color(PALETTE[i % PALETTE.length]).getHexString()}`;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glyphTexture(ch, color), transparent: true, opacity: 0.95, depthWrite: false,
  }));
  const a = (i / GLYPHS.length) * Math.PI * 2;
  const r = 15 + Math.random() * 9;
  const y = (Math.random() - 0.5) * 12;
  sp.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
  const s = 2.1 + Math.random() * 1.6;
  sp.scale.setScalar(s);
  root.add(sp);
  glyphs.push({ sp, baseY: y, phase: Math.random() * Math.PI * 2, spin: 0.1 + Math.random() * 0.25 });
});

/* 星云雾 nebula puffs */
for (let i = 0; i < 7; i++) {
  const puff = new THREE.Sprite(new THREE.SpriteMaterial({
    map: dot, color: PALETTE[i % PALETTE.length], transparent: true, opacity: 0.045,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  puff.position.set((Math.random() - 0.5) * 70, (Math.random() - 0.5) * 30, -18 - Math.random() * 30);
  puff.scale.setScalar(34 + Math.random() * 30);
  root.add(puff);
}

/* ---------- 交互与动画 ---------- */
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => {
  mouse.tx = (e.clientX / innerWidth - 0.5) * 2;
  mouse.ty = (e.clientY / innerHeight - 0.5) * 2;
});
addEventListener('deviceorientation', (e) => {
  if (e.gamma == null) return;
  mouse.tx = Math.max(-1, Math.min(1, e.gamma / 30));
  mouse.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
});

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = new THREE.Clock();
let running = true;
document.addEventListener('visibilitychange', () => {
  running = !document.hidden;
  if (running) { clock.getDelta(); loop(); }
});

function loop() {
  if (!running) return;
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  const tm = clock.elapsedTime;
  const speed = reduced ? 0.25 : 1;

  root.rotation.y += dt * 0.03 * speed;
  starsFar.rotation.y -= dt * 0.004 * speed;
  starsMid.rotation.y += dt * 0.008 * speed;

  core.rotation.y += dt * 0.3 * speed;
  core.rotation.x = Math.sin(tm * 0.4) * 0.16;
  const pulse = 1 + Math.sin(tm * 1.7) * 0.05;
  icoInner.scale.setScalar(pulse);
  icoInnerWire.scale.setScalar(pulse);
  icoInnerWire.rotation.y -= dt * 0.55 * speed;
  coreGlow.material.opacity = 0.42 + Math.sin(tm * 1.7) * 0.13;

  for (const r of rings) {
    r.grp.rotation.y += dt * r.speed * 0.35 * speed;
    const a = tm * r.speed + r.phase;
    r.comet.position.set(Math.cos(a) * r.radius, 0, Math.sin(a) * r.radius);
  }
  for (const g of glyphs) {
    g.sp.position.y = g.baseY + Math.sin(tm * g.spin * 2 + g.phase) * 0.9;
    g.sp.material.rotation = Math.sin(tm * g.spin + g.phase) * 0.22;
  }

  mouse.x += (mouse.tx - mouse.x) * 0.045;
  mouse.y += (mouse.ty - mouse.y) * 0.045;
  camera.position.x = mouse.x * 5.2;
  camera.position.y = 1.2 - mouse.y * 3.4;
  camera.position.z = 30 - Math.abs(mouse.x) * 2;
  camera.lookAt(0, 0.4, 0);

  renderer.render(scene, camera);
}
loop();
