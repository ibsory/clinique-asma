/**
 * Serveur statique minimal pour prévisualiser le site (aucune dépendance).
 * Usage : node scripts/serve.js [port]
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const port = Number(process.argv[2] || process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const requested = path.normalize(path.join(root, urlPath === '/' ? 'index.html' : urlPath));

  if (!requested.startsWith(root)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  fs.stat(requested, (statError, stats) => {
    const filePath = !statError && stats.isDirectory() ? path.join(requested, 'index.html') : requested;
    fs.readFile(filePath, (error, content) => {
      if (error) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h1>404 — Page introuvable</h1><p><a href="/">Retour à l’accueil</a></p>');
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff'
      });
      res.end(content);
    });
  });
});

server.listen(port, () => {
  console.log(`Clinique Asma — aperçu disponible sur http://localhost:${port}`);
});
