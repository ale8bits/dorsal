import { teamSheet } from '../engine/career/squads.ts';
import { clubOf } from '../engine/career/world.ts';
import { createPractice, gloved, PRACTICE_START, practiceRange, type Practice } from '../engine/match/practice.ts';
import type { CareerState, MatchVisuals, PracticeEnd, PracticeKeeper, PracticeMode, PracticeSetup } from '../types/index.ts';
import { matchVisuals } from './views.ts';

export { changePractice, placePractice, gloved, PRACTICE_START, stepPractice, type Practice } from '../engine/match/practice.ts';

export const MODES: { id: PracticeMode; name: string; text: string; keys: string }[] = [
  { id: 'libre', name: 'Libre', text: 'Balón en los pies: conduce, regatea, combina y define.', keys: 'WASD para moverte · Espacio pase · L filtrado · I elevado · J regate · K tiro' },
  { id: 'centros', name: 'Centros', text: 'Te la ponen desde la banda, allí donde estés: cabeza, volea o chilena.', keys: 'Mantén K para rematar · Con WASD hacia tu campo, de chilena · Espacio: que la ponga ya' },
  { id: 'faltas', name: 'Faltas', text: 'Elige el sitio y cuántos hay en la barrera.', keys: 'WASD apunta · Mantén K y suelta · Con E, efecto' },
  { id: 'penaltis', name: 'Penaltis', text: 'Once metros, tú y el portero. O sin portero.', keys: 'W o S para elegir palo · Mantén y suelta: K tiro, I picado, Espacio raso' },
  { id: 'corners', name: 'Córners', text: 'La pones tú. Mete compañeros para que rematen.', keys: 'WASD elige dónde cae · I centro · Espacio raso · K con rosca' },
  { id: 'mano', name: 'Mano a mano', text: 'Solo contra el portero. Si pones defensas, te persiguen.', keys: 'WASD para moverte · Mayús correr · J regate · K tiro' },
  { id: 'porteria', name: 'De portero', text: 'Te pones los guantes y te tiran desde donde quieren.', keys: 'W o S eligen palo · Cualquier botón: lanzarse' },
  { id: 'penales', name: 'Parar penaltis', text: 'Te los tiran desde los once metros. El cuerpo de quien tira suele enseñar el lado.', keys: 'W o S eligen palo · Cualquier botón: lanzarse' },
  { id: 'salidas', name: 'Salidas', text: 'Uno se te viene solo. Sal a achicar y tápale el hueco.', keys: 'WASD para salir · Cuando tire, cualquier botón: lanzarse' },
  { id: 'aereos', name: 'Por alto', text: 'Centros al área pequeña: llega tú antes que el delantero.', keys: 'WASD hasta donde cae · Llega y es tuya' },
  { id: 'saque', name: 'Saque', text: 'Balón en las manos y presión encima: encuentra al compañero marcado.', keys: 'WASD apunta · Espacio pase · I elevado' },
];
/** Quien juega de portero ve primero lo suyo. */
const modesFor = (keeper: boolean) => MODES.filter((m) => (keeper ? gloved(m.id) || m.id === 'libre' || m.id === 'penaltis' : !gloved(m.id) || m.id === 'porteria')).sort((a, b) => (keeper ? Number(gloved(b.id)) - Number(gloved(a.id)) : 0));
/** Con qué se abre: lo último que practicaste, si es de tu puesto. */
export function practiceStart(st: CareerState, last: PracticeSetup | null): PracticeSetup {
  const keeper = st.player.position === 'POR';
  return last && modesFor(keeper).some((m) => m.id === last.mode) ? last : keeper ? { ...PRACTICE_START, mode: 'porteria' } : PRACTICE_START;
}
const FIELD = ['centros', 'libre', 'corners', 'faltas', 'mano'] as const;
const KEEPERS: [PracticeKeeper, string][] = [['no', 'Sin portero'], ['suave', 'Flojo'], ['normal', 'Normal'], ['crack', 'Muy bueno']];
export const SPOTS = ['izquierda', 'centro', 'derecha'].flatMap((_, row) => ['izquierda', 'centro', 'derecha'].map((side) => `${['Cerca', 'Media', 'Lejos'][row]}, ${side}`));

export function openPractice(st: CareerState, setup: PracticeSetup, seed: number): Practice {
  const club = clubOf(st, st.player.clubId);
  // Contra un equipo de tu liga: así los colores no son siempre los mismos.
  const rivals = st.clubs.filter((c) => c.competitionId === club.competitionId && c.id !== club.id);
  return createPractice(setup, teamSheet(st, club, 'titular', false), teamSheet(st, rivals[seed % rivals.length] ?? club, null, false), seed);
}
/** Solo lo que sirve en ese ejercicio: el resto ni se enseña. */
export function practicePanel(s: PracticeSetup, keeper = false) {
  const mode = MODES.find((m) => m.id === s.mode)!;
  const count = (key: 'rivals' | 'mates', max: number) => Array.from({ length: max + 1 }, (_, n) => ({ set: `${key}=${n}`, name: String(n), on: s[key] === n }));
  const field = (FIELD as readonly string[]).includes(s.mode);
  const pick = <T extends string>(key: string, now: T, list: [T, string][]) => list.map(([id, name]) => ({ set: `${key}=${id}`, name, on: id === now }));
  return {
    mode, modes: modesFor(keeper).map((m) => ({ id: m.id, name: m.name, on: m.id === s.mode })),
    spots: s.mode === 'faltas' ? SPOTS.map((name, i) => ({ set: `spot=${i}`, name, on: i === s.spot })) : null,
    rows: [
      { name: s.mode === 'porteria' || s.mode === 'penales' ? 'Quien te tira' : gloved(s.mode) ? 'Rivales' : 'Portero rival', options: pick('keeper', s.keeper, gloved(s.mode) ? KEEPERS.slice(1) : KEEPERS) },
      ...(field ? [{ name: s.mode === 'faltas' ? 'Barrera' : 'Defensas', options: count('rivals', 5).slice(0, s.mode === 'faltas' ? 5 : 6) }] : []),
      ...(field && s.mode !== 'mano' ? [{ name: 'Compañeros', options: count('mates', 4) }] : []),
      ...(s.mode === 'centros' || s.mode === 'corners' ? [{ name: s.mode === 'centros' ? 'Centran desde' : 'Esquina', options: pick('side', s.side, [['izq', 'Arriba'], ['der', 'Abajo'], ['alterna', 'Alternar']]) }] : []),
      ...(s.mode === 'centros' ? [{ name: 'Altura', options: pick('height', s.height, [['alto', 'Alto'], ['medio', 'A media altura'], ['raso', 'Raso'], ['varia', 'Variar']]) }] : []),
    ],
  };
}
/** `clave=valor`, tal como sale de los botones. */
export function withOption(s: PracticeSetup, text: string): PracticeSetup {
  const [key, value] = text.split('=') as [keyof PracticeSetup, string];
  const next = { ...s, [key]: ['rivals', 'mates', 'spot'].includes(key) ? Number(value) : value } as PracticeSetup;
  if (key !== 'mode') return next;
  // Cada ejercicio arranca con lo que lo hace útil.
  if (value === 'faltas') next.rivals = 4;
  else if (value === 'corners') { next.mates = Math.max(3, next.mates); next.rivals = Math.min(3, next.rivals); }
  else if (value === 'mano') { next.rivals = Math.min(1, next.rivals); next.mates = 0; }
  else if (value === 'penaltis' || gloved(next.mode)) next.rivals = next.mates = 0;
  else if (value === 'centros') next.rivals = Math.min(2, next.rivals);
  if (gloved(next.mode) && next.keeper === 'no') next.keeper = 'normal';
  return next;
}
const END: Record<PracticeEnd, [string, boolean]> = {
  gol: ['¡Gol!', true], 'gol-equipo': ['¡Gol del equipo!', true], encajado: ['Gol encajado', false], parada: ['¡Parada!', false], palo: ['¡Al palo!', false], robo: ['Te la quitan', false], fuera: ['Fuera', false], perdido: ['Otra', false],
};
export function practiceEnd(p: Practice): { text: string; ok: boolean } | null {
  if (!p.last) return null;
  if (p.setup.mode === 'porteria' && p.last !== 'encajado') return { text: p.last === 'parada' ? '¡Parada!' : 'Se va fuera', ok: true };
  if (p.setup.mode === 'saque') return p.last === 'parada' ? { text: '¡Buen saque!', ok: true } : { text: 'Perdida', ok: false };
  if (gloved(p.setup.mode) && p.last === 'parada') return { text: p.setup.mode === 'aereos' ? '¡Tuya!' : '¡Parada!', ok: true };
  const [text, ok] = END[p.last];
  return { text, ok };
}
export const practiceView = (p: Practice) => ({
  title: MODES.find((m) => m.id === p.setup.mode)!.name, keys: MODES.find((m) => m.id === p.setup.mode)!.keys,
  score: `${p.good} de ${p.tries}`, streak: p.streak, best: p.best,
  detail: p.setup.mode === 'faltas' ? `${Math.round(practiceRange(p))} m` : p.serverId ? 'Colócate donde la quieras' : '',
});
export function practiceVisuals(st: CareerState, p: Practice): MatchVisuals {
  const v: MatchVisuals = { ...matchVisuals(st, p.match), stadium: 'modesto', light: 'dia', weather: 'seco', half: gloved(p.setup.mode) ? -1 : 1 };
  delete v.ground;
  delete v.support;
  return v;
}
