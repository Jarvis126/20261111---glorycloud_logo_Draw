// 原稿分析（构建时在 Node 中运行）：把原稿轮廓点归属到重建轮廓的各段，
// 逐段拟合出原稿的“原值”，并测量线宽、间隙、角度等。结果写入 data/analysis.json。

import { pt, sub, dot, dist, unit, angleAt, arcSweep, norm360, segLength } from './geom.js';
import { deviations, stats, toModel, SHAPE_OF_CONTOUR } from './deviation.js';

export function fitCircle(points) {
  const n = points.length;
  let sx = 0, sy = 0;
  for (const p of points) { sx += p.x; sy += p.y; }
  const mx = sx / n, my = sy / n;
  // Kåsa 代数拟合作为初值
  let Suu = 0, Svv = 0, Suv = 0, Suuu = 0, Svvv = 0, Suvv = 0, Svuu = 0;
  for (const p of points) {
    const u = p.x - mx, v = p.y - my;
    Suu += u * u; Svv += v * v; Suv += u * v;
    Suuu += u * u * u; Svvv += v * v * v; Suvv += u * v * v; Svuu += v * u * u;
  }
  const det = Suu * Svv - Suv * Suv;
  let uc = (0.5 * (Suuu + Suvv) * Svv - 0.5 * (Svvv + Svuu) * Suv) / det;
  let vc = (0.5 * (Svvv + Svuu) * Suu - 0.5 * (Suuu + Suvv) * Suv) / det;
  let cx = uc + mx, cy = vc + my;
  let r = Math.sqrt(uc * uc + vc * vc + (Suu + Svv) / n);
  // 几何最小二乘（Gauss-Newton）
  for (let it = 0; it < 60; it++) {
    let JtJ = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], Jtr = [0, 0, 0];
    for (const p of points) {
      const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
      const J = [-dx / d, -dy / d, -1], res = d - r;
      for (let i = 0; i < 3; i++) { Jtr[i] += J[i] * res; for (let j = 0; j < 3; j++) JtJ[i][j] += J[i] * J[j]; }
    }
    const step = solve3(JtJ, Jtr.map((v) => -v));
    if (!step) break;
    cx += step[0]; cy += step[1]; r += step[2];
    if (Math.max(...step.map(Math.abs)) < 1e-12) break;
  }
  let ss = 0, mxr = 0;
  for (const p of points) { const e = Math.hypot(p.x - cx, p.y - cy) - r; ss += e * e; mxr = Math.max(mxr, Math.abs(e)); }
  return { c: pt(cx, cy), r, rms: Math.sqrt(ss / n), max: mxr };
}

function solve3(A, b) {
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < 3; i++) {
    let piv = i;
    for (let k = i + 1; k < 3; k++) if (Math.abs(M[k][i]) > Math.abs(M[piv][i])) piv = k;
    if (Math.abs(M[piv][i]) < 1e-15) return null;
    [M[i], M[piv]] = [M[piv], M[i]];
    for (let k = 0; k < 3; k++) {
      if (k === i) continue;
      const f = M[k][i] / M[i][i];
      for (let j = i; j < 4; j++) M[k][j] -= f * M[i][j];
    }
  }
  return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
}

export function fitLine(points) {
  const n = points.length;
  let mx = 0, my = 0;
  for (const p of points) { mx += p.x; my += p.y; }
  mx /= n; my /= n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const p of points) { const u = p.x - mx, v = p.y - my; sxx += u * u; syy += v * v; sxy += u * v; }
  const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const d = pt(Math.cos(ang), Math.sin(ang));
  let ss = 0, mxr = 0;
  for (const p of points) { const e = -(p.x - mx) * d.y + (p.y - my) * d.x; ss += e * e; mxr = Math.max(mxr, Math.abs(e)); }
  return { m: pt(mx, my), d, angle: ang * 180 / Math.PI, rms: Math.sqrt(ss / n), max: mxr };
}

/** 原稿轮廓（x 单位）。 */
export function originalInModel(original, T) {
  const out = {};
  for (const [cid, pts] of Object.entries(original.contours)) out[cid] = pts.map(([X, Y]) => toModel(T, X, Y));
  return out;
}

/** 射线与折线的交点（返回参数 t，按 t 排序）。 */
function rayHits(p0, dir, poly) {
  const hits = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const e = sub(b, a);
    const den = dir.x * e.y - dir.y * e.x;
    if (Math.abs(den) < 1e-12) continue;
    const w = sub(a, p0);
    const t = (w.x * e.y - w.y * e.x) / den;
    const s = (w.x * dir.y - w.y * dir.x) / den;
    if (s >= 0 && s < 1) hits.push(t);
  }
  return hits.sort((x, y) => x - y);
}

/** 在站点 p0 沿方向 dir 测量笔画宽度（取 p0 两侧最近的交点）。 */
export function widthAt(poly, p0, dir) {
  const d = unit(dir);
  const hits = rayHits(p0, d, poly);
  const neg = hits.filter((t) => t <= 0);
  const pos = hits.filter((t) => t > 0);
  if (!neg.length || !pos.length) return null;
  return pos[0] - neg[neg.length - 1];
}

/** 两组轮廓点之间的最近距离。 */
export function minGap(a, b) {
  let best = Infinity, pa = null, pb = null;
  for (const p of a) for (const q of b) {
    const d = dist(p, q);
    if (d < best) { best = d; pa = p; pb = q; }
  }
  return { d: best, a: pa, b: pb };
}

function segParam(s, q) {
  if (s.kind === 'line') {
    const e = sub(s.b, s.a);
    return dot(sub(q, s.a), e) / dot(e, e);
  }
  const ang = angleAt(s.c, q);
  const rel = s.cw ? norm360(s.a0 - ang) : norm360(ang - s.a0);
  return rel / arcSweep(s);
}

/** 逐段拟合原稿：每段取归属点中段 80%，拟合正圆或直线。 */
export function perSegment(model, original, T) {
  const dv = deviations(model, original, T);
  const bySeg = {};
  const segById = {};
  for (const sh of model.shapes) for (const s of sh.segs) segById[s.id] = s;
  for (const e of dv) (bySeg[e.seg] ||= []).push(e);
  const out = {};
  for (const [id, list] of Object.entries(bySeg)) {
    const s = segById[id];
    const st = stats(list);
    const pts = list.map((e) => ({ q: toModel(T, e.X, e.Y) })).map((o) => ({ ...o, t: segParam(s, o.q) }));
    pts.sort((a, b) => a.t - b.t);
    const lo = Math.floor(pts.length * 0.1), hi = Math.ceil(pts.length * 0.9);
    const core = pts.slice(lo, Math.max(hi, lo + 3)).map((o) => o.q);
    const rec = { n: list.length, devMean: st.mean, devMax: st.max, devP95: st.p95, length: segLength(s) };
    if (s.kind === 'arc' && core.length >= 5) {
      const f = fitCircle(core);
      rec.fit = { c: [f.c.x, f.c.y], r: f.r, rms: f.rms };
    } else if (core.length >= 3) {
      const f = fitLine(core);
      rec.fit = { m: [f.m.x, f.m.y], angle: f.angle, rms: f.rms };
    }
    out[id] = rec;
  }
  return out;
}

export { SHAPE_OF_CONTOUR };
