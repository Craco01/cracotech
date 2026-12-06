// Sirve el frontend local y reenvía las solicitudes API al backend configurado.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const HOST = process.env.FRONT_HOST || '127.0.0.1';
const PORT = Number(process.env.FRONT_PORT || 5500);
// Este servidor pertenece a frontend dev: por defecto nunca debe llamar a producción.
const configuredApiTarget = new URL(process.env.API_TARGET || 'http://127.0.0.1:3000');
if (configuredApiTarget.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(configuredApiTarget.hostname)) {
  throw new Error('Frontend Dev solo puede conectarse a un backend local por HTTP (127.0.0.1 o localhost).');
}
if (!['', '/', '/rrhh', '/rrhh/'].includes(configuredApiTarget.pathname)) {
  throw new Error('API_TARGET debe apuntar a la raíz del backend local, por ejemplo http://127.0.0.1:3000.');
}
const API_TARGET = configuredApiTarget.origin;
const FRONT_ORIGIN = process.env.FRONT_ORIGIN || `http://${HOST}:${PORT}`;
const DEPOSITO_READ_ONLY = new URL(API_TARGET).hostname === 'api.cracotech.com';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8'
};

async function proxy(req, res) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const headers = { ...req.headers, origin: FRONT_ORIGIN, referer: FRONT_ORIGIN + '/' };
  delete headers.host;
  delete headers['content-length'];
  delete headers['accept-encoding'];
  delete headers.connection;

  try {
    const response = await fetch(API_TARGET + req.url, {
      method: req.method,
      headers,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
      redirect: 'manual'
    });
    const responseHeaders = {};
    response.headers.forEach((value, name) => {
      if (!['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(name)) {
        responseHeaders[name] = value;
      }
    });
    res.writeHead(response.status, responseHeaders);
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(`Error de proxy ${req.method} ${req.url} hacia ${API_TARGET}: ${error.message}`);
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'No se pudo contactar al backend de desarrollo: ' + error.message }));
  }
}

http.createServer((req, res) => {
  if (req.url.startsWith('/api/') || req.url === '/api' || req.url.startsWith('/rrhh/api/')) return proxy(req, res);

  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); }
  catch { res.writeHead(400); return res.end('Bad request'); }

  let file = path.join(ROOT, rel);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }

  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!rel.endsWith('/')) { res.writeHead(301, { Location: rel + '/' }); return res.end(); }
    file = path.join(file, 'index.html');
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('No encontrado'); }
    if (rel.endsWith('/js/api-config.js')) {
      data = Buffer.from(data.toString('utf8').replace(/const API_BASE_URL = [^;]+;/, "const API_BASE_URL = window.location.origin;"));
    } else if (rel.endsWith('/js/herramientas-api-config.js')) {
      data = Buffer.from("window.HERRAMIENTAS_API_BASE_URL = window.location.origin + '/api/herramientas';\n" + data.toString('utf8'));
    } else if (rel.endsWith('/js/deposito-api-config.js')) {
      data = Buffer.from(
        "window.DEPOSITO_API_BASE_URL = window.location.origin + '/api/deposito';\n" +
        `window.DEPOSITO_READ_ONLY = ${DEPOSITO_READ_ONLY};\n` +
        data.toString('utf8')
      );
    } else if (rel.endsWith('/js/rrhh-config.js')) {
      data = Buffer.from("window.RRHH_API_BASE_URL = window.location.origin + '/rrhh';\n");
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, HOST, () => console.log(`Frontend Dev en http://${HOST}:${PORT}; proxy API -> ${API_TARGET}`));
