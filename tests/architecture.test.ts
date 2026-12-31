import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { test } from 'node:test';

const SRC = resolve(import.meta.dirname, '../src');
/** Quién puede importar a quién. Una carpeta nueva sin fila aquí hace fallar el test. */
const ALLOWED: Record<string, string[]> = {
  types: [],
  config: ['types'],
  data: ['types', 'config'],
  engine: ['types', 'config'],
  persistence: ['types', 'config', 'engine'],
  platform: ['types', 'config'],
  app: ['types', 'config', 'data', 'engine', 'persistence'],
  render: ['types', 'config'],
  ui: ['types', 'app'],
  main: ['types', 'config', 'app', 'platform', 'render', 'ui'],
};
/** Capas que deben correr igual en Node, en un worker o en el navegador, y ser deterministas. */
const PURE = ['types', 'config', 'data', 'engine', 'persistence'];
const FORBIDDEN = /\b(document|window|localStorage|sessionStorage|navigator|globalThis|requestAnimationFrame|setTimeout|setInterval|performance|fetch)\b|\bMath\.random\b|\bDate\b/;

const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.ts')).map((f) => join(SRC, f));
const layerOf = (file: string) => relative(SRC, file).split(sep)[0]!;
const stripComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');

test('las capas puras no tocan el navegador, el reloj ni el azar global', () => {
  for (const file of files.filter((f) => PURE.includes(layerOf(f)))) {
    const hit = FORBIDDEN.exec(stripComments(readFileSync(file, 'utf8')));
    assert.equal(hit, null, `${relative(SRC, file)} usa ${hit?.[0]}`);
  }
});

test('cada capa solo importa las que tiene permitidas, y nada de npm', () => {
  for (const file of files) {
    const layer = layerOf(file);
    assert.ok(ALLOWED[layer], `Capa sin declarar: ${layer}`);
    const code = stripComments(readFileSync(file, 'utf8'));
    for (const [, target] of code.matchAll(/(?:\bfrom\s+|^\s*import\s+|\bimport\(\s*)['"]([^'"]+)['"]/gm)) {
      assert.ok(target!.startsWith('.'), `${relative(SRC, file)} importa el paquete ${target}`);
      const other = layerOf(resolve(dirname(file), target!));
      assert.ok(other === layer || ALLOWED[layer].includes(other), `${relative(SRC, file)} no puede importar ${other}`);
    }
  }
});

test('ningún archivo se convierte en monolito (máx. 400 líneas)', () => {
  for (const file of files) {
    const lines = readFileSync(file, 'utf8').split('\n').length;
    assert.ok(lines <= 400, `${relative(SRC, file)} tiene ${lines} líneas`);
  }
});
