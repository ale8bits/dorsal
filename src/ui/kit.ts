import type { Celebration } from '../types/index.ts';
import { kitOf, type ClubView } from '../app/views.ts';

/** Todo texto que venga de una partida importada pasa por aquí. */
import { badge } from './badge.ts';
export const esc = (v: unknown): string => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const color = (v: string): string => (/^#[0-9a-f]{3,8}$/i.test(v) ? v : '#888888');

/** Escudo genérico con los colores e iniciales del club. */
export function crest(c: ClubView, size = 40): string {
  const id = `c${c.id.replace(/[^a-z0-9]/gi, '')}${size}`;
  const own = c.alias ? null : badge(c.id, id);
  if (own) return `<svg class="crest" width="${size}" height="${size * 1.16}" viewBox="0 0 50 58" role="img" aria-label="${esc(c.name)}">${own}</svg>`;
  const [a, b] = [color(c.primary), color(c.secondary)];
  const art = c.pattern === 'rayas' ? [8, 22, 36].map((x) => `<rect x="${x}" width="7" height="60" fill="${b}"/>`).join('')
    : c.pattern === 'franja' ? `<rect x="18" width="14" height="60" fill="${b}"/>` : c.pattern === 'mitades' ? `<rect x="25" width="25" height="60" fill="${b}"/>` : `<path d="M0 0H50V13H0Z" fill="${b}"/>`;
  return `<svg class="crest" width="${size}" height="${size * 1.16}" viewBox="0 0 50 58" role="img" aria-label="${esc(c.name)}"><defs><clipPath id="${id}"><path d="M3 4H47V31C47 44 36 52 25 56C14 52 3 44 3 31Z"/></clipPath></defs><g clip-path="url(#${id})"><rect width="50" height="60" fill="${a}"/>${art}<rect y="22" width="50" height="17" fill="#11201cdd"/></g><path d="M3 4H47V31C47 44 36 52 25 56C14 52 3 44 3 31Z" fill="none" stroke="#0b1512" stroke-width="3.5"/><text x="25" y="35.5" text-anchor="middle" font-size="${c.short.length > 3 ? 12 : 14.5}" font-weight="800" fill="#fff" font-family="Bahnschrift,Arial Narrow,Arial">${esc(c.short)}</text></svg>`;
}

export const SKINS = ['#f6d3b3', '#e8b48a', '#c98a5b', '#a5683d', '#7c4a2a', '#54311f'];
export const HAIRS = ['#1d1512', '#3b2417', '#6d4526', '#a8752f', '#dcb75e', '#b8402a'];
export const HAIR_NAMES = ['Rapado', 'Corto', 'Patillas', 'Cresta', 'Afro', 'Melena', 'Cinta'];

export interface PortraitLook { skin: number; hair: number; hairColor: number }
/** Retrato de bloques, con el mismo trazo que el jugador en el campo. */
export function portrait(look: PortraitLook, shirt: string, trim: string, jersey: number, size = 150, age = 20): string {
  const s = SKINS[look.skin % 6]!;
  const h = age >= 36 ? '#8c8a86' : HAIRS[look.hairColor % 6]!;
  const r = (x: number, y: number, w: number, hh: number, f: string) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${f}"/>`;
  const K = '#14161b';
  const hair = [
    '', r(8, 3, 16, 5, K) + r(9, 4, 14, 4, h), r(8, 3, 16, 5, K) + r(9, 4, 14, 4, h) + r(9, 8, 2, 6, h) + r(21, 8, 2, 6, h),
    r(12, 0, 8, 7, K) + r(13, 1, 6, 7, h), r(5, 0, 22, 11, K) + r(6, 1, 20, 9, h) + r(10, 8, 12, 3, s),
    r(7, 3, 18, 17, K) + r(8, 4, 16, 15, h) + r(10, 8, 12, 11, s), r(8, 3, 16, 6, K) + r(9, 4, 14, 4, h) + r(9, 8, 14, 2, '#f4f4ee'),
  ][look.hair % 7]!;
  const face = r(9, 5, 14, 15, K) + r(10, 6, 12, 13, s);
  const eyes = r(12, 12, 2, 3, K) + r(18, 12, 2, 3, K) + r(14, 17, 4, 1, 'rgba(60,20,15,.6)') + (age >= 33 ? r(10, 16, 12, 3, 'rgba(40,30,25,.28)') : '');
  return `<svg class="portrait" width="${size}" height="${size}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${r(3, 21, 26, 12, K)}${r(4, 22, 24, 11, color(shirt))}${r(4, 22, 3, 11, color(trim))}${r(25, 22, 3, 11, color(trim))}${r(13, 19, 6, 4, s)}${look.hair % 7 === 5 ? hair : face + hair}${eyes}<text x="16" y="31" text-anchor="middle" font-size="7" font-weight="800" fill="#fff" stroke="#14161b" stroke-width=".9" paint-order="stroke" font-family="Bahnschrift,Arial">${esc(jersey || '')}</text></svg>`;
}

const faces = new Map<string, string>();
/** Solo la cara, para un círculo pequeño. Cada combinación se dibuja una vez. */
export function headshot(look: PortraitLook): string {
  const key = `${look.skin}-${look.hair}-${look.hairColor}`;
  let art = faces.get(key);
  if (!art) { art = portrait(look, '#000000', '#000000', 0, 40).replace('viewBox="0 0 32 32"', 'viewBox="6 2 20 20"').replace('class="portrait"', 'class="headshot"').replace(/<text.*?<\/text>/, ''); faces.set(key, art); }
  return art;
}

/** Jugador de cuerpo entero, animado por `main/menu.ts`. */
export function hero(look: PortraitLook, club: ClubView, jersey: number, o: { energy?: number; mood?: 'normal' | 'fiesta' | 'corre'; keeper?: boolean; size?: number; left?: boolean; boots?: string | undefined; dance?: Celebration } = {}): string {
  const size = o.size ?? 150;
  const data = { look: { skin: look.skin, hair: look.hair, hairColor: look.hairColor, ...(o.boots ? { bootColor: o.boots } : {}) }, kit: kitOf(club), jersey, energy: o.energy ?? 100, mood: o.mood ?? 'normal', keeper: o.keeper ?? false, left: o.left ?? false, ...(o.dance ? { dance: o.dance } : {}) };
  return `<canvas class="hero" width="${size * 2}" height="${size * 2}" style="width:${size}px;height:${size}px" data-hero="${esc(JSON.stringify(data))}" aria-hidden="true"></canvas>`;
}

export const bar = (label: string, value: number, tone = ''): string =>
  `<div data-bar="${esc(label)}" data-value="${value}" class="bar ${tone || (value < 30 ? 'low' : value < 55 ? 'mid' : 'high')}"><span>${esc(label)}</span><b>${value}</b><i><u style="width:${Math.max(0, Math.min(100, value))}%"></u></i></div>`;
export const btn = (cmd: string, label: string, o: { arg?: string; tone?: string; off?: boolean; sub?: string; price?: string } = {}): string =>
  `<button class="btn ${o.tone ?? ''}" data-cmd="${cmd}" ${o.arg === undefined ? '' : `data-arg="${esc(o.arg)}"`} ${o.off ? 'disabled' : ''}><span>${esc(label)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}${o.price ? `<small><b>${esc(o.price)}</b></small>` : ''}</button>`;
