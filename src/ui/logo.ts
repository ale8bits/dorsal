/**
 * El logo: tu futbolista de espaldas, con el dorsal, y el nombre con un balón por «O».
 * Todo son trazados, sin letra del sistema: se ve igual en la PC, en el celular y en el icono de Android (`scripts/logo.ts`).
 */
export interface Shape { d: string; fill?: string; stroke?: string; width?: number; alpha?: number }
const INK = '#0a0c1c';
const box = (x: number, y: number, w: number, h: number): string => `M${x},${y}h${w}v${h}h${-w}z`;
const circle = (x: number, y: number, r: number): string => `M${x - r},${y}a${r},${r} 0 1,0 ${r * 2},0a${r},${r} 0 1,0 ${-r * 2},0z`;
const at = (cx: number, cy: number, r: number, deg: number): string => `${(cx + r * Math.sin(deg * Math.PI / 180)).toFixed(2)},${(cy - r * Math.cos(deg * Math.PI / 180)).toFixed(2)}`;

/** Balón clásico: un gajo en el centro y cinco asomando por el borde. */
export function ball(x: number, y: number, r: number, line: number): Shape[] {
  const five = [0, 72, 144, 216, 288];
  return [
    { d: circle(x, y, r), fill: '#ffffff', stroke: INK, width: line * 2 },
    { d: `M${at(x, y, r, 95)}A${r},${r} 0 0,1 ${at(x, y, r, 215)}A${(r * 1.25).toFixed(2)},${(r * 1.25).toFixed(2)} 0 0,0 ${at(x, y, r, 95)}z`, fill: '#b9c6ea' },
    { d: `M${five.map((a) => at(x, y, r * 0.38, a)).join('L')}z`, fill: INK },
    { d: five.map((a) => `M${at(x, y, r * 0.38, a)}L${at(x, y, r * 0.72, a)}`).join(''), stroke: INK, width: r * 0.09 },
    { d: five.map((a) => `M${at(x, y, r * 0.68, a)}L${at(x, y, r * 0.8, a - 21)}L${at(x, y, r, a - 17)}A${r},${r} 0 0,1 ${at(x, y, r, a + 17)}L${at(x, y, r * 0.8, a + 21)}z`).join(''), fill: INK },
  ];
}

const BODY = 'M31,49L46,46H62L77,49L86,63L76,69L73,65V124H35V65L32,69L22,63z';
const ONE = 'M37,60L44,55H49V80H42V63L37,65z';
const ZERO = 'M56,55H67L71,59V76L67,80H56L52,76V59zM59,61V74H64V61z';
/** Medio cuerpo en una caja de 108; lo que se ve en un icono va de 18 a 90. */
export const PLAYER: Shape[] = [
  { d: BODY, fill: INK, stroke: INK, width: 6 }, { d: 'M40,24H68V47H40z', fill: INK, stroke: INK, width: 6 },
  { d: BODY, fill: '#f0432f' },
  { d: 'M54,46H62L77,49L86,63L76,69L73,65V124H66V52z', fill: '#c42a26' },
  { d: 'M31,49L36,48V66L35,65L32,69L22,63z', fill: '#ff6a4a' },
  { d: 'M22,63L32,69L34.5,64.5L24.6,58.9z', fill: '#ffd24a' }, { d: 'M86,63L76,69L73.5,64.5L83.4,58.9z', fill: '#ffb21f' },
  { d: 'M45,46H63L58,51H50z', fill: '#ffd24a' },
  { d: box(47, 40, 14, 8), fill: '#c98255' }, { d: box(40, 33, 28, 8), fill: '#e7a472' }, { d: box(42, 22, 24, 17), fill: '#4a2814' },
  { d: box(42, 22, 24, 5), fill: '#7a4522' }, { d: box(61, 27, 5, 12), fill: '#331a0c' }, { d: box(45, 39, 18, 3), fill: '#4a2814' },
  { d: ONE + ZERO, fill: INK, stroke: INK, width: 5 },
  { d: ONE + ZERO, fill: '#ffffff' },
  { d: 'M42,69H49V80H42zM52,69H59V74H64V69H71V76L67,80H56L52,76z', fill: '#ffd24a' },
  ...ball(76, 78, 9.5, 1.6),
];
/** Focos de estadio detrás del jugador. */
export const RAYS: Shape[] = [
  { d: box(0, 0, 108, 108), fill: '#2b2fb5' },
  { d: [8, 44, 80, 116, 152, 188, 224, 260, 296, 332].map((a) => `M54,52L${at(54, 52, 90, a)}L${at(54, 52, 90, a + 17)}z`).join(''), fill: '#5b48ea' },
  { d: 'M0,76H108V108H0z', fill: '#151a63', alpha: 0.75 },
  { d: 'M0,75H108V77.5H0z', fill: '#3be8c0' },
];
export const toSvg = (list: Shape[]): string => list.map((s) => `<path d="${s.d}" fill="${s.fill ?? 'none'}"${s.fill ? ' fill-rule="evenodd"' : ''}${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.width}" stroke-linejoin="round"` : ''}${s.alpha ? ` opacity="${s.alpha}"` : ''}/>`).join('');
/** Icono cuadrado, para la pestaña del navegador. */
export const iconSvg = (): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72"><clipPath id="i"><rect x="18" y="18" width="72" height="72" rx="15"/></clipPath><g clip-path="url(#i)">${toSvg([...RAYS, ...PLAYER])}</g></svg>`;

const LETTERS: [number, string][] = [
  [0, 'M0,0H20L31,9V31L20,40H0zM11,10V30H16L20,26V14L16,10z'], [79, 'M0,0H21L30,8V20L24,25L31,40H19L14,27H11V40H0zM11,9V18H17L19,16V11L17,9z'],
  [113, 'M8,0H29V10H13L11,12V14L13,16H22L30,23V32L22,40H1V30H17L19,28V27L17,25H8L0,18V8z'], [146, 'M9,0H22L32,40H20.5L19,33H12L10.5,40H-1zM15.5,11L13,25H18z'], [181, 'M0,0H11V30H27V40H0z'],
];
const letters = (paint: string): string => LETTERS.map(([x, d]) => `<path transform="translate(${x} 0)" d="${d}" fill-rule="evenodd" ${paint}/>`).join('');
const SHIELD = 'M14,30H94V72C94,90 74,100 54,107C34,100 14,90 14,72z';

/** Logo completo de la portada. */
export const logo = (): string => `<svg class="logo" viewBox="0 0 330 112" role="img" aria-label="Dorsal"><defs>
  <linearGradient id="lg-face" x1="0" y1="0" x2="0" y2="40" gradientUnits="userSpaceOnUse"><stop offset=".46" stop-color="#fff"/><stop offset=".5" stop-color="#ffd95e"/><stop offset="1" stop-color="#ff9a1f"/></linearGradient>
  <clipPath id="lg-shield"><path d="${SHIELD}M0,-10H108V32H0z"/></clipPath><clipPath id="lg-back"><path d="${SHIELD}"/></clipPath></defs>
  <g class="mark"><path d="${SHIELD}" fill="${INK}" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/><path d="${SHIELD}" fill="none" stroke="#ffc23a" stroke-width="7" stroke-linejoin="round"/>
    <g clip-path="url(#lg-back)">${toSvg(RAYS)}</g><g transform="translate(0 -12)"><g clip-path="url(#lg-shield)" transform="translate(0 12)"><g transform="translate(0 -13)">${toSvg(PLAYER)}</g></g></g></g>
  <g class="word" transform="translate(113 39) rotate(-3) skewX(-9)">
    <g transform="translate(0 7)">${letters(`fill="${INK}" stroke="${INK}" stroke-width="11" stroke-linejoin="round"`)}<circle cx="55" cy="20" r="25.5" fill="${INK}"/></g>${letters(`fill="${INK}" stroke="${INK}" stroke-width="11" stroke-linejoin="round"`)}<circle cx="55" cy="20" r="25.5" fill="${INK}"/>
    <g transform="translate(0 6)">${letters('fill="#5b48ea" stroke="#5b48ea" stroke-width="3" stroke-linejoin="round"')}<circle cx="55" cy="20" r="21.5" fill="#5b48ea"/></g>
    ${letters('fill="url(#lg-face)"')}${toSvg(ball(55, 20, 20, 1))}
    <path d="M4,56H176L168,63H-2z" fill="#3be8c0" stroke="${INK}" stroke-width="5" paint-order="stroke" stroke-linejoin="round"/></g></svg>`;
