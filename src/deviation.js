// 原稿轮廓与重建轮廓的偏差计算。
// 原稿坐标为图像像素（1024 画布、y 向下）；重建坐标为 x 单位（y 向上）。

import { pt, distToSeg } from './geom.js';

export const SHAPE_OF_CONTOUR = { cloud0: 'cloud', cloud1: 'right', g0: 'gBowl', g1: 'gTop' };

export const toModel = (T, X, Y) => pt((X - T.ox) / T.s, (T.oy - Y) / T.s);

function nearestSeg(q, segs) {
  let best = Infinity;
  let id = null;
  for (const s of segs) {
    const d = distToSeg(q, s);
    if (d < best) {
      best = d;
      id = s.id;
    }
  }
  return { d: best, id };
}

/** 每个原稿采样点到对应重建轮廓的距离（单位 x）。 */
export function deviations(model, original, T, stride = 1) {
  const byId = Object.fromEntries(model.shapes.map((s) => [s.id, s]));
  const out = [];
  for (const [cid, pts] of Object.entries(original.contours)) {
    const shape = byId[SHAPE_OF_CONTOUR[cid]];
    for (let i = 0; i < pts.length; i += stride) {
      const [X, Y] = pts[i];
      const q = toModel(T, X, Y);
      const { d, id } = nearestSeg(q, shape.segs);
      out.push({ shape: shape.id, seg: id, X, Y, d });
    }
  }
  return out;
}

export function stats(list) {
  const ds = list.map((e) => e.d).sort((a, b) => a - b);
  const n = ds.length;
  const mean = ds.reduce((a, b) => a + b, 0) / n;
  const rms = Math.sqrt(ds.reduce((a, b) => a + b * b, 0) / n);
  const q = (f) => ds[Math.min(n - 1, Math.floor(f * n))];
  return { n, mean, rms, p50: q(0.5), p95: q(0.95), max: ds[n - 1] };
}

/** 以最小二乘求原稿 → 重建的相似变换（缩放 + 平移，不旋转）。 */
export function fitTransform(model, original, T0, iters = 3) {
  let T = { ...T0 };
  const cost = (t) => {
    const dv = deviations(model, original, t, 4);
    return dv.reduce((a, e) => a + e.d * e.d, 0) / dv.length;
  };
  let steps = { s: 0.4, ox: 1.5, oy: 1.5 };
  let best = cost(T);
  for (let it = 0; it < iters * 12; it++) {
    let improved = false;
    for (const k of ['s', 'ox', 'oy']) {
      for (const sgn of [1, -1]) {
        const cand = { ...T, [k]: T[k] + sgn * steps[k] };
        const c = cost(cand);
        if (c < best) {
          best = c;
          T = cand;
          improved = true;
        }
      }
    }
    if (!improved) steps = { s: steps.s / 2, ox: steps.ox / 2, oy: steps.oy / 2 };
  }
  return T;
}
