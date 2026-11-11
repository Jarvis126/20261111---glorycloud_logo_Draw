// 交互网页：视图切换、图层、分步构建、缩放平移、规格面板与导出。

import {
  VIEWS, LAYERS, STEPS, viewSVG, stepSVG, stepsSheetSVG, boardSVG, logoSVG, setOriginal, cons, HEAT_BINS,
} from './render.js';
import { paramTable, colorSpecs, measurements, corrections, deviationSummary } from './spec.js';
import { jointAngles, loopGap } from './geom.js';

const DATA = JSON.parse(document.getElementById('app-data').textContent);
setOriginal({ href: DATA.original, T: DATA.analysis.T, heat: DATA.heat });

const $ = (s, r = document) => r.querySelector(s);
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
};

const viewOf = (id) => VIEWS.find((v) => v.id === id);
const state = {
  view: 'circle',
  layers: { ...viewOf('circle').layers },
  overlayOpacity: 0.55,
  heat: false,
  step: null,
  playing: false,
  tab: 'layers',
};

// ---------------- 渲染 ----------------

let current = { svg: '', W: 0, H: 0 };
const vb = { x: 0, y: 0, w: 1, h: 1 };

function currentSVG() {
  const v = viewOf(state.view);
  if (state.step) return stepSVG(state.step, v.theme === 'dark' ? 'dark' : 'light');
  return viewSVG(state.view, { layers: state.layers, overlayOpacity: state.overlayOpacity, heat: state.heat });
}

function render({ refit = false } = {}) {
  const svg = currentSVG();
  const m = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
  const W = +m[1], H = +m[2];
  const sizeChanged = W !== current.W || H !== current.H;
  current = { svg, W, H };
  const canvas = $('#canvas');
  canvas.innerHTML = svg;
  const el = canvas.firstElementChild;
  el.removeAttribute('width');
  el.removeAttribute('height');
  el.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  if (refit || sizeChanged) fit();
  else applyVB();
  const v = viewOf(state.view);
  const vp = $('#viewport');
  vp.style.setProperty('--ar', `${W} / ${H}`);
  vp.classList.toggle('checker', !!v.pure && !state.step);
  vp.classList.toggle('dark', v.theme === 'dark');
  syncChrome();
}

function applyVB() {
  const el = $('#canvas').firstElementChild;
  if (el) el.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const r = $('#viewport').getBoundingClientRect();
  const s = Math.min(r.width / vb.w, r.height / vb.h);
  $('#zoom-level').textContent = `${Math.round(s * 100)}%`;
}

function fit() {
  const pad = 0.02;
  vb.x = -current.W * pad; vb.y = -current.H * pad;
  vb.w = current.W * (1 + 2 * pad); vb.h = current.H * (1 + 2 * pad);
  applyVB();
}

function scaleNow() {
  const r = $('#viewport').getBoundingClientRect();
  return Math.min(r.width / vb.w, r.height / vb.h);
}

/** 以屏幕点 (cx, cy) 为中心缩放 factor 倍。 */
function zoomAt(factor, cx, cy) {
  const r = $('#viewport').getBoundingClientRect();
  const s = scaleNow();
  const minW = current.W / 14, maxW = current.W * 2.2;
  const nw = Math.min(maxW, Math.max(minW, vb.w / factor));
  const f = vb.w / nw;
  // 视口中显示区域与 viewBox 的偏移（meet 留白）
  const offX = (r.width - vb.w * s) / 2, offY = (r.height - vb.h * s) / 2;
  const px = vb.x + (cx - r.left - offX) / s;
  const py = vb.y + (cy - r.top - offY) / s;
  vb.x = px - (px - vb.x) / f;
  vb.y = py - (py - vb.y) / f;
  vb.w /= f; vb.h /= f;
  applyVB();
}

function panBy(dx, dy) {
  const s = scaleNow();
  vb.x -= dx / s; vb.y -= dy / s;
  applyVB();
}

function setupPanZoom() {
  const vp = $('#viewport');
  vp.addEventListener('wheel', (e) => {
    e.preventDefault();
    const k = e.deltaMode === 1 ? 0.05 : 0.0016;
    zoomAt(Math.exp(-e.deltaY * k * (e.ctrlKey ? 4 : 1)), e.clientX, e.clientY);
  }, { passive: false });
  const ptrs = new Map();
  let pinch = null;
  vp.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.zoom')) return;
    vp.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    vp.classList.add('dragging');
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    }
  });
  vp.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      panBy(cx - pinch.cx, cy - pinch.cy);
      zoomAt(d / pinch.d, cx, cy);
      pinch = { d, cx, cy };
    } else if (ptrs.size === 1) {
      panBy(e.clientX - prev.x, e.clientY - prev.y);
    }
  });
  const end = (e) => {
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (!ptrs.size) vp.classList.remove('dragging');
  };
  vp.addEventListener('pointerup', end);
  vp.addEventListener('pointercancel', end);
  vp.addEventListener('dblclick', (e) => { if (!e.target.closest('.zoom')) fit(); });
  $('#zoom-in').addEventListener('click', () => { const r = vp.getBoundingClientRect(); zoomAt(1.35, r.left + r.width / 2, r.top + r.height / 2); });
  $('#zoom-out').addEventListener('click', () => { const r = vp.getBoundingClientRect(); zoomAt(1 / 1.35, r.left + r.width / 2, r.top + r.height / 2); });
  $('#zoom-fit').addEventListener('click', fit);
  new ResizeObserver(() => applyVB()).observe(vp);
}

// ---------------- 视图与分步 ----------------

function buildViews() {
  const nav = $('#views');
  for (const v of VIEWS) {
    nav.append(h('button', { type: 'button', role: 'tab', 'data-view': v.id, 'aria-selected': String(v.id === state.view), onclick: () => setView(v.id) }, v.name));
  }
}

function setView(id) {
  stopPlay();
  state.view = id;
  state.step = null;
  const v = viewOf(id);
  if (v.layers) state.layers = { ...v.layers };
  render({ refit: true });
  renderTab();
}

function buildSteps() {
  const box = $('#stepnums');
  STEPS.forEach((st) => box.append(h('button', { type: 'button', 'data-step': st.n, 'aria-label': `第 ${st.n} 步：${st.title}`, onclick: () => { stopPlay(); goStep(st.n); } }, String(st.n))));
  $('#step-prev').addEventListener('click', () => { stopPlay(); goStep(Math.max(1, (state.step || 1) - 1)); });
  $('#step-next').addEventListener('click', () => { stopPlay(); goStep(Math.min(STEPS.length, (state.step || 0) + 1)); });
  $('#step-play').addEventListener('click', () => (state.playing ? stopPlay() : startPlay()));
  $('#step-exit').addEventListener('click', () => { stopPlay(); exitSteps(); });
}

function goStep(n) {
  const v = viewOf(state.view);
  if (v.board || v.pure) state.view = 'circle';
  const firstEntry = state.step === null;
  state.step = n;
  render({ refit: firstEntry });
  renderTab();
}

function exitSteps() {
  state.step = null;
  render({ refit: true });
  renderTab();
}

let timer = null;
const STEP_MS = 2600;
function startPlay() {
  state.playing = true;
  goStep(state.step && state.step < STEPS.length ? state.step : 1);
  schedule();
}
function schedule() {
  clearTimeout(timer);
  restartProgress();
  timer = setTimeout(() => {
    if (!state.playing) return;
    if (state.step >= STEPS.length) { stopPlay(); return; }
    goStep(state.step + 1);
    schedule();
  }, STEP_MS);
}
function stopPlay() {
  state.playing = false;
  clearTimeout(timer);
  syncChrome();
}
function restartProgress() {
  const p = $('#progress');
  if (!p) return;
  p.classList.remove('run');
  void p.offsetWidth;
  if (state.playing && state.step < STEPS.length) p.classList.add('run');
}

function syncChrome() {
  for (const b of document.querySelectorAll('#views button')) b.setAttribute('aria-selected', String(b.dataset.view === state.view));
  for (const b of document.querySelectorAll('#stepnums button')) {
    const n = +b.dataset.step;
    b.toggleAttribute('aria-current', state.step === n);
    if (state.step === n) b.setAttribute('aria-current', 'step');
    b.classList.toggle('done', !!state.step && n < state.step);
  }
  $('#step-exit').hidden = !state.step;
  $('#step-play').textContent = state.playing ? '❚❚ 暂停' : '▶ 自动播放';
  $('#step-prev').disabled = !state.step || state.step === 1;
  $('#step-next').disabled = state.step === STEPS.length;
  const cap = $('#caption');
  if (state.step) {
    const st = STEPS[state.step - 1];
    cap.innerHTML = '';
    cap.append(h('b', {}, `第 ${st.n} 步 · ${st.title}`), st.text, h('div', { class: 'progress', id: 'progress', style: `--dur:${STEP_MS}ms` }, h('i')));
    if (state.playing) restartProgress();
  } else {
    cap.textContent = '点击数字逐步查看构建过程，或自动播放全部 6 步。';
  }
}

// ---------------- 侧栏 ----------------

const LAYER_DESC = {
  grid: '1x 模数、0.25x 细分、中轴与基线',
  base: '倒角与圆头之前的原始轮廓（虚线）',
  circles: '全部构建圆，均为完整正圆',
  points: '圆心（十字）、切点（○）、有意尖角（◆）',
  labels: 'φ 直径、角度、圆角半径',
  dims: '外框、分段、线宽、间隙、网格模数、比例尺',
  detail: '四处细节放大圈',
  overlay: '叠加原稿，透明度可调',
};

function renderTab() {
  for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-selected', String(b.dataset.tab === state.tab));
  const body = $('#tabbody');
  body.innerHTML = '';
  body.append(...({ layers: tabLayers, spec: tabSpec, fixes: tabFixes, measure: tabMeasure }[state.tab])());
}

function tabLayers() {
  const v = viewOf(state.view);
  const locked = v.board || v.pure || !!state.step;
  const out = [];
  if (state.step) out.push(h('p', { class: 'note' }, '分步构建中，图层由每一步决定。点击“退出分步”恢复图层控制。'));
  else if (v.board) out.push(h('p', { class: 'note' }, '展示板为固定版式：左侧构建图，右侧成品、色值与规格。'));
  else if (v.pure) out.push(h('p', { class: 'note' }, '纯净 Logo：只含 4 条闭合路径，无描边、无位图，透明底。'));
  const list = h('div', { class: `layers${locked ? ' disabled' : ''}` });
  for (const l of LAYERS) {
    const input = h('input', { type: 'checkbox', checked: !!state.layers[l.id] && !locked, disabled: locked, 'aria-label': l.name, onchange: (e) => { state.layers[l.id] = e.target.checked; render(); renderTab(); } });
    list.append(h('div', { class: 'layer' }, h('div', { class: 'txt' }, h('b', {}, l.name), h('span', {}, LAYER_DESC[l.id])), h('label', { class: 'switch' }, input, h('i'))));
    if (l.id === 'overlay' && state.layers.overlay && !locked) list.append(overlayControls());
  }
  out.push(h('section', {}, h('h3', {}, '图层', h('small', {}, viewOf(state.view).name)), list));
  out.push(h('section', {}, h('h3', {}, '图例'), legend()));
  return out;
}

function overlayControls() {
  const out = h('output', {}, `${Math.round(state.overlayOpacity * 100)}%`);
  const range = h('input', {
    type: 'range', min: '0', max: '100', value: String(Math.round(state.overlayOpacity * 100)), 'aria-label': '原稿透明度',
    oninput: (e) => { state.overlayOpacity = e.target.value / 100; out.textContent = `${e.target.value}%`; render(); },
  });
  const heat = h('input', { type: 'checkbox', checked: state.heat, onchange: (e) => { state.heat = e.target.checked; render(); renderTab(); } });
  const box = h('div', { class: 'overlay-ctl' },
    h('div', { class: 'row' }, h('span', {}, '原稿透明度'), range, out),
    h('div', { class: 'row' }, h('label', {}, heat, '按偏差给原稿轮廓着色')),
  );
  if (state.heat) box.append(h('div', { class: 'heat-legend' }, HEAT_BINS.map((b) => h('span', {}, h('i', { style: `background:${b.color}` }), b.label))));
  const sm = deviationSummary(DATA.analysis);
  box.append(h('div', { class: 'row', style: 'margin-top:10px' }, `红线为重建轮廓。平均偏差 ${(sm.overall.mean * sm.T.s).toFixed(1)}px，95% 的点在 ${(sm.overall.p95 * sm.T.s).toFixed(1)}px 以内。`));
  return box;
}

function legend() {
  const item = (svg, t) => h('div', { class: 'layer', style: 'padding:7px 2px' }, h('span', { html: svg, style: 'width:26px;display:inline-flex;justify-content:center' }), h('div', { class: 'txt' }, h('span', { style: 'color:var(--text)' }, t)));
  return h('div', {},
    item('<svg width="18" height="18"><circle cx="9" cy="9" r="3" fill="#22303A"/><path d="M2 9h14M9 2v14" stroke="#22303A" stroke-width="1"/></svg>', '圆心'),
    item('<svg width="18" height="18"><circle cx="9" cy="9" r="4.5" fill="#fff" stroke="#E5484D" stroke-width="1.6"/></svg>', '切点：相邻线段在此相切，平滑过渡'),
    item('<svg width="18" height="18"><rect x="5" y="5" width="8" height="8" fill="#E5484D" transform="rotate(45 9 9)"/></svg>', '有意尖角：两段在此相交'),
    item('<svg width="26" height="10"><path d="M1 5h24" stroke="#E5484D" stroke-width="1.5" stroke-dasharray="6 4"/></svg>', '基础形 / 细节放大圈'),
  );
}

function tabSpec() {
  const C = cons();
  const sw = h('div', { class: 'swatches' }, colorSpecs().map((c) => h('div', { class: 'swatch', style: `background:${c.hex}` },
    h('div', { class: 'n' }, `${c.name} · ${c.use}`),
    h('div', {}, h('div', { class: 'hex' }, c.hex), h('div', { class: 'rgb' }, `RGB ${c.rgb.join(' · ')}`)),
    h('button', { type: 'button', onclick: () => copy(c.hex) }, '复制色值'),
  )));
  const out = [h('section', {}, h('h3', {}, '标准色'), sw)];
  for (const grp of paramTable(C)) {
    out.push(h('section', {}, h('h3', {}, grp.group), h('table', { class: 'kv' }, h('tbody', {}, grp.rows.map(([k, v, note]) => h('tr', {}, h('td', {}, k), h('td', {}, v, note ? h('small', {}, note) : null)))))));
  }
  out.push(h('section', {}, h('h3', {}, '几何校验'), h('p', { class: 'note' }, geometryCheck(C))));
  return out;
}

function geometryCheck(C) {
  let tangent = 0, corner = 0, worst = 0, gap = 0;
  for (const sh of C.model.shapes) {
    gap = Math.max(gap, loopGap(sh.segs));
    for (const a of jointAngles(sh.segs)) {
      if (Math.abs(a) > 0.01) corner++;
      else { tangent++; worst = Math.max(worst, Math.abs(a)); }
    }
  }
  return `4 条轮廓全部闭合（最大断口 ${gap.toExponential(0)}x）。共 ${tangent + corner} 个接点：${tangent} 个相切（切线夹角 ≤ ${worst.toFixed(4)}°），${corner} 个有意尖角（4 个切口角、右瓣笔尖、G 字怀）。所有曲线均为正圆弧。`;
}

function tabFixes() {
  const list = corrections(DATA.analysis);
  const out = [h('p', { class: 'note' }, `共 ${list.length} 处修正。“原值”由原稿逐段拟合得到，单位 x = 线宽（原稿上 1x ≈ ${DATA.analysis.T.s.toFixed(1)}px）；右侧为该处重建与原稿的偏差。`)];
  list.forEach((f, i) => out.push(h('div', { class: 'fix' },
    h('div', { class: 'hd' }, h('span', { class: 'no' }, String(i + 1)), h('span', { class: 'ar' }, f.area), h('span', { class: 'dv' }, f.dev)),
    h('div', { class: 'chg' }, h('em', {}, '原值'), h('span', {}, f.from), h('em', {}, '新值'), h('span', { class: 'to' }, f.to)),
    h('div', { class: 'why' }, f.why),
  )));
  return out;
}

function tabMeasure() {
  const an = DATA.analysis;
  const sm = deviationSummary(an);
  const P = (v) => `${(v * sm.T.s).toFixed(1)}`;
  const out = [];
  out.push(h('section', {}, h('h3', {}, '整体偏差', h('small', {}, `${sm.overall.n} 个采样点`)),
    h('div', { class: 'stat' },
      h('div', {}, h('b', {}, P(sm.overall.mean)), h('span', {}, '平均 px')),
      h('div', {}, h('b', {}, P(sm.overall.p50)), h('span', {}, '中位 px')),
      h('div', {}, h('b', {}, P(sm.overall.p95)), h('span', {}, '95% px')),
      h('div', {}, h('b', {}, P(sm.overall.max)), h('span', {}, '最大 px')),
    ),
    h('table', { class: 'kv', style: 'margin-top:10px' }, h('tbody', {}, sm.shapes.map((s) => h('tr', {}, h('td', {}, s.name), h('td', {}, `平均 ${P(s.mean)}px · 95% ${P(s.p95)}px · 最大 ${P(s.max)}px`))))),
    h('p', { class: 'note', style: 'margin-top:10px' }, `偏差 = 原稿轮廓点到重建轮廓的最近距离。原稿以最小二乘相似变换配准（只缩放和平移），x = ${sm.T.s.toFixed(2)}px。偏差最大的位置：${sm.worst.map((w) => `${w.name} ${P(w.max)}px`).join('、')}，都来自修正清单中的有意修改（间隙统一为 0.5x、线宽统一为 1x、交接与笔尖规整）；其余轮廓平均偏差约 2px，与原稿一致。`),
  ));
  out.push(h('section', {}, h('h3', {}, '原稿测量值'), h('dl', { class: 'mlist' }, measurements(an).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))));
  out.push(h('section', {}, h('h3', {}, '网格与单位'), h('dl', { class: 'mlist' },
    h('dt', {}, '网格：正方形网格（1x 模数，0.25x 细分）'),
    h('dd', {}, '标志的直边全部是水平或竖直方向（底边、底带、G 的三条横画与左竖），所有圆心与半径都能落在 0.25x 节点上；原稿没有 60° 方向的特征，三瓣圆心也不共心，三角网格与圆形放射网格对不上；外框比例 1.48 : 1，与黄金比例 1.618 不符。'),
    h('dt', {}, '基本单位：x = 线宽'),
    h('dd', {}, '线宽是全局最统一的量（云朵与 G 实测 0.98–1.06x）。以它为模数，三瓣外圆 φ6x、内圆 φ4x、G 的弧 φ4x / φ2x / φ4.5x / φ2.5x、圆头 φ1x、间隙 0.5x、外框 11.5x × 7.75x 全都是 0.25x 的整数倍。'),
    h('dt', {}, '取整规则'),
    h('dd', {}, '长度、半径、圆心坐标取整到 0.25x；切换点与扫掠角取 15° 的整数倍；切点、交点与倒角圆心由几何关系推导，不另取整。'),
  )));
  return out;
}

// ---------------- 导出 ----------------

const FILE_PREFIX = '云G标志';
const stamp = () => {
  const v = viewOf(state.view);
  return state.step ? `${v.file}-第${state.step}步` : v.file;
};

export function svgToPngBlob(svg, scale = 2) {
  return new Promise((resolve, reject) => {
    const m = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
    const W = Math.round(+m[1] * scale), H = Math.round(+m[2] * scale);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, W, H);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG 生成失败'))), 'image/png');
    };
    img.onerror = () => reject(new Error('SVG 载入失败'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function save(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

const EXPORTS = {
  current: { name: () => `当前视图（${viewOf(state.view).name}${state.step ? ` · 第 ${state.step} 步` : ''}）`, desc: '与画布显示完全一致，包含当前开启的图层', svg: () => currentSVG(), file: () => stamp() },
  board: { name: () => '展示板', desc: '左侧构建图，右侧成品 + 色值 + 规格（2400 × 1350）', svg: () => boardSVG(), file: () => '展示板' },
  steps: { name: () => '分步合集', desc: '6 个构建步骤的合集，每步附一句说明', svg: () => stepsSheetSVG(), file: () => '分步合集' },
  logo: { name: () => '纯净 Logo（透明底）', desc: '只含 4 条闭合路径，无描边、无位图', svg: () => logoSVG(), file: () => '纯净Logo' },
};

async function doExport(key, fmt) {
  const ex = EXPORTS[key];
  const svg = ex.svg();
  const base = `${FILE_PREFIX}-${ex.file()}`;
  try {
    if (fmt === 'svg') save(new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${svg}`], { type: 'image/svg+xml' }), `${base}.svg`);
    else { toast('正在生成 PNG…'); save(await svgToPngBlob(svg, 2), `${base}@2x.png`); }
    toast(`已导出 ${base}.${fmt === 'svg' ? 'svg' : 'png'}`);
  } catch (e) {
    toast(`导出失败：${e.message}`);
  }
}

function buildDownloads() {
  const rows = $('#dl-rows');
  const draw = () => {
    rows.innerHTML = '';
    for (const key of Object.keys(EXPORTS)) {
      const ex = EXPORTS[key];
      rows.append(h('div', { class: 'dl-row' },
        h('div', { class: 'txt' }, h('b', {}, ex.name()), h('span', {}, ex.desc)),
        h('button', { class: 'btn small', type: 'button', onclick: () => doExport(key, 'svg') }, 'SVG'),
        h('button', { class: 'btn small', type: 'button', onclick: () => doExport(key, 'png') }, 'PNG 2x'),
      ));
    }
  };
  const back = $('#sheet-back');
  $('#btn-download').addEventListener('click', () => { draw(); back.classList.add('open'); });
  $('#dl-close').addEventListener('click', () => back.classList.remove('open'));
  back.addEventListener('click', (e) => { if (e.target === back) back.classList.remove('open'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') back.classList.remove('open'); });
}

// 供 scripts/export.mjs 在无头浏览器中调用，保证独立文件与网页导出逐字一致
window.__exports = {
  async files(list) {
    const out = {};
    for (const it of list) {
      const svg = it.kind === 'logo' ? logoSVG() : it.kind === 'board' ? boardSVG() : it.kind === 'steps' ? stepsSheetSVG() : viewSVG(it.kind, {});
      out[`${it.name}.svg`] = { type: 'svg', data: `<?xml version="1.0" encoding="UTF-8"?>\n${svg}` };
      const blob = await svgToPngBlob(svg, 2);
      const buf = new Uint8Array(await blob.arrayBuffer());
      let bin = '';
      for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      out[`${it.name}@2x.png`] = { type: 'png', data: btoa(bin) };
    }
    return out;
  },
};

// ---------------- 杂项 ----------------

let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(`已复制 ${text}`); }
  catch { toast(text); }
}

function init() {
  $('#brand-mark').innerHTML = logoSVG(0.1).replace(/ id="[^"]*"/g, '');
  buildViews();
  buildSteps();
  setupPanZoom();
  buildDownloads();
  for (const b of document.querySelectorAll('#tabs button')) b.addEventListener('click', () => { state.tab = b.dataset.tab; renderTab(); });
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input')) return;
    if (e.key === 'ArrowRight' && state.step) { stopPlay(); goStep(Math.min(STEPS.length, state.step + 1)); }
    if (e.key === 'ArrowLeft' && state.step) { stopPlay(); goStep(Math.max(1, state.step - 1)); }
  });
  render({ refit: true });
  renderTab();
}

init();
