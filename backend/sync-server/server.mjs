// Máy chủ đồng bộ tham chiếu (Node 18+, không cần cài thêm gói) + phục vụ tệp tĩnh của ứng dụng.
//   node server/server.mjs [--port 8080] [--static <thư mục ứng dụng>] [--data <thư mục dữ liệu>]
//   Mặc định phục vụ thư mục ../dist (nếu có) hoặc thư mục cha, và lưu dữ liệu trong server/data.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const PORT = Number(arg('port', process.env.PORT || 8080)), STATIC = path.resolve(arg('static', fs.existsSync(path.join(HERE, '..', 'dist')) ? path.join(HERE, '..', 'dist') : path.join(HERE, '..'))), DATA = path.resolve(arg('data', path.join(HERE, 'data')));
fs.mkdirSync(DATA, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, X-Sync-Code', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS' };
const locks = new Map();
const fileFor = (code) => path.join(DATA, crypto.createHash('sha256').update(code).digest('hex') + '.json');
function load(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return { seq: 0, records: {} }; } }
function body(req) { return new Promise((res, rej) => { let n = 0; const c = []; req.on('data', d => { n += d.length; if (n > 8e6) { rej(new Error('too big')); req.destroy(); } else c.push(d); }); req.on('end', () => res(Buffer.concat(c).toString())); req.on('error', rej); }); }
const send = (res, code, obj, h = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', ...cors, ...h }); res.end(JSON.stringify(obj)); };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (url.pathname === '/healthz') return send(res, 200, { ok: true });
  if (url.pathname === '/api/sync' && req.method === 'POST') {
    const code = String(req.headers['x-sync-code'] || '');
    if (code.length < 8) return send(res, 401, { error: 'Mã đồng bộ tối thiểu 8 ký tự' });
    try {
      const b = JSON.parse(await body(req)); const f = fileFor(code);
      const prev = locks.get(f) || Promise.resolve();
      const job = prev.then(() => {
        const db = load(f); const incoming = Array.isArray(b.records) ? b.records : []; const mine = new Set();
        for (const r of incoming) {
          if (!r || typeof r.id !== 'string' || typeof r.updatedAt !== 'number') continue;
          const old = db.records[r.id];
          if (!old || r.updatedAt > old.updatedAt) { db.seq++; db.records[r.id] = { id: r.id, type: r.type, data: r.data, updatedAt: r.updatedAt, deleted: !!r.deleted, seq: db.seq }; mine.add(r.id); }
        }
        if (mine.size) fs.writeFileSync(f + '.tmp', JSON.stringify(db)), fs.renameSync(f + '.tmp', f);
        const since = Number(b.since) || 0;
        const out = Object.values(db.records).filter(r => r.seq > since && !mine.has(r.id)).map(({ seq, ...r }) => r);
        return { seq: db.seq, records: out };
      });
      locks.set(f, job.catch(() => {}));
      return send(res, 200, await job);
    } catch (e) { return send(res, 400, { error: String(e.message || e) }); }
  }
  // tệp tĩnh
  let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
  const fp = path.join(STATIC, p); if (!fp.startsWith(STATIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(fp, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(fp); const h = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
    if (p.endsWith('sw.js') || p.endsWith('index.html')) h['Cache-Control'] = 'no-cache';
    res.writeHead(200, h); res.end(data);
  });
}).listen(PORT, () => console.log(`Morse server: http://localhost:${PORT}  (static: ${STATIC}, data: ${DATA})`));
