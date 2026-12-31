import { nativeApp } from './browser.ts';

export type LinkEvent = 'direccion' | 'partida' | 'unidos' | 'texto' | 'cortado' | 'fallo';
/** Conexión con otro teléfono de la misma wifi. Solo la ofrece la app: un navegador no puede abrirla. */
export const canLink = (): boolean => typeof nativeApp?.netHost === 'function';
export const link = {
  listen(on: (kind: LinkEvent, text: string) => void): void { (globalThis as { ballsznNet?: typeof on }).ballsznNet = on; },
  host(name: string): void { nativeApp?.netHost?.(name); },
  search(): void { nativeApp?.netSearch?.(); },
  join(address: string): void { nativeApp?.netJoin?.(address); },
  send(text: string): void { nativeApp?.netSend?.(text); },
  close(): void { nativeApp?.netClose?.(); },
};
