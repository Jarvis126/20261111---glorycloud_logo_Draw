import { pathToFileURL } from 'node:url';
// 参数评估：检查轮廓闭合与相切，拟合与原稿的对齐变换，输出分区偏差。
import fs from 'node:fs';
import { buildModel, PARAMS } from '../src/model.js';
import { loopGap, jointAngles } from '../src/geom.js';
import { deviations, stats, fitTransform } from '../src/deviation.js';

const original = JSON.parse(fs.readFileSync(new URL('../data/original.json', import.meta.url)));
const T0 = { s: 78.2, ox: 511.58, oy: 820.83 };

export function evaluate(params = PARAMS, { verbose = true, T = null } = {}) {
  const model = buildModel(params);
  const Tf = T || fitTransform(model, original, T0);
  const dv = deviations(model, original, Tf);
  const all = stats(dv);
  if (verbose) {
    console.log('transform', Tf);
    for (const s of model.shapes) {
      const ja = jointAngles(s.segs).map((a, i) => `${s.segs[i].id}→${s.segs[(i + 1) % s.segs.length].id}:${a.toFixed(1)}°`);
      console.log(`[${s.id}] gap=${loopGap(s.segs).toExponential(1)}  joints: ${ja.join('  ')}`);
    }
    const px = (v) => (v * Tf.s).toFixed(1);
    console.log(`ALL   mean ${px(all.mean)}px  rms ${px(all.rms)}  p95 ${px(all.p95)}  max ${px(all.max)}`);
    const bySeg = {};
    for (const e of dv) (bySeg[e.seg] ||= []).push(e);
    for (const [id, list] of Object.entries(bySeg)) {
      const st = stats(list);
      const worst = list.reduce((a, b) => (b.d > a.d ? b : a));
      console.log(`  ${id.padEnd(14)} n=${String(st.n).padStart(4)} mean ${px(st.mean).padStart(5)} p95 ${px(st.p95).padStart(5)} max ${px(st.max).padStart(5)} @(${worst.X.toFixed(0)},${worst.Y.toFixed(0)})`);
    }
  }
  return { model, T: Tf, all, dv };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) evaluate();
