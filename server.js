// server.js — Simple TV Backend
// Uso: node server.js
// Sin dependencias externas — solo módulos nativos de Node.js

const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT       = 8080;
const PUBLIC_DIR = __dirname;
const STREAMS_FILE = path.join(__dirname, 'streams.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.json': 'application/json',
  '.ico':  'image/x-icon',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
};

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];

  // ── POST /api/save  ── guardar canales al streams.json ──────────────
  if (req.method === 'POST' && url === '/api/save') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        if (!Array.isArray(data)) throw new Error('Se esperaba un array');
        fs.writeFile(STREAMS_FILE, JSON.stringify(data, null, 2), err => {
          if (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: err.message }));
          } else {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: true, saved: data.length }));
          }
        });
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: e.message }));
      }
    });
    return;
  }

  // ── GET /api/channels ── leer streams.json ──────────────────────────
  if (req.method === 'GET' && url === '/api/channels') {
    fs.readFile(STREAMS_FILE, 'utf8', (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'No se pudo leer streams.json' }));
      } else {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(data);
      }
    });
    return;
  }

  // ── GET archivos estáticos ──────────────────────────────────────────
  let filePath = path.join(PUBLIC_DIR, url === '/' ? 'index.html' : url);
  const ext = path.extname(filePath);
  const contentType = MIME[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n📺 Simple TV corriendo en http://localhost:${PORT}`);
  console.log(`   Red local:  http://${getLocalIP()}:${PORT}\n`);
});

function getLocalIP() {
  try {
    const { networkInterfaces } = require('os');
    const nets = networkInterfaces();
    for (const name of Object.keys(nets)) {
      for (const net of nets[name]) {
        if (net.family === 'IPv4' && !net.internal) return net.address;
      }
    }
  } catch { }
  return 'TU_IP';
}
