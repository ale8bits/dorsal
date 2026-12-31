import { CRESTS, FLAGS } from '../app/crests.ts';

const HUE: Record<string, string> = { w: '#ffffff', k: '#15161c', r: '#d5202b', b: '#1f4fa1', n: '#0b2350', y: '#ffd400', g: '#00793d', m: '#a50044', s: '#6cb4e4', o: '#ff6a13', p: '#5b2c83', G: '#d9a520', c: '#7a1f3a', e: '#9aa3b5', l: '#f5b5c8' };
const hue = (c: string | undefined): string => (c ? HUE[c] ?? c : '#ffffff');
/** Siluetas en una caja de 50 × 58. */
const SHAPE: Record<string, string> = {
  s: 'M3 4H47V31C47 44 36 52 25 56C14 52 3 44 3 31Z', r: 'M25 5A24 24 0 0 1 25 53A24 24 0 0 1 25 5Z', o: 'M25 3C38 3 44 14 44 29S38 55 25 55S6 44 6 29S12 3 25 3Z', p: 'M4 4H46V34L25 56L4 34Z',
  q: 'M3 7C10 8 14 6 17 3C21 5 29 5 33 3C36 6 40 8 47 7V38C47 48 34 51 25 56C16 51 3 48 3 38Z', d: 'M25 2L48 29L25 56L2 29Z', t: 'M2 8C16 4 34 4 48 8L25 56Z', h: 'M25 55C6 42 2 32 2 20C2 4 20 2 25 14C30 2 48 4 48 20C48 32 44 42 25 55Z',
};
/** Figuras en una caja de 24 × 24, sin copiar ningún escudo: lo justo para que se reconozca. */
const FIGURE: Record<string, string> = {
  star: 'M12 1l3.2 7.3l8 .8l-6 5.3l1.8 7.8L12 18l-7 4.2l1.8-7.8l-6-5.3l8-.8z', sun: 'M12 6a6 6 0 1 0 .1 0zM11 0h2v5h-2zM11 19h2v5h-2zM0 11h5v2H0zM19 11h5v2h-5zM3 4.5L4.5 3l3 3L6 7.5zM16.5 18l1.5-1.5l3 3l-1.5 1.5zM3 19.5l3-3L7.5 18l-3 3zM16.5 6l3-3L21 4.5l-3 3z',
  ball: 'M12 0a12 12 0 1 0 .1 0zM12 6l5.5 4l-2 6.5h-7l-2-6.5zM12 2v3.5M3 9l3 1M21 9l-3 1M7 20l1.5-3M17 20l-1.5-3', lion: 'M8 1l3-1l4 2l1 4l-3 1l1 2l5-3l3 2l-2 1l-4 3l1 3l4 1l1 5l-3 2l0-4l-4-1l-3 2l2 4h-5l1-5l-3-4l-5 2l-1-2l4-3l-4-2l1-2l5 1l1-3l-2-1l1-2z',
  eagle: 'M12 4l1.5-3l2 1l-.8 3.5L24 2l-3.5 8l1 1.5l-5 1.5l-2 3l1 5l-3.5-2.5l-3.5 2.5l1-5l-2-3l-5-1.5l1-1.5L0 2l9.3 3.5z', cock: 'M7 1l2 2l0 2l2 4l5 0l4-6l3 3l-1 7l-5 6l-3 1v3h2v1h-5v-5l-4-1l-4-6l1-4l-3-1l3-1z', liver: 'M9 1h4l2 3l-1 2l2 2l6-4l-1 6l-4 5l-3 2l1 5h2v2H9v-2h3l-1-5l-4-2l-5-8l5 2l3-3l-2-2l-3-1z',
  ship: 'M2 16h20l-4 6H6zM11 1h1.5v14H11zM13.5 3l7 11h-7zM10 4L4 14h6z', cannon: 'M1 9l17-4l1.5 5l-17 4zM8 12a5 5 0 1 0 .1 0zM17 4h5v7h-4z', tower: 'M4 23V9H2V2h4v3h3V2h6v3h3V2h4v7h-2v14h-5v-6a3 3 0 0 0-6 0v6z', church: 'M4 23V10h3V5l2-4l2 4v5h9v13h-5v-5h-4v5z',
  tree: 'M12 0l6 7h-3l6 7h-7v9h-4v-9H3l6-7H6z', anchor: 'M12 0a3.5 3.5 0 0 1 1.5 6.5V9H18v3h-4.5v8c3 0 5-2 6-4l-2-1l6-4v7l-2-1c-2 4-6 6-9.5 6s-7.5-2-9.5-6l-2 1v-7l6 4l-2 1c1 2 3 4 6 4v-8H6V9h4.5V6.5A3.5 3.5 0 0 1 12 0z',
  wolf: 'M2 1l6 4h8l6-4l-1 10l-5 5l-2 7h-4l-2-7l-5-5zM7 10l3 2v-2zM17 10l-3 2v-2z', puma: 'M4 2l5 3h6l5-3l1 9l-3 6l-4 5h-4l-4-5l-3-6zM7 9l4 3l-4-.5zM17 9l-4 3l4-.5zM9 16h6l-3 3z', tigerh: 'M4 2l5 3h6l5-3l1 9l-3 6l-4 5h-4l-4-5l-3-6z', dog: 'M4 3l5 1l3 3l8 2l3 4l-4 2h-5l-1 8H6l0-11l-4-3z',
  bear: 'M8 1l3 2l5 0l4 5l-1 14h-4l0-6l-4 1l-1 5H7V12L4 9z', horse: 'M9 0l3 2l5 3l5 7l-1 3l-3 1l-5-3l3 10H5C5 14 5 6 9 0z', bull: 'M1 5c4 3 7 2 10 3l6-2l5 3l2 5l-4 1l-2 6h-2l-1-5l-6 1l-2 5H5l0-7L1 9z', bull2: 'M1 1c0 5 3 6 6 6h10c3 0 6-1 6-6c2 7-1 10-5 11l-2 6l-2 5h-4l-2-5l-2-6C2 11-1 8 1 1z',
  trident: 'M11 24V14H8c-4 0-5-4-5-10l3 3v3c0 2 1 2 2 2h3V4l1-4l1 4v8h3c1 0 2 0 2-2V7l3-3c0 6-1 10-5 10h-3v10z', devil: 'M4 0c0 4 3 5 5 5h6c2 0 5-1 5-5c2 6 0 8-2 9l0 5l-4 6l-2 4l-2-4l-4-6l0-5C4 8 2 6 4 0zM8 10l3 2v-2zM16 10l-3 2v-2z',
  hammers: 'M3 1h8v5L9 8l12 13l-2.5 2.5L6 10L3 9zM21 1h-8v5l2 2L3 21l2.5 2.5L18 10l3-1z', bat: 'M12 8l1-3l1.5 2L24 4l-3 5l1 6l-5-2l-2 3l-3 6l-3-6l-2-3l-5 2l1-6l-3-5l9.5 3L11 5z', fleur: 'M12 0c4 5 4 8 1.5 13c2-6 9-6 9 0c0 3-4 4-6 1.5L14.5 16h3v2.5h-4L15 24H9l1.5-5.5h-4V16h3l-2-1.5c-2 2.5-6 1.5-6-1.5c0-6 7-6 9 0C8 8 8 5 12 0z',
  crescent: 'M17 1A11.5 11.5 0 1 0 17 23A9.5 12 0 0 1 17 1z', clover: 'M12 11c-7-1-8-9-3-10c2 0 3 1 3 3c0-2 1-3 3-3c5 1 4 9-3 10zM11 12c-1 7-9 8-10 3c0-2 1-3 3-3c-2 0-3-1-3-3c1-5 9-4 10 3zM13 12c1-7 9-8 10-3c0 2-1 3-3 3c2 0 3 1 3 3c-1 5-9 4-10-3zM12 13c5 1 6 7 4 9l-2 2c0-4-1-7-2-11z', heart: 'M12 22C3 15 1 11 1 7c0-7 9-7 11-1c2-6 11-6 11 1c0 4-2 8-11 15z',
  cross: 'M9 0h6v9h9v6h-9v9H9v-9H0V9h9z', rose: 'M12 1l3 5l6-1l-1 6l4 4l-6 2l-2 6l-4-4l-5 3l0-6l-6-3l5-4l-1-6l5 2z', face: 'M8 2l8-1l5 5l-1 6l2 4l-3 1l0 4l-5 0l-1 3H5l1-6l-3-5l1-7z', flag: 'M4 0h2v24H4zM7 1l14 3l-6 4l6 4L7 13z', flag2: 'M3 0h2v24H3zM6 2h17v13H6z', lozenge: 'M12 0l6 6l-6 6l-6-6zM0 12l6-6l6 6l-6 6zM12 12l6-6l6 6l-6 6zM6 18l6-6l6 6l-6 6z', antler: 'M1 4c4 6 7 8 11 8s7-2 11-8l0 3c-3 7-7 9-11 9S4 14 1 7zM5 0l2 1l0 9l-2-2zM19 0l-2 1l0 9l2-2z',
  griffin: 'M7 0l5 2l1 4l9-3l-3 8l-5 3l1 9h-4l-1-7l-3 7H3l3-11l-4-4l4-1l1-3l-4 0z', gull: 'M0 7c5-4 9-1 12 4l12-8l-5 10l-7 5l-6 1l-4 4l1-6z', bird: 'M3 6l4-4l4 1l2 4l8 8l3 7l-7-4l-4 1l-1 4h-2l0-4c-4-2-6-6-5-11z', eiffel: 'M12 0l1.5 8L16 16l5 8h-5l-2-5h-4l-2 5H3l5-8l2.5-8z', dragon: 'M1 9l6-6l3 2l4-5l6 5l-4 1l7 7l-3 0l2 6l-6-3l-3 5l-3-5l-5 5l1-6l-3 1l3-6z', knight: 'M8 0h6l3 5v6l5 4l-2 9H4L2 15l5-4V5z', indian: 'M4 1l5 4l2-5l2 5l5-3l-1 6l3 4l-2 4l0 4h-5l-1 4H5l1-6L3 12l2-4z',
  heron: 'M4 1l6 1l2 5l-3 4l7 5l1 5l-4-2l-1 5h-2l0-6l-6-4l0-5l4-4z', heron2: 'M20 1l-6 1l-2 5l3 4l-7 5l-1 5l4-2l1 5h2l0-6l6-4l0-5l-4-4z', quasar: 'M12 0l2 10l10 2l-10 2l-2 10l-2-10l-10-2l10-2z', needle: 'M11 0h2l0 6l6 2l-5 2l3 14h-3l-2-9l-2 9H7l3-14L5 8l6-2z', axe: 'M10 0h3v24h-3zM14 2c5 0 8 3 9 7l-9 2zM9 2c-5 0-8 3-9 7l9 2z', leaf: 'M12 0c6 6 6 12 1 18v6h-2v-6C6 12 6 6 12 0z', deer: 'M4 0l3 5l3-4l0 6h4l0-6l3 4l3-5l0 6l-4 4l-1 7l-3 7l-3-7l-1-7l-4-4z', lamb: 'M3 6l5-3l3 3h9l3 4l-2 5l0 8h-2l-1-6H9l-1 6H6V12l-5-3z', harp: 'M5 1l14 4c-6 3-8 9-8 17l-6 1zM8 5v14l1-10z', halo: 'M12 8c8 0 11 2 11 4s-3 4-11 4s-11-2-11-4s3-4 11-4zM12 10c-6 0-8 1-8 2s2 2 8 2s8-1 8-2s-2-2-8-2z', globe: 'M12 0a12 12 0 1 0 .1 0zM12 2v20M2 12h20M5 5c4 3 10 3 14 0M5 19c4-3 10-3 14 0', wave: 'M0 12a12 12 0 0 0 24 0c0 5-9 6-12 0S0 7 0 12z', sword: 'M0 10h19v-3h2v3h3v2h-3v3h-2v-3H0z',
};
const LINED = new Set(['ball', 'globe']);
const rect = (x: number, y: number, w: number, h: number, c: string): string => `<rect x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" width="${+w.toFixed(2)}" height="${+h.toFixed(2)}" fill="${hue(c)}"/>`;
const stripes = (n: number, colors: string[], from = 0): string => Array.from({ length: n }, (_, i) => rect(3 + i * (44 / n) - (i ? 0 : 3), from, 44 / n + (i === 0 || i === n - 1 ? 3.2 : 0.2), 60 - from, colors[i % colors.length]!)).join('');
const text = (t: string, c: string, size: number, y: number, wide: number): string => (size ? `<text x="25" y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${hue(c)}" font-family="Arial Black,Roboto,Arial,sans-serif"${t.length > 2 ? ` textLength="${Math.min(wide, t.length * size * 0.72).toFixed(1)}" lengthAdjust="spacingAndGlyphs"` : ''}>${t}</text>` : '');
const poly = (d: string, c: string): string => `<path d="${d}" fill="${hue(c)}"/>`;

function layer(kind: string, args: string[], at: string | undefined, wide: number): string {
  const [a = 'w', b = 'w'] = args;
  const n = Number(/\d+$/.exec(kind)?.[0] ?? 0);
  if (/^v\d+$/.test(kind)) return at === 'in' ? `<svg x="9" y="13" width="32" height="32" viewBox="3 0 44 60" preserveAspectRatio="none">${stripes(n, args)}</svg>` : stripes(n, args, Number(at ?? 0));
  if (/^h\d+$/.test(kind)) return Array.from({ length: n }, (_, i) => rect(0, 4 + i * (52 / n) - (i ? 0 : 4), 50, 52 / n + 4.2, args[i % args.length]!)).join('');
  switch (kind) {
    case 'f': return rect(0, 0, 50, 60, a);
    case 'v7x': return rect(11, 0, 5, 60, b) + rect(20, 0, 5, 60, b) + rect(25, 33, 25, 5, a) + rect(32, 0, 5, 60, a);
    case 'half': return at === 'in' ? rect(9, 20, 16, 26, a) + rect(25, 20, 16, 26, b) : rect(0, 0, 25, 60, a) + rect(25, 0, 25, 60, b);
    case 'half2': return rect(0, 0, 25, 27, a) + rect(25, 0, 25, 27, b);
    case 'cross2': return rect(0, 13, 25, 4, a) + rect(11, 0, 4, 27, a) + [28, 34, 40].map((x) => rect(x, 0, 3, 27, a)).join('');
    case 'quart': return rect(0, 0, 25, 29, a) + rect(25, 0, 25, 29, b) + rect(0, 29, 25, 31, b) + rect(25, 29, 25, 31, a);
    case 'sash': return poly('M0 44L42 0H56L8 58L0 58Z', a);
    case 'sashl': return poly('M50 44L8 0H-6L42 58L50 58Z', a);
    case 'sashl2': return poly('M0 0H50V60H0Z', a) + poly('M0 60L50 0V60Z', b);
    case 'sashes': return [0, 14, 28].map((y) => poly(`M0 ${y + 10}L50 ${y + 26}V${y + 34}L0 ${y + 18}Z`, a)).join('');
    case 'chief': return rect(0, 0, 50, 19, a);
    case 'base': return rect(0, 40, 50, 20, a);
    case 'band': return rect(0, Number(args[1]), 50, Number(args[2]), a);
    case 'pale': return rect(Number(args[1]) - (Number(args[2]) > 20 ? 0 : Number(args[2]) / 2), 0, Number(args[2]), 60, a);
    case 'cross': return rect(20.5, 0, 9, 60, a) + rect(0, 24, 50, 9, a);
    case 'plus': return rect(20, 15, 10, 28, a) + rect(11, 24, 28, 10, a);
    case 'nordic': return rect(13, 0, 9, 60, a) + rect(0, 24, 50, 9, a);
    case 'nordic2': return rect(15.5, 0, 4, 60, a) + rect(0, 26.5, 50, 4, a);
    case 'saltire': return poly('M0 0H9L50 50V58H42L0 8ZM50 0H41L0 50V58H8L50 8Z', a);
    case 'corner': return rect(0, 0, 25, 29, a);
    case 'plusc': return rect(11, 0, 4, 29, a) + rect(0, 13, 25, 4, a);
    case 'wedge': return poly('M0 0L27 29L0 58Z', a);
    case 'chev': return poly('M0 8L25 34L50 8V22L25 48L0 22Z', a);
    case 'tri': return poly('M0 0H30L0 30Z', a) + poly('M0 0H36V25H3Z', a);
    case 'tri2': return poly('M10 4H40L25 32Z', a);
    case 'check': return Array.from({ length: 30 }, (_, i) => rect((i % 5) * 10, Math.floor(i / 5) * 10, 10.2, 10.2, (i + Math.floor(i / 5) * 0) % 2 ? b : a)).join('');
    case 'check2': return Array.from({ length: 16 }, (_, i) => rect(15 + (i % 4) * 5, 18 + Math.floor(i / 4) * 5.5, 5.1, 5.6, (i + Math.floor(i / 4)) % 2 ? b : a)).join('');
    case 'plate': return rect(7, Number(at ?? 22) - (at ? 6 : 0), 36, at ? 16 : 17, a);
    case 'ring': return `<path data-shape="" fill="none" stroke="${hue(a)}" stroke-width="11"/>`;
    case 'ring2': return `<circle cx="25" cy="29" r="17.5" fill="none" stroke="${hue(a)}" stroke-width="1.6"/>`;
    case 'disk': return `<circle cx="25" cy="29" r="${args[1]}" fill="${hue(a)}"/>`;
    case 'dia': return poly('M25 9L43 29L25 49L7 29Z', a);
    case 'dia2': return poly('M25 13L39 29L25 45L11 29Z', a);
    case 'T': return text(a, b, Number(args[2]), Number(args[3]), wide);
    case 'E': {
      const [size, x, y] = args.slice(2).map(Number) as [number, number, number];
      const place = `transform="translate(${x - size / 2} ${y - size / 2}) scale(${(size / 24).toFixed(3)})"`;
      return LINED.has(a) ? `<g ${place}><circle cx="12" cy="12" r="12" fill="${b === 'k' || b === 'n' || b === 'b' || b === 'c' ? '#fff' : hue(b)}"/><path d="${FIGURE[a]}" fill="${a === 'globe' ? 'none' : b === 'w' || b === 'y' || b === 'G' ? '#15161c55' : hue(b)}" fill-rule="evenodd" stroke="${b === 'w' || b === 'y' || b === 'G' ? '#15161c' : hue(b)}" stroke-width="1.7"/></g>` : `<path ${place} d="${FIGURE[a]}" fill="${hue(b)}" fill-rule="evenodd"/>`;
    }
    default: return '';
  }
}

const SPECS = new Map<string, string>([
  ...CRESTS.trim().split('\n').map((l): [string, string] => { const i = l.indexOf(':'); return [l.slice(0, i), l.slice(i + 2)]; }),
  ...FLAGS.trim().split(/\n|\|/).map((l): [string, string] => { const i = l.indexOf(':'); return [`nat-${l.slice(0, i)}`, `s ${l.slice(i + 2)}`]; }),
]);
export const badgeIds = (): string[] => [...SPECS.keys()];
const drawn = new Map<string, string>();

/** Interior del escudo de un club con diseño propio, o null. `clip` tiene que ser único por tamaño. */
export function badge(id: string, clip: string): string | null {
  const key = id.replace(/-filial$/, '');
  const spec = SPECS.get(key);
  if (!spec) return null;
  let art = drawn.get(key);
  if (!art) {
    const [shape, ...rest] = spec.split(' ');
    const d = SHAPE[shape!]!;
    const parts = rest.join(' ').split(/ (?=[a-zA-Z0-9]+:)/).map((t) => { const i = t.indexOf(':'); const [body, at] = t.slice(i + 1).split('@') as [string, string | undefined]; return { kind: t.slice(0, i), args: body.split(','), at }; });
    const top = parts.find((x) => x.kind === 'crown' || x.kind === 'star');
    const inside = parts.filter((x) => x !== top).map((x) => layer(x.kind, x.args, x.at, shape === 'r' || shape === 'd' ? 30 : 36)).join('').replaceAll('data-shape=""', `d="${d}"`);
    const body = `<g clip-path="url(#CLIP)">${inside}</g><path d="${d}" fill="none" stroke="#0b0d16" stroke-width="2.6"/>`;
    const hat = !top ? '' : top.kind === 'crown' ? `<path d="M14 12L11 2L18 6L25 0L32 6L39 2L36 12Z" fill="${hue(top.args[0])}" stroke="#0b0d16" stroke-width="1.6" stroke-linejoin="round"/>`
      : Array.from({ length: Number(top.args[1]) }, (_, i) => `<path transform="translate(${20 + (i - (Number(top.args[1]) - 1) / 2) * 11} 0) scale(.42)" d="${FIGURE.star}" fill="${hue(top.args[0])}"/>`).join('');
    art = `<defs><clipPath id="CLIP"><path d="${d}"/></clipPath></defs>${top ? `<g transform="translate(3.2 9) scale(.87)">${body}</g>${hat}` : body}`;
    drawn.set(key, art);
  }
  return art.replaceAll('CLIP', clip);
}
