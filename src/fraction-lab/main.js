/* 分数披萨店 Fraction Pizzeria */
(() => {
  'use strict';

  const I18N = {
    zh: {
      back: '返回平台', title: '分数披萨店', langBtn: 'EN', doc: '分数披萨店 · CoolLearn',
      numerator: '分子 · 吃掉几块', denominator: '分母 · 切成几块',
      pizzaTitle: '披萨图 · 点一块试试', barTitle: '巧克力条', lineTitle: '数轴上的位置',
      cap: (n, d) => `一共切成 ${d} 块，吃掉了 ${n} 块`,
      simplest: (f) => `✔ ${f} 已经是最简分数啦`,
      simplify: (f, s, g) => `✂️ 约分：${f} 的分子和分母同时 ÷${g}，得到 ${s}`,
      equiv: (list) => `👯 等值分数：${list.join(' = ')}`,
      zero: '🍽️ 一块都还没吃，分数是 0',
      full: '🎉 整个披萨都吃完了，正好是 1！',
    },
    en: {
      back: 'Back to platform', title: 'Fraction Pizzeria', langBtn: '中', doc: 'Fraction Pizzeria · CoolLearn',
      numerator: 'Numerator · slices eaten', denominator: 'Denominator · total slices',
      pizzaTitle: 'Pizza chart · tap a slice', barTitle: 'Chocolate bar', lineTitle: 'On the number line',
      cap: (n, d) => `Cut into ${d} slices, ${n} eaten`,
      simplest: (f) => `✔ ${f} is already in simplest form`,
      simplify: (f, s, g) => `✂️ Simplify: divide top and bottom of ${f} by ${g} → ${s}`,
      equiv: (list) => `👯 Equivalent fractions: ${list.join(' = ')}`,
      zero: '🍽️ No slice eaten yet — the fraction is 0',
      full: '🎉 The whole pizza is gone — exactly 1!',
    },
  };
  let lang = localStorage.getItem('coollearn.lang') || 'zh';
  if (!I18N[lang]) lang = 'zh';

  let num = 3, den = 8;
  const $ = (s) => document.querySelector(s);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);

  /* ---------- 披萨 ---------- */
  function slicePath(a0, a1, r = 92) {
    const x0 = Math.cos(a0) * r, y0 = Math.sin(a0) * r;
    const x1 = Math.cos(a1) * r, y1 = Math.sin(a1) * r;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M0,0 L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z`;
  }

  function drawPizza() {
    const svg = $('#pizza');
    svg.innerHTML = '';
    const NS = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < den; i++) {
      const a0 = (i / den) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / den) * Math.PI * 2 - Math.PI / 2;
      let sl;
      if (den === 1) {
        sl = document.createElementNS(NS, 'circle');
        sl.setAttribute('r', '92');
      } else {
        sl = document.createElementNS(NS, 'path');
        sl.setAttribute('d', slicePath(a0, a1));
      }
      sl.setAttribute('class', `slice ${i < num ? 'eaten' : 'left'}`);
      sl.addEventListener('click', () => { num = i + 1 === num ? i : i + 1; update(); });
      svg.appendChild(sl);
      /* 意大利辣香肠 pepperoni */
      const mid = (a0 + a1) / 2;
      const pr = den === 1 ? 40 : 58;
      const pep = document.createElementNS(NS, 'circle');
      pep.setAttribute('class', 'pepper');
      pep.setAttribute('cx', (Math.cos(mid) * pr).toFixed(1));
      pep.setAttribute('cy', (Math.sin(mid) * pr).toFixed(1));
      pep.setAttribute('r', Math.max(5, 13 - den * 0.55));
      pep.setAttribute('fill', i < num ? '#c1272d' : '#e8a4a0');
      pep.setAttribute('stroke', '#4a2c12');
      pep.setAttribute('stroke-width', '2');
      svg.appendChild(pep);
    }
  }

  /* ---------- 其它视图 ---------- */
  function drawBar() {
    const box = $('#barChart');
    box.innerHTML = '';
    for (let i = 0; i < den; i++) {
      const s = document.createElement('span');
      if (i < num) s.className = 'on';
      box.appendChild(s);
    }
  }

  function facts() {
    const t = I18N[lang];
    const fr = `${num}/${den}`;
    if (num === 0) { $('#simpleFact').textContent = t.zero; }
    else if (num === den) { $('#simpleFact').textContent = t.full; }
    else {
      const g = gcd(num, den);
      $('#simpleFact').textContent = g === 1
        ? t.simplest(fr)
        : t.simplify(fr, `${num / g}/${den / g}`, g);
    }
    const eq = [1, 2, 3].map((k) => `${num * k}/${den * k}`);
    $('#equivFact').textContent = num === 0 ? '' : t.equiv(eq);
  }

  function update() {
    num = Math.max(0, Math.min(num, den));
    const t = I18N[lang];
    const v = num / den;
    $('#numShow').textContent = num; $('#numOut').textContent = num;
    $('#denShow').textContent = den; $('#denOut').textContent = den;
    $('#decShow').textContent = (+v.toFixed(4)).toString();
    $('#pctShow').textContent = `${+(v * 100).toFixed(2)}%`;
    $('#pizzaCap').textContent = t.cap(num, den);
    $('#lineFill').style.width = `${v * 100}%`;
    $('#lineMarker').style.left = `${v * 100}%`;
    $('#lineLabel').textContent = `${num}/${den}`;
    drawPizza();
    drawBar();
    facts();
  }

  function applyLang() {
    const t = I18N[lang];
    document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t[n.dataset.t]; });
    $('#langBtn').textContent = t.langBtn;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t.doc;
  }

  /* ---------- 事件 ---------- */
  document.querySelectorAll('[data-step]').forEach((b) => {
    b.addEventListener('click', () => {
      const d = +b.dataset.d;
      if (b.dataset.step === 'num') num = Math.max(0, Math.min(den, num + d));
      else { den = Math.max(1, Math.min(12, den + d)); num = Math.min(num, den); }
      update();
    });
  });
  $('#diceBtn').addEventListener('click', () => {
    den = 2 + ((Math.random() * 11) | 0);
    num = 1 + ((Math.random() * den) | 0);
    update();
  });
  $('#langBtn').addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    localStorage.setItem('coollearn.lang', lang);
    applyLang();
    update();
  });

  applyLang();
  update();
})();
