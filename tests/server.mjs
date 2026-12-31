// Kleiner Dateiserver für die Browsertests, ohne Abhängigkeiten. Aufruf: node tests/server.mjs [Port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = fileURLToPath(new URL('..', import.meta.url)), PORT = Number(process.argv[2] ?? 8137);
const ART = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };

createServer(async (q, a) => {
  const weg = decodeURIComponent(new URL(q.url, 'http://x').pathname), datei = normalize(join(WURZEL, weg.endsWith('/') ? weg + 'index.html' : weg));
  if (!datei.startsWith(WURZEL.endsWith(sep) ? WURZEL : WURZEL + sep)) { a.writeHead(403).end(); return; }
  try { const d = await readFile(datei); a.writeHead(200, { 'content-type': ART[extname(datei)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(d); } catch { a.writeHead(404).end(); }
}).listen(PORT, '127.0.0.1');
