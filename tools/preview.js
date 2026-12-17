// Try it on this computer: node tools/preview.js, then open http://localhost:4173
const http = require('http'), fs = require('fs'), path = require('path');
const build = require('./build');
const out = path.join(__dirname, '..', '_site');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.mp4': 'video/mp4',
  '.m4v': 'video/mp4', '.webm': 'video/webm', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };

build();
http.createServer((req, res) => {
  let name;
  try { name = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end(); }
  if (name === '/playlist.json') build();
  const file = path.join(out, name === '/' ? 'index.html' : name);
  if (!file.startsWith(out + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  const size = fs.statSync(file).size, r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  const start = r ? +r[1] : 0, end = r && r[2] ? Math.min(+r[2], size - 1) : size - 1;
  const head = { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
  if (r) head['Content-Range'] = `bytes ${start}-${end}/${size}`;
  res.writeHead(r ? 206 : 200, head);
  fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
}).listen(4173, '127.0.0.1', () => console.log('http://localhost:4173'));
