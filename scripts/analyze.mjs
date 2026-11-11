import { pathToFileURL } from 'node:url';
// 原稿测量与偏差分析 → data/analysis.json
// 用法：node scripts/analyze.mjs
import fs from 'node:fs';
import { buildModel, PARAMS } from '../src/model.js';
import { pt, polar, dist, angleAt, sub } from '../src/geom.js';
import { deviations, stats, fitTransform, toModel } from '../src/deviation.js';
import { perSegment, originalInModel, widthAt, minGap, fitLine, fitCircle } from '../src/analysis.js';

const root = new URL('../', import.meta.url);
const original = JSON.parse(fs.readFileSync(new URL('data/original.json', root)));

export function analyze() {
  const model = buildModel(PARAMS);
  const T = fitTransform(model, original, { s: 78, ox: 511, oy: 822 }, 4);
  const dv = deviations(model, original, T);
  const segs = perSegment(model, original, T);
  const O = originalInModel(original, T);
  const px = (v) => v * T.s;

  const overall = stats(dv);
  const byShape = {};
  for (const sh of model.shapes) byShape[sh.id] = stats(dv.filter((e) => e.shape === sh.id));

  const W = (cid, p, d) => widthAt(O[cid], p, d);
  const P = model.pts;
  const dirA = (deg) => polar(pt(0, 0), 1, deg);
  const widths = {
    '左瓣·左侧': W('cloud0', pt(-5.25, 3), pt(1, 0)),
    '左瓣·左上 135°': W('cloud0', polar(P.LC, 2.5, 135), dirA(135)),
    '左瓣·顶部（交接处）': W('cloud0', pt(-2.75, 5.5), pt(0, 1)),
    '左瓣·左下 225°': W('cloud0', polar(P.LC, 2.5, 225), dirA(225)),
    '底带·左': W('cloud0', pt(-2.3, 0.5), pt(0, 1)),
    '底带·右': W('cloud1', pt(2.6, 0.5), pt(0, 1)),
    '右瓣·右侧': W('cloud1', pt(5.25, 3), pt(1, 0)),
    '右瓣·右上 45°': W('cloud1', polar(P.RC, 2.5, 45), dirA(45)),
    '右瓣·右下 −45°': W('cloud1', polar(P.RC, 2.5, -45), dirA(-45)),
    '顶瓣·顶部': W('cloud0', pt(0, 7.25), pt(0, 1)),
    '顶瓣·左上 135°': W('cloud0', polar(P.TC, 2.5, 135), dirA(135)),
    '顶瓣·右上 45°': W('cloud0', polar(P.TC, 2.5, 45), dirA(45)),
    '顶瓣·右侧 0°': W('cloud0', polar(P.TC, 2.62, 0), dirA(0)),
    '顶瓣·右下 −20°': W('cloud0', polar(P.TC, 2.66, -20), dirA(-20)),
    'G 顶横': W('g1', pt(0.4, 4.0), pt(0, 1)),
    'G 左竖': W('g1', pt(-1.75, 2.4), pt(1, 0)),
    'G 上钩 135°': W('g1', polar(P.hookC, 1.5, 135), dirA(135)),
    'G 中横': W('g0', pt(0.6, 2.25), pt(0, 1)),
    'G 下碗·右 −30°': W('g0', polar(P.bowlC, 1.75, -30), dirA(-30)),
    'G 下碗·右下 −45°': W('g0', polar(P.bowlC, 1.75, -45), dirA(-45)),
    'G 下碗·底 −90°': W('g0', polar(P.bowlC, 1.75, -90), dirA(-90)),
  };

  const region = (list, f) => list.filter((q) => f(q));
  const gL = region(O.g0, (q) => q.x < -0.2 && q.y < 1.4);
  const gR = region(O.g0, (q) => q.x > 1 && q.y < 2.2);
  const bandL = region(O.cloud0, (q) => q.x > -2.4 && q.x < -1.2 && q.y < 1.2);
  const bandR = region(O.cloud1, (q) => q.x > 1.3 && q.x < 2.8 && q.y < 1.2 && q.y > -0.2);
  const gapAlong = (pts, other) => pts.map((p) => Math.min(...other.map((q) => dist(p, q))));
  const cutLPts = region(bandL, (q) => q.x > -2.15 && q.y > 0.05 && q.y < 0.95);
  const cutRPts = region(bandR, (q) => q.x > 1.75 && q.y > 0.05 && q.y < 0.95);
  const gapsL = gapAlong(cutLPts, gL);
  const gapsR = gapAlong(cutRPts, gR);
  const stubCap = region(O.g1, (q) => q.y < 2.2 && q.x < -1);
  const term = region(O.g0, (q) => q.x < -0.3 && q.y > 0.6);
  const topBarBot = region(O.g1, (q) => q.y > 3.2 && q.y < 3.6 && q.x > 0 && q.x < 0.9);
  const midBarTop = region(O.g0, (q) => q.y > 2.5 && q.y < 2.9 && q.x > 0 && q.x < 0.9);
  const tipT = region(O.cloud0, (q) => q.x > 1.9 && q.y < 3.9 && q.y > 2.9);
  const gCorner = region(O.g0, (q) => q.x > 1.2 && q.y > 1.8);
  const capTopBar = region(O.g1, (q) => q.x > 0.8);
  const innerT = region(O.cloud0, (q) => q.x > 0.8 && q.x < 2.6 && q.y > 3.2 && q.y < 5.2);
  const tipR = region(O.cloud1, (q) => q.y > 5);
  const topOuterR = region(O.cloud0, (q) => q.x > 2 && q.y > 4.5 && q.y < 6.5);
  const gaps = {
    leftCut: { min: Math.min(...gapsL), max: Math.max(...gapsL) },
    rightCut: { min: Math.min(...gapsR), max: Math.max(...gapsR) },
    gInnerStub: minGap(stubCap, term).d,
    gInnerBars: minGap(topBarBot, midBarTop).d,
    tipToG: minGap(tipT, gCorner).d,
    topCapToLobe: minGap(capTopBar, innerT).d,
    rightTipToTop: minGap(tipR, topOuterR).d,
  };

  const f = (id) => segs[id]?.fit;
  const ang = (c, p) => angleAt(pt(...c), pt(...p));
  const angles = {
    bowlEnd: ang(f('G.bowl.R').c, f('G.bowl.cap').c),
    bowlEndModelCenter: angleAt(P.bowlC, pt(...f('G.bowl.cap').c)),
    topTip: ang(f('C.T.R').c, f('C.T.cap').c),
    rightCut: fitLine(region(cutRPts, () => true)).angle,
    leftCut: f('C.cut.L'),
  };
  // 右瓣笔尖角：取尖点两侧 0.08–0.3x 范围拟合直线
  const tipPts = O.cloud1;
  let tipIdx = tipPts.findIndex((q) => q.y > 5);
  for (let i = 0; i < tipPts.length; i++) if (tipPts[i].y > 5 && tipPts[i].x < tipPts[tipIdx].x) tipIdx = i;
  const tipPoint = tipPts[tipIdx];
  const side = (sgn) => {
    const out = [];
    for (let k = 1; k < 80; k++) {
      const q = tipPts[(tipIdx + sgn * k + tipPts.length) % tipPts.length];
      const d = dist(q, tipPoint);
      if (d > 0.08 && d < 0.3) out.push(q);
    }
    return fitLine(out);
  };
  const s1 = side(1), s2 = side(-1);
  const dirFrom = (fl) => {
    const v = sub(fl.m, tipPoint);
    const d = fl.d;
    return v.x * d.x + v.y * d.y > 0 ? d : pt(-d.x, -d.y);
  };
  const d1 = dirFrom(s1), d2 = dirFrom(s2);
  angles.rightTip = Math.acos(Math.max(-1, Math.min(1, d1.x * d2.x + d1.y * d2.y))) * 180 / Math.PI;
  angles.rightTipPoint = [tipPoint.x, tipPoint.y];
  angles.rightTipModel = [P.tipR.x, P.tipR.y];
  // G 字怀尖角：中横下沿与碗内圆
  const bowlIn = f('G.bowl.r');
  const yb = f('G.mid.bot').m[1];
  const dy = yb - bowlIn.c[1];
  const xHit = bowlIn.c[0] + Math.sqrt(bowlIn.r ** 2 - dy * dy);
  const rad = pt(xHit - bowlIn.c[0], dy);
  angles.innerCorner = (Math.atan2(Math.abs(rad.x), Math.abs(rad.y)) * 180) / Math.PI;

  // 同一段内再按角度拆分，检验原稿是否为单一正圆
  const segPts = (id) => dv.filter((e) => e.seg === id).map((e) => toModel(T, e.X, e.Y));
  const byAngle = (id, c, lo, hi) => segPts(id).filter((q) => { const a = angleAt(c, q); return a >= lo && a <= hi; });
  const fullFits = {
    leftOuter: fitCircle(segPts('C.L.R')),
    rightOuter: fitCircle(segPts('C.R.R')),
    rightOuterUpper: fitCircle(byAngle('C.R.R', P.RC, 0, 50)),
    rightOuterLower: fitCircle(byAngle('C.R.R', P.RC, -80, 0)),
    topOuter: fitCircle(segPts('C.T.R')),
    topOuterLeft: fitCircle(byAngle('C.T.R', P.TC, 90, 160)),
    topOuterRight: fitCircle(byAngle('C.T.R', P.TC, 0, 90)),
    topInnerLeft: fitCircle(byAngle('C.T.r', P.AC, 90, 160)),
    topInnerRight: fitCircle(byAngle('C.T.r', P.AC, 15, 90)),
    leftInnerUpper: fitCircle(byAngle('C.L.r', P.LC, 90, 180).concat(byAngle('C.L.r', P.LC, -180, -170))),
    leftInnerLower: fitCircle(byAngle('C.L.r', P.LC, -170, -90)),
    bowlOuterAll: fitCircle(segPts('G.bowl.R')),
  };
  const bboxO = (() => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of ['cloud0', 'cloud1']) for (const q of O[c]) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    return { x0, x1, y0, y1 };
  })();
  const gBox = (() => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of ['g0', 'g1']) for (const q of O[c]) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    return { x0, x1, y0, y1 };
  })();
  const bboxPx = (() => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of ['cloud0', 'cloud1']) for (const [X, Y] of original.contours[c]) { x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    return { x0, x1, y0, y1 };
  })();

  return {
    T,
    overall, byShape, segs, widths, gaps, angles, fullFits: Object.fromEntries(Object.entries(fullFits).map(([k, v]) => [k, { c: [v.c.x, v.c.y], r: v.r, rms: v.rms }])),
    bbox: bboxO, bboxPx, gBox,
    px,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = analyze();
  const { px, ...data } = a;
  fs.writeFileSync(new URL('data/analysis.json', root), JSON.stringify(data, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v), 1));
  const r3 = (v) => (typeof v === 'number' ? v.toFixed(3) : v);
  console.log('T', a.T);
  console.log('overall px', Object.fromEntries(Object.entries(a.overall).map(([k, v]) => [k, k === 'n' ? v : (v * a.T.s).toFixed(2)])));
  for (const [k, v] of Object.entries(a.byShape)) console.log(' ', k, 'mean', px(v.mean).toFixed(2), 'p95', px(v.p95).toFixed(2), 'max', px(v.max).toFixed(2));
  console.log('widths (x):', Object.entries(a.widths).map(([k, v]) => `${k}=${r3(v)}`).join('  '));
  console.log('gaps (x):', JSON.stringify(a.gaps, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)));
  console.log('angles:', JSON.stringify(a.angles, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)));
  console.log('fullFits:', JSON.stringify(data.fullFits, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)));
  console.log('bbox x:', JSON.stringify(a.bbox, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)), 'px:', JSON.stringify(a.bboxPx));
  for (const [id, s] of Object.entries(a.segs)) {
    const fit = s.fit ? (s.fit.r !== undefined ? `C c=(${s.fit.c.map(r3)}) r=${r3(s.fit.r)} φ=${r3(2 * s.fit.r)} rms=${px(s.fit.rms).toFixed(2)}px` : `L m=(${s.fit.m.map(r3)}) ang=${s.fit.angle.toFixed(2)} rms=${px(s.fit.rms).toFixed(2)}px`) : '';
    console.log(`  ${id.padEnd(13)} dev mean ${px(s.devMean).toFixed(1).padStart(5)} p95 ${px(s.devP95).toFixed(1).padStart(5)} max ${px(s.devMax).toFixed(1).padStart(5)} | ${fit}`);
  }
}
