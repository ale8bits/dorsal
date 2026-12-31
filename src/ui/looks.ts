import { BEARD_NAMES, BUILD_NAMES, EXTRA_NAMES, HAIR_NAMES, HAIRS, SKINS } from '../app/looks.ts';
import type { Appearance } from '../types/index.ts';

/** El vestidor: piel, peinado, tinte, barba, complexión y accesorio. Lo usan el jugador y el entrenador. */
export function wardrobe(look: Appearance): string {
  const dots = (cmd: string, list: readonly string[], on: number) => list.map((c, i) => `<button class="dot ${i === on ? 'on' : ''}" style="background:${c}" data-cmd="${cmd}" data-arg="${i}" aria-label="Opción ${i + 1}"></button>`).join('');
  const turn = (label: string, key: keyof Appearance, names: readonly string[]) => `<div class="look"><span>${label}</span><button class="chip step" data-cmd="look" data-arg="${key}|-1" aria-label="${label}: anterior">‹</button><b class="which">${names[(look[key] ?? 0) as number]}</b><button class="chip step" data-cmd="look" data-arg="${key}|1" aria-label="${label}: siguiente">›</button></div>`;
  return `<div class="look"><span>Piel</span>${dots('skin', SKINS, look.skin)}</div>
    ${turn('Peinado', 'hair', HAIR_NAMES)}
    <div class="look"><span>Tinte</span>${dots('haircolor', HAIRS, look.hairColor)}</div>
    ${turn('Barba', 'beard', BEARD_NAMES)}${turn('Cuerpo', 'build', BUILD_NAMES)}${turn('Detalle', 'extra', EXTRA_NAMES)}
    <button class="chip" data-cmd="look" data-arg="azar|0">Sorpréndeme</button>`;
}
/** Pasa al siguiente (o al anterior) sin salirse de la lista. */
export function turnLook(look: Appearance, arg: string, dice: () => number): void {
  const size = { hair: HAIR_NAMES.length, beard: BEARD_NAMES.length, build: BUILD_NAMES.length, extra: EXTRA_NAMES.length } as const;
  const [key, by] = arg.split('|') as [keyof typeof size | 'azar', string];
  const any = (n: number): number => Math.floor(dice() * n);
  if (key === 'azar') Object.assign(look, { skin: any(SKINS.length), hairColor: any(dice() < 0.8 ? 6 : HAIRS.length), hair: any(size.hair), beard: any(size.beard), build: any(size.build), extra: dice() < 0.5 ? 0 : any(size.extra) });
  else look[key] = ((look[key] ?? 0) + Number(by) + size[key]) % size[key];
}
