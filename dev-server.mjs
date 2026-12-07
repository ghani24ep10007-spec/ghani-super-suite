import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import healthHandler from './api/health.js';
import authHandler from './api/auth.js';
import workspaceHandler from './api/workspace.js';
import probeHandler from './api/probe.js';
import marketHandler from './api/market.js';
import commanderHandler from './api/commander.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUB_ROOT = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 8096);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function wrapRes(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(obj, null, 2));
  };
  return res;
}

http.createServer(async (req, res) => {
  wrapRes(res);
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const p = url.pathname.replace(/\/+$/, '') || '/';

  if (p === '/api/health') return healthHandler(req, res);
  if (p === '/api/auth') return authHandler(req, res);
  if (p === '/api/workspace') return workspaceHandler(req, res);
  if (p === '/api/probe') return probeHandler(req, res);
  if (p === '/api/market') return marketHandler(req, res);
  if (p === '/api/commander') return commanderHandler(req, res);

  const safePath = path.normalize(p).replace(/^(\.\.[/\\])+/, '');
  const candidates = [path.join(PUB_ROOT, safePath), path.join(PUB_ROOT, safePath, 'index.html')];
  for (const abs of candidates) {
    if (abs.startsWith(PUB_ROOT) && fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      const ext = path.extname(abs);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain; charset=utf-8' });
      fs.createReadStream(abs).pipe(res);
      return;
    }
  }
  res.status(404).json({ ok: false, error: 'NOT_FOUND', path: p });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`[READY] ghani-super-suite v15.0 aktif di http://127.0.0.1:${PORT}`);
});