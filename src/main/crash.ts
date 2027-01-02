import { VERSION } from '../config/version.ts';

/** Ruido del navegador que no rompe nada: el audio sin permiso, una carga cancelada o un aviso de medidas. */
const HARMLESS = /ResizeObserver|NotAllowedError|AbortError|play\(\) request/;
const seen = new Set<string>();

/** Lo que se copia para contar el fallo. No lleva nombres ni la partida. */
export function crashReport(error: unknown, screen: string, device: string): string {
  const e = error instanceof Error ? error : null;
  return [`Dorsal v${VERSION}`, `Pantalla: ${screen}`, `Equipo: ${device}`, `${e?.name ?? 'Error'}: ${e?.message ?? String(error)}`, ...(e?.stack ?? '').split('\n').slice(1, 7).map((l) => l.trim())].join('\n');
}
/** Un fallo nuevo sí; el mismo otra vez, o ruido del navegador, no. */
export function worthTelling(error: unknown): boolean {
  const key = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  if (HARMLESS.test(key) || seen.has(key)) return false;
  seen.add(key);
  return true;
}

function button(text: string, tone: string, act: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = `btn ${tone}`; b.textContent = text; b.onclick = act;
  return b;
}
function tell(report: string): void {
  if (document.getElementById('crash')) return;
  const box = document.createElement('div');
  box.id = 'crash'; box.className = 'menus modal';
  const panel = document.createElement('section');
  panel.className = 'panel'; panel.setAttribute('role', 'alertdialog'); panel.setAttribute('aria-label', 'Algo falló');
  const head = document.createElement('h2'); head.textContent = 'Algo falló';
  const text = document.createElement('p'); text.textContent = 'Tu carrera se guarda sola después de cada paso. Puedes seguir, o volver a abrir el juego donde lo último guardado.';
  const copy = button('Copiar el fallo', '', () => {
    navigator.clipboard?.writeText(report).then(() => { copy.textContent = 'Copiado'; }, () => { detail.open = true; });
    if (!navigator.clipboard) detail.open = true;
  });
  const detail = document.createElement('details');
  const more = document.createElement('summary'); more.textContent = 'Ver el detalle';
  const pre = document.createElement('pre'); pre.textContent = report;
  detail.append(more, pre);
  const row = document.createElement('div'); row.className = 'actions';
  row.append(button('Reabrir el juego', 'go', () => location.reload()), button('Seguir', '', () => box.remove()), copy);
  panel.append(head, text, row, detail);
  box.append(panel);
  document.body.append(box);
}
/** Si algo se rompe, se dice: antes la pantalla se quedaba quieta sin más. */
export function watchCrashes(screen: () => string): void {
  const caught = (error: unknown): void => { if (worthTelling(error)) tell(crashReport(error, screen(), navigator.userAgent)); };
  window.addEventListener('error', (e) => caught(e.error ?? e.message));
  window.addEventListener('unhandledrejection', (e) => caught(e.reason));
}
