// 本地预览：构建并在 http://127.0.0.1:4317 提供 dist/，修改 src/ 后自动重建。
// 用法：npm run dev   （端口可用 PORT 环境变量覆盖）
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const PORT = Number(process.env.PORT || 4317);
const HOST = process.env.HOST || '127.0.0.1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.mp4': 'video/mp4' };

// 每次在子进程中重建，避免 ES 模块缓存导致改动不生效
function rebuild() {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(root, 'scripts/build.mjs')], { cwd: root, stdio: 'inherit' });
    p.on('exit', resolve);
  });
}

await rebuild();

let pending = null;
fs.watch(path.join(root, 'src'), { recursive: true }, () => {
  clearTimeout(pending);
  pending = setTimeout(async () => {
    const t = Date.now();
    await rebuild();
    console.log(`已重建（${Date.now() - t}ms）`);
  }, 120);
});

http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  let file = path.join(dist, url);
  if (file.startsWith(dist) && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!file.startsWith(dist) || !fs.existsSync(file)) file = path.join(dist, 'index.html');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Content-Length': fs.statSync(file).size, 'Cache-Control': 'no-store' });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}).listen(PORT, HOST, () => console.log(`预览：http://${HOST}:${PORT}`));
