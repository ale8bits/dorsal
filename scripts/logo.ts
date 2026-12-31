/** Dibuja el icono de Android a partir del mismo logo que la portada. Lo llama `scripts/apk.ts`. */
import { writeFileSync } from 'node:fs';
import { PLAYER, RAYS, type Shape } from '../src/ui/logo.ts';

const vector = (list: Shape[]): string => `<?xml version="1.0" encoding="utf-8"?>
<!-- Generado por scripts/logo.ts: no editar a mano. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
${list.map((s) => `  <path android:pathData="${s.d}"${s.fill ? ` android:fillColor="${s.fill}" android:fillType="evenOdd"` : ''}${s.stroke ? ` android:strokeColor="${s.stroke}" android:strokeWidth="${s.width}" android:strokeLineJoin="round"` : ''}${s.alpha ? ` android:fillAlpha="${s.alpha}"` : ''} />`).join('\n')}
</vector>
`;
export function drawIcon(): void {
  const dir = new URL('../android/res/drawable/', import.meta.url);
  writeFileSync(new URL('fondo.xml', dir), vector(RAYS));
  writeFileSync(new URL('pelota.xml', dir), vector(PLAYER));
}
