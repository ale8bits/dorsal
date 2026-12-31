import { BARGAIN } from '../config/bargain.ts';
import { ARRIVAL, ASK_TEXT, ENDING, GROUPS, LINES, PRESSURE, REASON_TEXT } from '../data/bargain.ts';
import { askBlockedAt, chanceOf, dealable, ownTableBlocked, powerFor, reasonsFor } from '../engine/career/bargain.ts';
import { clubOf, isMinor } from '../engine/career/world.ts';
import type { CareerState, Terms, TransferOffer } from '../types/index.ts';
import { euros, STATUS } from './labels.ts';
import { clubView, kitOf } from './views.ts';

const RANK = ['juvenil', 'suplente', 'rotacion', 'titular', 'estrella', 'capitan'];
const whyList = (st: CareerState, clubId: string) => reasonsFor(st, clubOf(st, clubId)).sort((a, b) => Math.abs(b.by) - Math.abs(a.by)).slice(0, 5).map((r) => ({ up: r.by > 0, text: REASON_TEXT[r.id]![r.by > 0 ? 0 : 1] })).filter((r) => r.text);
const strength = (n: number): string => (n >= 70 ? 'Mandas tú' : n >= 50 ? 'Buena posición' : n >= 34 ? 'Posición justa' : 'Posición débil');

/** Filas de las condiciones: antes, ahora y si te conviene. */
function rows(st: CareerState, from: Terms, to: Terms) {
  const back = ['POR', 'DFC', 'LI', 'LD'].includes(st.player.position);
  const row = (name: string, a: string, b: string, diff: number) => ({ name, was: a === b ? null : a, now: b, tone: a === b ? '' : diff > 0 ? 'up' : 'dn' });
  const e = (n: number | null) => (n === null ? 'No' : euros(n));
  return [
    row('Sueldo por fecha', e(from.wage), e(to.wage), to.wage - from.wage), row('Papel', STATUS[from.status], STATUS[to.status], RANK.indexOf(to.status) - RANK.indexOf(from.status)),
    row('Prima por firmar', e(from.signing), e(to.signing), to.signing - from.signing), row(back ? 'Prima portería a cero' : 'Prima por gol', e(from.goal), e(to.goal), to.goal - from.goal),
    row('Prima por título', e(from.title), e(to.title), to.title - from.title), row('Hasta', String(st.date.year + from.years), String(st.date.year + to.years), to.years - from.years),
    row('Cláusula', e(from.clause), e(to.clause), (from.clause ?? 0) - (to.clause ?? 0)), ...(to.jersey ? [row('Dorsal', String(from.jersey ?? st.player.jersey), String(to.jersey), 1)] : []),
  ];
}
type Mood = 'calma' | 'bien' | 'mal' | 'duda';
type Shot = 'pasillo' | 'entrada' | 'mesa' | 'director' | 'presidente' | 'tu' | 'agente' | 'espera' | 'acuerdo' | 'portazo';
export interface Beat { shot: Shot; who: 'tu' | 'agente' | 'director' | 'presidente'; name: string; text: string; mood: Mood; intro?: true; phone?: true }
const NAMES = { tu: 'Tú', agente: 'Tu agente', director: 'Director deportivo', presidente: 'Presidente' } as const;
const say = (shot: Shot, who: Beat['who'], text: string, mood: Mood = 'calma', more: Partial<Beat> = {}): Beat => ({ shot, who, name: NAMES[who], text, mood, ...more });
const BAD = ['no', 'ultima', 'hola-mal', 'rebaja'];
const GOOD = ['si', 'trato', 'hola-bien'];

/** El guion desde la línea `from`: quién lo dice, desde qué plano y con qué cara. Cada «no» trae su dosis de presión. */
export function dealTalk(st: CareerState, from: number): Beat[] {
  const t = st.table;
  if (!t) return [];
  if (t.mode === 'agente') return [say('espera', 'agente', LINES.agente!, 'bien')];
  return t.lines.slice(from).flatMap((l, i): Beat[] => {
    const at = from + i;
    const text = l.key === 'pido' ? ASK_TEXT[l.ask!].say : LINES[l.key]!.replace('{rival}', l.rival ? clubOf(st, l.rival).identity.name : '');
    if (l.who === 'tu') return [say('tu', 'tu', text)];
    if (l.who === 'agente') return [say('agente', 'agente', text, 'bien', { phone: true })];
    const mood: Mood = GOOD.includes(l.key) ? 'bien' : BAD.includes(l.key) ? 'mal' : l.key === 'hola' ? 'calma' : 'duda';
    const beat = say(at === 0 || mood === 'bien' ? 'mesa' : 'director', 'director', text, mood);
    const push = l.key === 'no' || l.key === 'vale' ? PRESSURE[t.patience] : undefined;
    const more = push?.[(at + t.clubId.length) % push.length];
    return more ? [beat, say(more.who, more.who, more.text, 'mal')] : [beat];
  });
}
/** Las mismas caras siempre para cada club. */
function faces(clubId: string) {
  const n = [...clubId].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { boss: { skin: n % 4, hair: 1 + (n >> 3) % 2, hairColor: (n >> 5) % 4 }, chief: { skin: (n >> 7) % 3, hair: 0, hairColor: 0 }, agent: { skin: 2, hair: 5, hairColor: 1 } };
}
export type DealView = ReturnType<typeof tableView>;
export function tableView(st: CareerState) {
  const t = st.table!;
  const own = t.clubId === st.player.clubId;
  const view = clubView(clubOf(st, t.clubId));
  const alone = t.mode === 'agente';
  const hall = own ? ARRIVAL.propio : ARRIVAL.fuera;
  const intro: Beat[] = alone ? [say('espera', 'agente', ARRIVAL.espera), say('espera', 'tu', '…')] : [say('pasillo', 'agente', hall[0]!), say('pasillo', 'agente', hall[1]!), say('entrada', 'director', ARRIVAL.sala[t.power >= 50 ? 0 : 1]!)];
  return {
    own, alone, patience: t.patience, total: BARGAIN.patience, power: strength(t.power), last: t.last === true, count: t.lines.length,
    tension: alone ? 0 : 1 - (t.last ? 1 : t.patience) / BARGAIN.patience,
    set: { kit: kitOf(view), crest: view.short, name: view.name, me: { ...st.player.appearance }, ...faces(t.clubId) },
    intro: intro.map((b): Beat => ({ ...b, intro: true })),
    ending: alone ? { firma: [say('espera', 'agente', ENDING.agente[0]!, 'bien')], irse: [say('espera', 'agente', ENDING.luego[0]!)], rota: [], salida: [] } : {
      firma: [say('mesa', 'director', ENDING.firma[0]!), say('acuerdo', 'director', ENDING.firma[1]!, 'bien')], irse: [say('director', 'director', ENDING.irse[0]!, 'duda')],
      rota: [say('director', 'director', ENDING.rota[0]!, 'mal'), say('portazo', 'agente', ENDING.rota[1]!, 'mal')], salida: [say('mesa', 'director', ENDING.salida[0]!)],
    } as Record<'firma' | 'irse' | 'rota' | 'salida', Beat[]>,
    rows: rows(st, t.start, t.terms),
    counter: t.counter ? { exit: t.counter.exit ?? null, rows: rows(st, t.terms, t.counter.terms).filter((r) => r.was !== null) } : null,
    groups: GROUPS.map((g) => ({ name: g.name, asks: g.asks.map((id) => { const why = askBlockedAt(st, t, id); const c = chanceOf(t, id); return { id, label: ASK_TEXT[id].label, why, odds: c >= 0.6 ? 'Fácil' : c >= 0.35 ? 'Posible' : 'Difícil' }; }) })).filter((g) => own || g.name !== 'Salir'),
    vetoed: st.offers.find((o) => o.id === t.offerId)?.vetoed === true,
  };
}
/** Tu club, en el mercado: si se sienta contigo y con qué fuerza llegas. */
export function ownTableView(st: CareerState) {
  const club = clubOf(st, st.player.clubId);
  if (club.tier === 5 || isMinor(club) || st.contract.kind !== 'profesional') return null;
  return { club: clubView(club), blocked: ownTableBlocked(st), power: strength(powerFor(st, club)), why: whyList(st, club.id), broken: st.contract.broken === true, claim: euros(st.contract.weeklyWage * BARGAIN.promise.wages) };
}
export const canSit = (o: TransferOffer): boolean => dealable(o) && !o.talked;
