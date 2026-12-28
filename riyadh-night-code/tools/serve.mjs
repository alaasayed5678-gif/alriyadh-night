// Serves ./out. With SHOTS=1 it also accepts POST /__still/<name> (used only to make the stills).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.join(import.meta.dirname, '..', 'out'), port = +(process.env.PORT || 5220);
const T = { '.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.woff':'font/woff','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.txt':'text/plain','.jpg':'image/jpeg','.png':'image/png' };
http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (process.env.SHOTS && q.method === 'POST' && /^\/__still\/[\w-]+$/.test(u)) {
    const b = []; q.on('data', c => b.push(c)).on('end', () => { fs.writeFileSync(path.join(root, '..', 'public', 'still', path.basename(u) + '.webp'), Buffer.concat(b)); r.end('ok'); }); return;
  }
  let f = path.normalize(path.join(root, u)); if (!f.startsWith(root)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end('404'); return; }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': u.startsWith('/_next/') ? 'max-age=31536000,immutable' : 'no-cache' });
  fs.createReadStream(f).pipe(r);
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
