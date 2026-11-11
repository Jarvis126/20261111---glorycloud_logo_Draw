// 构建单文件网页：dist/index.html（内联 CSS / JS / 数据 / 原稿位图，无外部依赖）
// 用法：node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';
import { analyze } from './analyze.mjs';
import { buildModel, PARAMS } from '../src/model.js';
import { deviations, toModel } from '../src/deviation.js';
import { HEAT_BINS, logoSVG } from '../src/render.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (...p) => path.join(root, ...p);

export async function build({ quiet = false } = {}) {
  const original = JSON.parse(fs.readFileSync(rel('data/original.json'), 'utf8'));
  const { px, ...analysis } = analyze();
  void px;
  fs.writeFileSync(rel('data/analysis.json'), JSON.stringify(analysis, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v), 1));

  // 偏差着色：原稿轮廓按偏差分段（每 2 个采样点取 1 个）
  const model = buildModel(PARAMS);
  const dv = deviations(model, original, analysis.T);
  const heat = [];
  let k = 0;
  for (const [cid, pts] of Object.entries(original.contours)) {
    const list = dv.slice(k, k + pts.length);
    k += pts.length;
    let run = null;
    const binOf = (d) => HEAT_BINS.findIndex((b) => d * analysis.T.s < b.max);
    for (let i = 0; i <= list.length; i += 2) {
      const e = list[i % list.length];
      const q = toModel(analysis.T, e.X, e.Y);
      const P = [+q.x.toFixed(3), +q.y.toFixed(3)];
      const b = binOf(e.d);
      if (!run || run.bin !== b) {
        if (run) run.pts.push(P);
        run = { bin: b, pts: [P], cid };
        heat.push(run);
      } else run.pts.push(P);
    }
  }

  const png = fs.readFileSync(rel('assets/bb788e60-c5f2-4d4a-be90-eb94b4e8f728.png')).toString('base64');
  const data = { analysis, heat, original: `data:image/png;base64,${png}` };

  const js = await esbuild.build({
    entryPoints: [rel('src/app.js')], bundle: true, format: 'iife', minify: true, target: ['es2019'], write: false, charset: 'utf8', legalComments: 'none',
  });
  const css = await esbuild.transform(fs.readFileSync(rel('src/app.css'), 'utf8'), { loader: 'css', minify: true });
  const fav = `data:image/svg+xml,${encodeURIComponent(logoSVG(0.25).replace(/ id="[^"]*"/g, ''))}`;
  const safeJSON = JSON.stringify(data).replace(/</g, '\\u003c');
  const html = fs.readFileSync(rel('src/index.html'), 'utf8')
    .replace('__FAVICON__', () => fav)
    .replace('__CSS__', () => css.code.trim())
    .replace('__DATA__', () => safeJSON)
    .replace('__JS__', () => js.outputFiles[0].text.trim().replace(/<\/script/gi, '<\\/script'));
  fs.mkdirSync(rel('dist'), { recursive: true });
  fs.writeFileSync(rel('dist/index.html'), html);
  if (!quiet) console.log(`dist/index.html  ${(html.length / 1024).toFixed(0)} KB`);
  await buildAnimation({ quiet, fav });
  return html;
}

export const PREBUILT = [
  { file: 'glorycloud-logo-growth-4k-30fps.mp4', name: '光络云-Logo生长动画-4K-30fps.mp4', label: '4K（3840 × 2160）· 30fps', w: 3840, h: 2160, fps: 30 },
  { file: 'glorycloud-logo-growth-1080p-60fps.mp4', name: '光络云-Logo生长动画-1080p-60fps.mp4', label: '1080p（1920 × 1080）· 60fps', w: 1920, h: 1080, fps: 60 },
];

/** Logo 生长动画：dist/animation/index.html（单文件，可直接打开或嵌入） */
async function buildAnimation({ quiet, fav }) {
  const js = await esbuild.build({
    entryPoints: [rel('src/anim/player.js')], bundle: true, format: 'iife', minify: true, target: ['es2020'], write: false, charset: 'utf8', legalComments: 'none',
  });
  const css = await esbuild.transform(fs.readFileSync(rel('src/anim/player.css'), 'utf8'), { loader: 'css', minify: true });
  const data = { prebuilt: PREBUILT.map(({ file, name, label }) => ({ file, name, label })) };
  const html = fs.readFileSync(rel('src/anim/index.html'), 'utf8')
    .replace('__FAVICON__', () => fav)
    .replace('__CSS__', () => css.code.trim())
    .replace('__DATA__', () => JSON.stringify(data).replace(/</g, '\\u003c'))
    .replace('__JS__', () => js.outputFiles[0].text.trim().replace(/<\/script/gi, '<\\/script'));
  fs.mkdirSync(rel('dist/animation'), { recursive: true });
  fs.writeFileSync(rel('dist/animation/index.html'), html);
  if (!quiet) console.log(`dist/animation/index.html  ${(html.length / 1024).toFixed(0)} KB`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await build();
