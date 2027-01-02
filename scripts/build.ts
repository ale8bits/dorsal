/** Empaqueta todo en un solo HTML que se abre con doble clic: jugable/index.html */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { iconSvg } from '../src/ui/logo.ts';

const root = new URL('../', import.meta.url);
const out = await build({ entryPoints: ['src/main/index.ts'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', absWorkingDir: process.cwd() });
const css = ['style', 'menu', 'dt', 'match', 'spend', 'board'].map((f) => readFileSync(new URL(`src/ui/${f}.css`, root), 'utf8')).join('\n');
const js = out.outputFiles[0]!.text.replaceAll('</script', '<\\/script');
const icon = `data:image/svg+xml,${encodeURIComponent(iconSvg()).replaceAll("'", '%27')}`;
const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0b1512"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Dorsal"><title>Dorsal</title><link rel="icon" href="${icon}"><style>${css}</style></head>
<body><div id="app"></div><script>${js}</script></body></html>
`;
mkdirSync(new URL('jugable/', root), { recursive: true });
writeFileSync(new URL('jugable/index.html', root), html);
console.log(`jugable/index.html · ${(html.length / 1024).toFixed(0)} KB`);
