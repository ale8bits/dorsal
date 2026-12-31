/** Empaqueta todo en un solo HTML que se abre con doble clic: jugable/index.html */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
const out = await build({ entryPoints: ['src/main/index.ts'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', absWorkingDir: process.cwd() });
const css = ['style', 'menu'].map((f) => readFileSync(new URL(`src/ui/${f}.css`, root), 'utf8')).join('\n');
const js = out.outputFiles[0]!.text.replaceAll('</script', '<\\/script');
const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='18 18 72 72'%3E%3Crect x='18' y='18' width='72' height='72' rx='16' fill='%230b1512'/%3E%3Cpath d='M54.0,28.0L29.27,45.97L38.72,75.03L69.28,75.03L78.73,45.97z' fill='%23c8f04b' stroke='%23c8f04b' stroke-width='4' stroke-linejoin='round'/%3E%3Cpath d='M34,76L54,52L62,60L82,34' fill='none' stroke='%230b1512' stroke-width='6.5'/%3E%3C/svg%3E";
const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0b1512"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Dorsal"><title>Dorsal</title><link rel="icon" href="${icon}"><style>${css}</style></head>
<body><div id="app"></div><script>${js}</script></body></html>
`;
mkdirSync(new URL('jugable/', root), { recursive: true });
writeFileSync(new URL('jugable/index.html', root), html);
console.log(`jugable/index.html · ${(html.length / 1024).toFixed(0)} KB`);
