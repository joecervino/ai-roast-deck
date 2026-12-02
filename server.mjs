// Local preview server. Serves dist/ and collector.mjs; POST /save?name=x.mp4 writes a recorded video into out/.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4321);
const types = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.mp4': 'video/mp4', '.webm': 'video/webm' };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && u.pathname === '/save') {
    const name = path.basename(u.searchParams.get('name') || 'video.webm').replace(/[^\w.-]/g, '_');
    const file = path.join(dir, 'out', name); const ws = fs.createWriteStream(file);
    req.pipe(ws); ws.on('finish', () => { res.end('saved ' + name); }); return;
  }
  let p = u.pathname === '/' ? '/ai-roast-deck.standalone.html' : decodeURIComponent(u.pathname);
  const file = p === '/collector.mjs' ? path.join(dir, 'collector.mjs') : path.join(dir, 'dist', path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; res.end('not found'); return; }
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
