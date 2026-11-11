// 规格面板内容：参数表、原稿测量值、修正清单、偏差说明。数值来自几何模型与原稿分析（data/analysis.json）。

import { COLORS } from './render.js';

const n2 = (v) => String(+v.toFixed(2));
const X = (v) => `${n2(v)}x`;
const PHI = (r) => `φ${n2(2 * r)}x`;
const C2 = (c) => `(${n2(c[0])}, ${n2(c[1])})x`;
const px = (an, v) => `${(v * an.T.s).toFixed(1)}px`;

export function paramTable(C) {
  const p = C.params, G = p.G, d = C.derived;
  return [
    {
      group: '基准', rows: [
        ['基本单位', 'x = 线宽', '云朵与 G 的统一笔画宽度'],
        ['网格', '1x 方格 · 0.25x 细分', '直边、圆心、半径都落在 0.25x 节点'],
        ['角度', '15° 的整数倍', '切换点、扫掠角'],
        ['外框', '11.5x × 7.75x', '中轴左右各 5.75x'],
      ],
    },
    {
      group: '云朵', rows: [
        ['左瓣外圆', `φ6x · 圆心 (${p.L.c.join(', ')})x`, '与基线相切'],
        ['右瓣外圆', `φ6x · 圆心 (${p.Rt.c.join(', ')})x`, '与左瓣以中轴镜像'],
        ['顶瓣外圆', `φ6x · 圆心 (${p.T.c.join(', ')})x`, '顶点 7.75x'],
        ['左 / 右瓣内圆', 'φ4x · 同心', '线宽 1x'],
        ['顶瓣内圆', `φ4.5x · 圆心 (${p.T.inner.c.join(', ')})x`, '下移 0.25x：顶部 1x，水平处 0.76x'],
        ['顶瓣收笔弧', `φ${2 * p.T.tip.r}x · 内圆 ${p.T.tip.at}° 处相切`, '收笔渐细'],
        ['顶瓣收笔圆头', `φ${2 * p.T.cap}x`, `与外圆内切、收笔弧外切，圆心 −${Math.abs(d.capAng).toFixed(1)}°`],
        ['右瓣起笔外弧', `φ${2 * p.Rt.roll.r}x · 外圆 ${p.Rt.roll.at}° 处内切`, '外沿收向笔尖'],
        ['右瓣起笔内弧', `φ${2 * p.Rt.taper.r}x · 内圆 ${p.Rt.taper.at}° 处相切`, `与外弧交成 ${d.tipAngle.toFixed(1)}° 尖角`],
        ['外凹角 / 内折角', `r ${p.notch}x / r ${p.joint}x`, '倒角圆与两圆外切'],
        ['底带', '0x – 1x', '与两侧瓣外圆、内圆相切'],
      ],
    },
    {
      group: '字母 G', rows: [
        ['上钩', `φ${2 * G.hook.R}x / φ${2 * G.hook.r}x · 圆心 (${G.hook.c.join(', ')})x`, '同心，线宽 1x'],
        ['顶横', `${G.topCap[1] - G.cap}x – ${G.topCap[1] + G.cap}x`, `圆头圆心 (${G.topCap.join(', ')})x`],
        ['左竖', `${G.stubCap[0] - G.cap}x – ${G.stubCap[0] + G.cap}x`, `圆头圆心 (${G.stubCap.join(', ')})x`],
        ['中横', `${G.midCap[1] - G.cap}x – ${G.midCap[1] + G.cap}x`, `圆头圆心 (${G.midCap.join(', ')})x，落在中轴`],
        ['下碗', `φ${2 * G.bowl.R}x / φ${2 * G.bowl.r}x · 圆心 (${G.bowl.c.join(', ')})x`, `自 0° 扫掠至 ${G.bowl.end}°`],
        ['圆头', `φ${2 * G.cap}x`, '四个笔端统一'],
        ['中横右上圆角', `r ${G.corner}x`, '与碗外弧内切于最右点'],
        ['字怀尖角', `${d.innerAngle.toFixed(1)}°`, '中横下沿与碗内弧的有意尖角'],
      ],
    },
    {
      group: '间隙', rows: [
        ['G ↔ 底带', `${p.gap}x · 处处等宽`, '左切口 φ2x（圆头外扩），右切口 φ5.5x（碗外弧外扩）'],
        ['G 字怀', '0.75x', '顶横与中横、左竖圆头与碗末端'],
      ],
    },
  ];
}

export const colorSpecs = () => [
  { name: '主色 · 云朵蓝', hex: COLORS.primary, rgb: [28, 177, 200], use: '云朵' },
  { name: '辅色 · 生长绿', hex: COLORS.secondary, rgb: [52, 199, 36], use: '字母 G' },
];

export function measurements(an) {
  const s = an.segs, f = an.fullFits, w = an.widths, gp = an.gaps, a = an.angles;
  const rng = (vals) => `${n2(Math.min(...vals))}–${n2(Math.max(...vals))}x`;
  const bw = an.bbox, gb = an.gBox;
  return [
    ['对称方式', `外轮廓近似左右镜像：左瓣 ${PHI(s['C.L.R'].fit.r)}、圆心 ${C2(s['C.L.R'].fit.c)}；右瓣 ${PHI(s['C.R.R'].fit.r)}、圆心 ${C2(s['C.R.R'].fit.c)}，存在约 0.1x 的镜像误差。字母 G 为非对称字形，无镜像或旋转对称。`],
    ['主要角度', `下碗末端 ${n2(a.bowlEnd)}°；顶瓣收笔圆头圆心 ${n2(a.topTip)}°；右瓣起笔尖角 ${n2(a.rightTip)}°；右切口斜度 ${n2(a.rightCut)}°；G 字怀尖角 ${n2(a.innerCorner)}°。`],
    ['线宽', `云朵 ${rng([w['底带·左'], w['左瓣·左侧'], w['左瓣·左上 135°'], w['右瓣·右侧'], w['右瓣·右下 −45°'], w['左瓣·左下 225°']])}（底带 ${n2(w['底带·左'])}x，交接处加厚到 ${n2(w['左瓣·顶部（交接处）'])}x）；顶瓣顶部 ${n2(w['顶瓣·顶部'])}x → 水平处 ${n2(w['顶瓣·右侧 0°'])}x → 收笔 ${n2(2 * s['C.T.cap'].fit.r)}x；G ${rng([w['G 顶横'], w['G 左竖'], w['G 上钩 135°'], w['G 中横'], w['G 下碗·右 −30°'], w['G 下碗·右下 −45°'], w['G 下碗·底 −90°']])}。`],
    ['间隙', `G 与左底带 ${n2(gp.leftCut.min)}–${n2(gp.leftCut.max)}x，与右底带 ${n2(gp.rightCut.min)}–${n2(gp.rightCut.max)}x（两侧不等、且沿切口渐变）；G 字怀 ${n2(gp.gInnerBars)}–${n2(gp.gInnerStub)}x；右瓣笔尖距顶瓣 ${n2(gp.rightTipToTop)}x。`],
    ['圆角半径', `外凹角 r ${n2(s['C.notch'].fit.r)}x，内折角 r ${n2(s['C.joint'].fit.r)}x，G 圆头 r ${n2(Math.min(s['G.stub.cap'].fit.r, s['G.mid.cap'].fit.r))}–${n2(s['G.top.cap'].fit.r)}x，中横右上角 r ${n2(s['G.mid.corner'].fit.r)}x，顶瓣收笔 r ${n2(s['C.T.cap'].fit.r)}x。`],
    ['关键比例', `外框 ${n2(bw.x1 - bw.x0)}x × ${n2(bw.y1 - bw.y0)}x（${n2((bw.x1 - bw.x0) / (bw.y1 - bw.y0))} : 1）；G 外框 ${n2(gb.x1 - gb.x0)}x × ${n2(gb.y1 - gb.y0)}x；三瓣外圆 ${PHI(s['C.L.R'].fit.r)} / ${PHI(s['C.T.R'].fit.r)} / ${PHI(s['C.R.R'].fit.r)}，均接近 φ6x。`],
    ['曲线性质', `原稿为手绘贝塞尔曲线，同一段内曲率漂移：顶瓣外沿左段 ${PHI(f.topOuterLeft.r)}、右段 ${PHI(f.topOuterRight.r)}；右瓣外沿上段 ${PHI(f.rightOuterUpper.r)}、下段 ${PHI(f.rightOuterLower.r)}；左瓣内沿上段 ${PHI(f.leftInnerUpper.r)}、下段 ${PHI(f.leftInnerLower.r)}。`],
  ];
}

export function corrections(an) {
  const s = an.segs, f = an.fullFits, w = an.widths, gp = an.gaps, a = an.angles;
  const dev = (...ids) => {
    let mean = 0, n = 0, max = 0;
    for (const id of ids) { const r = s[id]; if (!r) continue; mean += r.devMean * r.n; n += r.n; max = Math.max(max, r.devMax); }
    return `均 ${px(an, mean / n)} · 最大 ${px(an, max)}`;
  };
  const fit = (id) => s[id].fit;
  const bw = an.bbox;
  return [
    { area: '整体外框', from: `${n2(bw.x1 - bw.x0)}x × ${n2(bw.y1 - bw.y0)}x`, to: '11.5x × 7.75x', why: '外框对齐 0.25x 网格，中轴两侧各 5.75x。', dev: dev('C.L.R', 'C.R.R', 'C.T.R') },
    { area: '左瓣外圆', from: `${PHI(fit('C.L.R').r)}，圆心 ${C2(fit('C.L.R').c)}`, to: 'φ6x，圆心 (−2.75, 3)x', why: '半径与圆心取整到 0.25x，外圆与基线相切。', dev: dev('C.L.R') },
    { area: '右瓣外圆', from: `${PHI(fit('C.R.R').r)}，圆心 ${C2(fit('C.R.R').c)}（上段 ${PHI(f.rightOuterUpper.r)}、下段 ${PHI(f.rightOuterLower.r)}）`, to: 'φ6x，圆心 (2.75, 3)x', why: '消除左右瓣约 0.1x 的对称误差，与左瓣以中轴镜像；曲率漂移改为单一正圆。', dev: dev('C.R.R') },
    { area: '顶瓣外圆', from: `${PHI(fit('C.T.R').r)}，圆心 ${C2(fit('C.T.R').c)}（左段 ${PHI(f.topOuterLeft.r)}、右段 ${PHI(f.topOuterRight.r)}）`, to: 'φ6x，圆心 (0, 4.75)x', why: '抖动曲线改为单一正圆，三瓣等大。', dev: dev('C.T.R') },
    { area: '顶瓣内圆', from: `${PHI(fit('C.T.r').r)}，圆心 ${C2(fit('C.T.r').c)}（左段 ${PHI(f.topInnerLeft.r)}、右段 ${PHI(f.topInnerRight.r)}）`, to: 'φ4.5x，圆心 (0, 4.5)x（下移 0.25x）', why: '渐细规则化：顶部线宽 1x，两侧均匀变细到水平处 0.76x。', dev: dev('C.T.r') },
    { area: '顶瓣收笔', from: `内沿先反曲再接圆头 r ${n2(fit('C.T.cap').r)}x，圆头圆心 ${n2(a.topTip)}°`, to: '内圆 15° 处相切换 φ6x 弧，圆头 r 0.25x', why: '消除内沿反曲抖动；圆头与外圆内切、与收笔弧外切，处处相切。', dev: dev('C.T.cap', 'C.T.tip') },
    { area: '左瓣内圆', from: `上段 ${PHI(f.leftInnerUpper.r)}、下段 ${PHI(f.leftInnerLower.r)}，顶部压扁，交接处线宽 ${n2(w['左瓣·顶部（交接处）'])}x`, to: 'φ4x，与外圆同心', why: '统一线宽为 1x，去掉交接处的局部加厚。', dev: dev('C.L.r') },
    { area: '左 / 顶外凹角', from: `r ${n2(fit('C.notch').r)}x`, to: 'r 0.25x', why: '倒角取整到模数；倒角圆与两外圆外切。', dev: dev('C.notch') },
    { area: '左 / 顶内折角', from: `r ${n2(fit('C.joint').r)}x，内沿在折角上方有反曲`, to: 'r 0.25x', why: '同类圆角统一为同一半径（与外凹角相同），倒角圆与两内圆外切，消除反曲。', dev: dev('C.joint', 'C.T.r') },
    { area: '右瓣起笔外沿', from: `${PHI(fit('C.R.roll').r)} 小弧，与外圆衔接处曲率突变`, to: '外圆 45° 处内切 φ3x 弧', why: '用相切正圆定义外沿收向笔尖的转折。', dev: dev('C.R.roll') },
    { area: '右瓣起笔内沿', from: `${PHI(fit('C.R.taper').r)} 弧，笔尖角 ${n2(a.rightTip)}°`, to: `内圆 15° 处相切换 φ7x 弧，尖角 54.5°`, why: '内沿渐细由单一相切弧控制；笔尖为有意保留的尖角交点。', dev: dev('C.R.taper') },
    { area: '右瓣内圆', from: `${PHI(fit('C.R.r').r)}，圆心 ${C2(fit('C.R.r').c)}，与外圆偏心约 0.3x`, to: 'φ4x，与外圆同心', why: `统一线宽为 1x（原右下 ${n2(w['右瓣·右下 −45°'])}x、右侧 ${n2(w['右瓣·右侧'])}x）。`, dev: dev('C.R.r') },
    { area: '底带', from: `线宽 ${n2(w['底带·左'])}x，底边倾斜 ${n2(Math.abs(fit('C.base.L').angle))}°`, to: '线宽 1x，底边水平', why: '与两瓣线宽统一，底边落在基线上。', dev: dev('C.base.L', 'C.base.R', 'C.band.L', 'C.band.R') },
    { area: '左切口', from: `${PHI(fit('C.cut.L').r)} 弧，圆心 ${C2(fit('C.cut.L').c)}，间隙 ${n2(gp.leftCut.min)}–${n2(gp.leftCut.max)}x`, to: 'φ2x 弧，与碗末端圆头同心，间隙 0.5x', why: '间隙处处等宽；左右切口统一为 0.5x。', dev: dev('C.cut.L') },
    { area: '右切口', from: `近似直线（${PHI(fit('C.cut.R').r)} 大弧，斜 ${n2(a.rightCut)}°），间隙 ${n2(gp.rightCut.min)}–${n2(gp.rightCut.max)}x 渐变`, to: 'φ5.5x 弧，与碗外弧同心，间隙 0.5x', why: '间隙处处等宽；切口随 G 的外形等距偏移。', dev: dev('C.cut.R') },
    { area: 'G 上钩', from: `外弧 ${PHI(fit('G.hook.R').r)} 圆心 ${C2(fit('G.hook.R').c)}，内弧 ${PHI(fit('G.hook.r').r)} 圆心 ${C2(fit('G.hook.r').c)}，不同心`, to: 'φ4x / φ2x 同心，圆心 (−0.25, 2.5)x', why: '同心弧保证线宽 1x，圆心对齐网格。', dev: dev('G.hook.R', 'G.hook.r') },
    { area: 'G 顶横', from: `上沿 ${X(fit('G.top.top').m[1])}、下沿 ${X(fit('G.top.bot').m[1])}，线宽 ${n2(w['G 顶横'])}x，下沿倾斜 ${n2(Math.abs(fit('G.top.bot').angle))}°`, to: '4.5x / 3.5x，水平', why: '直边落在网格线上，线宽 1x，消除倾斜。', dev: dev('G.top.top', 'G.top.bot') },
    { area: 'G 顶横圆头', from: `r ${n2(fit('G.top.cap').r)}x`, to: 'r 0.5x', why: '圆头半径 = 线宽一半，四个笔端统一。', dev: dev('G.top.cap') },
    { area: 'G 左竖', from: `外沿 ${X(fit('G.stub.out').m[0])}、内沿 ${X(fit('G.stub.in').m[0])}，圆头 r ${n2(fit('G.stub.cap').r)}x`, to: '−2.25x / −1.25x，圆头 r 0.5x', why: '直边对齐网格，圆头统一。', dev: dev('G.stub.out', 'G.stub.in', 'G.stub.cap') },
    { area: 'G 中横', from: `上沿 ${X(fit('G.mid.top').m[1])}（倾斜 ${n2(Math.abs(fit('G.mid.top').angle))}°），圆头圆心 ${C2(fit('G.mid.cap').c)}`, to: '2.75x / 1.75x 水平，圆头圆心 (0, 2.25)x', why: '消除倾斜；圆头圆心落在中轴与碗心同高。', dev: dev('G.mid.top', 'G.mid.bot', 'G.mid.cap') },
    { area: 'G 中横右上圆角', from: `r ${n2(fit('G.mid.corner').r)}x`, to: 'r 0.5x', why: '取整到模数，与碗外弧内切于最右点，过渡相切。', dev: dev('G.mid.corner') },
    { area: 'G 下碗外弧', from: `${PHI(fit('G.bowl.R').r)}，圆心 ${C2(fit('G.bowl.R').c)}，末端另接过渡弧`, to: 'φ4.5x，圆心 (0, 2.25)x', why: '单一正圆替代分段曲线，碗底与基线相切。', dev: dev('G.bowl.R') },
    { area: 'G 下碗内弧', from: `${PHI(fit('G.bowl.r').r)}，圆心 ${C2(fit('G.bowl.r').c)}，线宽 ${n2(w['G 下碗·右 −30°'])}–${n2(w['G 下碗·底 −90°'])}x`, to: 'φ2.5x，与外弧同心', why: '统一线宽为 1x。', dev: dev('G.bowl.r') },
    { area: 'G 下碗末端', from: `圆头 r ${n2(fit('G.bowl.cap').r)}x，位于 ${n2(a.bowlEnd)}°`, to: '圆头 r 0.5x，位于 −120°（扫掠 120°）', why: '角度取整到 15° 倍数；圆头与内外弧相切。', dev: dev('G.bowl.cap') },
  ];
}

export function deviationSummary(an) {
  const o = an.overall;
  const shapes = { cloud: '云朵主体', right: '云朵右瓣', gTop: 'G 上钩', gBowl: 'G 下碗' };
  const worst = Object.entries(an.segs).sort((a, b) => b[1].devMax - a[1].devMax).slice(0, 4);
  const names = {
    'C.cut.L': '左切口', 'C.band.L': '左底带内沿', 'C.base.L': '左底边', 'C.joint': '内折角', 'C.L.r': '左瓣内沿', 'C.T.r': '顶瓣内沿',
    'C.T.R': '顶瓣外沿', 'C.T.cap': '顶瓣收笔', 'C.R.roll': '右瓣起笔外沿', 'C.R.R': '右瓣外沿', 'G.mid.corner': 'G 中横右上角', 'G.bowl.R': 'G 下碗外弧',
  };
  return {
    T: an.T,
    overall: { mean: o.mean, rms: o.rms, p50: o.p50, p95: o.p95, max: o.max, n: o.n },
    shapes: Object.entries(an.byShape).map(([k, v]) => ({ name: shapes[k], mean: v.mean, p95: v.p95, max: v.max })),
    worst: worst.map(([id, v]) => ({ name: names[id] || id, max: v.devMax, mean: v.devMean })),
  };
}
