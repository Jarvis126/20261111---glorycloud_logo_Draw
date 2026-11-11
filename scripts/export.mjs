// 生成独立交付文件：在无头 Chrome 中打开 dist/index.html，调用网页自身的导出函数，
// 因此独立文件与网页上“下载”得到的文件逐字一致。
// 用法：npm run export   （需要本机 Chrome / Chromium；可用 CHROME_PATH 指定）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { build } from './build.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const FILES = [
  { kind: 'logo', name: 'logo' },
  { kind: 'grid', name: 'construction-grid' },
  { kind: 'circle', name: 'construction-circles' },
  { kind: 'dark', name: 'construction-dark' },
  { kind: 'board', name: 'board' },
  { kind: 'steps', name: 'steps' },
];

function findChrome() {
  const cands = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome-stable', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  const hit = cands.find((p) => fs.existsSync(p));
  if (!hit) throw new Error('未找到 Chrome，请设置 CHROME_PATH 环境变量');
  return hit;
}

await build();
const browser = await puppeteer.launch({ executablePath: findChrome(), args: ['--no-sandbox', '--allow-file-access-from-files'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL(path.join(dist, 'index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const files = await page.evaluate((list) => window.__exports.files(list), FILES);
  if (errors.length) throw new Error(errors.join('\n'));
  for (const [name, f] of Object.entries(files)) {
    const out = path.join(dist, name);
    fs.writeFileSync(out, f.type === 'png' ? Buffer.from(f.data, 'base64') : f.data);
    console.log(`${name.padEnd(30)} ${(fs.statSync(out).size / 1024).toFixed(0).padStart(5)} KB`);
  }
} finally {
  await browser.close();
}
