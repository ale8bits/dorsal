/** Sirve el juego en tu wifi para abrirlo desde el celular. Solo enseña jugable/index.html. Se cierra con Ctrl+C. */
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';

const file = new URL('../jugable/index.html', import.meta.url);
const port = Number(process.argv[2] ?? 8123);
createServer((req, res) => {
  if (req.method !== 'GET' || (req.url !== '/' && req.url !== '/index.html')) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' }).end(readFileSync(file));
}).listen(port, () => {
  const urls = Object.values(networkInterfaces()).flat().filter((n) => n && n.family === 'IPv4' && !n.internal).map((n) => `http://${n!.address}:${port}`);
  console.log(`\n  Dorsal en el celular\n\n  1. Conecta el celular al mismo wifi que esta PC.\n  2. Abre en su navegador:\n\n${urls.map((u) => `       ${u}`).join('\n')}\n\n  Si hay varias, prueba la que empieza por 192.168.\n  Deja esta ventana abierta mientras juegas.\n`);
});
