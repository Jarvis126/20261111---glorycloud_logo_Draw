// 打包 Logo 生长动画：播放器 + 成片 + 可独立构建的源码 → dist/glorycloud-logo-growth-animation.zip
// 解压后得到「光络云 Logo 生长动画」文件夹。用法：npm run package（需先运行 npm run video 生成成片）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PREBUILT } from './build.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (...p) => path.join(root, ...p);
const NAME = '光络云 Logo 生长动画';
const ZIP = rel('dist/glorycloud-logo-growth-animation.zip');

const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'glorycloud-pkg-'));
const pkg = path.join(stage, NAME);
const copy = (from, to) => {
  fs.mkdirSync(path.dirname(path.join(pkg, to)), { recursive: true });
  fs.copyFileSync(rel(from), path.join(pkg, to));
};

copy('packaging/animation/README.md', 'README.md');
copy('packaging/animation/package.json', '源码/package.json');
copy('packaging/animation/scripts/build.mjs', '源码/scripts/build.mjs');
copy('packaging/animation/scripts/render-video.mjs', '源码/scripts/render-video.mjs');
for (const f of ['scene.js', 'easing.js', 'player.js', 'export.js', 'player.css', 'index.html']) copy(`src/anim/${f}`, `源码/src/anim/${f}`);
for (const f of ['render.js', 'construction.js', 'model.js', 'geom.js', 'svg.js']) copy(`src/${f}`, `源码/src/${f}`);
const names = { 3840: '光络云-Logo生长动画-4K-30fps.mp4', 1920: '光络云-Logo生长动画-1080p-60fps.mp4' };
for (const v of PREBUILT) {
  if (!fs.existsSync(rel('dist/animation', v.file))) throw new Error(`缺少成片 dist/animation/${v.file}，请先运行 npm run video`);
  copy(`dist/animation/${v.file}`, `成片/${names[v.w]}`);
}

// 用包内自己的构建脚本生成播放器，确保源码可以独立构建
const nm = path.join(pkg, '源码/node_modules');
fs.symlinkSync(rel('node_modules'), nm, 'dir');
try {
  execFileSync(process.execPath, [path.join(pkg, '源码/scripts/build.mjs')], { stdio: 'inherit' });
} finally {
  fs.unlinkSync(nm);
}

fs.rmSync(ZIP, { force: true });
execFileSync('python3', ['-c', `
import os, sys, zipfile
stage, name, out = sys.argv[1], sys.argv[2], sys.argv[3]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for d, _, files in os.walk(os.path.join(stage, name)):
        for f in sorted(files):
            p = os.path.join(d, f)
            a = os.path.relpath(p, stage)
            z.write(p, a, zipfile.ZIP_STORED if f.endswith('.mp4') else zipfile.ZIP_DEFLATED)
`, stage, NAME, ZIP], { stdio: 'inherit' });
fs.rmSync(stage, { recursive: true, force: true });
console.log(`${path.relative(root, ZIP)}  ${(fs.statSync(ZIP).size / 1048576).toFixed(1)} MB`);
