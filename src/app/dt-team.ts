import { surname } from '../config/names.ts';
import { TEAM } from '../config/team.ts';
import { DT_STYLES } from '../data/manager.ts';
import { STYLES } from '../data/styles.ts';
import { CHATS, DIALS, KNOCKS, STAFF, TAKERS, WORKS } from '../data/team.ts';
import { overall } from '../engine/career/rating.ts';
import { archetypeOf, lookOf, misfit, styleOf } from '../engine/career/squads.ts';
import { clubOf } from '../engine/career/world.ts';
import { dt, myClub } from '../engine/manager/core.ts';
import { edgeOf, fit, lineupBoost, pickEleven, shapeOf, takersOf, today } from '../engine/manager/lineup.ts';
import { staffBill, staffFee } from '../engine/manager/staff.ts';
import { adviceFor } from '../engine/manager/tactics.ts';
import { nextDtFixture } from '../engine/manager/week.ts';
import { FORMATIONS } from '../engine/match/formations.ts';
import { minuteOf } from '../engine/match/kicks.ts';
import type { CareerState, ChatTone, DialId, Formation, MatchState, Mentality, PlayStyle, Shape, Side, StaffRole, TakerId, WorkId } from '../types/index.ts';
import { euros, MENTALITY } from './labels.ts';
import { clubView } from './views.ts';

const keys = <K extends string>(o: Record<K, unknown>): K[] => Object.keys(o) as K[];
export const moodOf = (v: number): { icon: string; text: string } => (v >= 80 ? { icon: '😄', text: 'Feliz' } : v >= 60 ? { icon: '🙂', text: 'Contento' } : v >= 45 ? { icon: '😐', text: 'Normal' } : v > TEAM.shape.upset ? { icon: '🙁', text: 'Bajo' } : { icon: '😠', text: 'Molesto' });
const formText = (v: number): string => (v > 0.45 ? 'En racha' : v > 0.12 ? 'Buena' : v >= -0.12 ? 'Normal' : v >= -0.45 ? 'Baja' : 'En crisis');
/** Cómo está un jugador, para cualquier lista. */
export function shapeView(s: Shape) {
  return {
    energy: Math.round(s.energy), tired: s.energy < 62, mood: moodOf(s.morale), morale: Math.round(s.morale), form: formText(s.form), up: s.form > 0.12, down: s.form < -0.12, promise: s.promise ?? 0,
    out: s.out ? `Baja ${s.out.left} ${s.out.left === 1 ? 'fecha' : 'fechas'}: ${KNOCKS[s.out.what]}` : s.ban ? `Sancionado: ${s.ban} ${s.ban === 1 ? 'partido' : 'partidos'}` : '', apps: s.apps, goals: s.goals, assists: s.assists, rating: s.apps ? (s.ratings / s.apps).toFixed(1).replace('.', ',') : '–', yellows: s.yellows,
  };
}
export const chatOptions = (st: CareerState) => ({ left: TEAM.chats.perWeek - dt(st).talks, list: keys<ChatTone>(CHATS).map((id) => ({ id, ...CHATS[id] })) });

const signed = (v: number): string => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.', ',')}`;
/** Como orden propia, no como descripción del rival. */
const playName = (id: PlayStyle): string => (id === 'cierre' ? 'Encerrarse' : STYLES[id].name);
const ADVICE: Record<ReturnType<typeof adviceFor>[number]['id'], (v: Record<string, string>) => string> = {
  'estilo-mal': (v) => `Su ${STYLES[v.style as PlayStyle].name.toLowerCase()} nos hace daño. Contra eso va mejor: ${playName(v.better as PlayStyle).toLowerCase()}.`,
  estilo: (v) => `Podemos sorprenderles con ${playName(v.better as PlayStyle).toLowerCase()}.`,
  dibujo: (v) => `El equipo aún no domina el ${v.formation} (${v.known} %). Entrenar táctica ayuda.`,
  cansados: (v) => (v.n === '1' ? `${v.who} va justo de piernas. Dale descanso.` : `${v.who} y ${Number(v.n) - 1} más van justos de piernas. Toca rotar.`),
  mentalidad: (v) => (v.up ? 'Somos mejores: con tanta precaución les damos vida.' : 'Son mejores que nosotros: salir tan abiertos es un riesgo.'),
  mandos: (v) => `Los ajustes no casan con tu estilo, ${playName(v.style as PlayStyle).toLowerCase()}.`, bien: () => 'No tocaría nada. Estamos listos.',
};
export function tacticsView(st: CareerState, slot: number | null) {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return null;
  const { plan } = m;
  const eleven = pickEleven(m, club);
  const spots = FORMATIONS[plan.formation];
  const man = (q: (typeof eleven)[number], at: number) => { const s = shapeOf(m, q.id); return { id: q.id, name: q.name, short: surname(q.name), position: q.position, jersey: q.jersey, ovr: Math.round(today(m, q)), base: q.ovr, look: q.look ?? lookOf(q.id), off: at < 0 ? 0 : misfit(q.position, spots[at]!.position), ...shapeView(s) }; };
  const f = nextDtFixture(st);
  const rival = f ? clubOf(st, f.home === club.id ? f.away : f.home) : null;
  const edge = rival ? edgeOf(m, club, { ovr: rival.ovr, style: styleOf(rival) }) : null;
  const now = takersOf(m, eleven);
  return {
    auto: plan.auto, formation: plan.formation, spots: spots.map((p, i) => ({ i, at: p.position, x: p.x, y: p.y, on: slot === i, man: man(eleven[i]!, i) })),
    options: slot === null || !spots[slot] ? null : { at: spots[slot]!.position, list: club.squad.map((q) => ({ ...man(q, slot), starts: eleven.indexOf(q) >= 0, here: eleven[slot] === q, free: fit(shapeOf(m, q.id)) })).filter((x) => (spots[slot]!.position === 'POR') === (x.position === 'POR')).sort((a, b) => Number(b.free) - Number(a.free) || b.ovr - b.off - (a.ovr - a.off)).slice(0, 12) },
    formations: keys<Formation>(FORMATIONS).map((id) => ({ id, on: id === plan.formation, known: Math.round(plan.known[id] ?? TEAM.known.other) })),
    plays: keys<PlayStyle>(STYLES).map((id) => ({ id, name: playName(id), on: id === plan.play })), mentalities: keys<Mentality>(MENTALITY).map((id) => ({ id, name: MENTALITY[id], on: id === plan.mentality })),
    dials: keys<DialId>(DIALS).map((id) => ({ id, name: DIALS[id].name, steps: DIALS[id].steps.map((name, v) => ({ name, v, on: plan.dials[id] === v })) })), works: keys<WorkId>(WORKS).map((id) => ({ id, ...WORKS[id], on: id === plan.work })),
    takers: keys<TakerId>(TAKERS).map((id) => ({ id, name: TAKERS[id], now: eleven.find((q) => q.id === now[id])!.name, chosen: plan.takers[id], list: eleven.filter((q) => q.position !== 'POR' || id === 'captain').map((q) => ({ id: q.id, name: q.name })) })),
    rival: rival ? { club: clubView(rival), style: STYLES[styleOf(rival)].name } : null, advice: rival ? adviceFor(st, rival).map((a) => ADVICE[a.id](a.vars)) : [],
    edge: edge ? [['Cruce de estilos', edge.style], ['Ajustes', edge.dials], ['Dominio del dibujo', edge.known], ['Mentalidad', edge.mentality], ['Estado del once', lineupBoost(m, club)]].map(([name, v]) => ({ name: name as string, text: signed(v as number), up: (v as number) >= 0.05, down: (v as number) <= -0.05 })) : [],
    missing: club.squad.filter((q) => !fit(shapeOf(m, q.id))).map((q) => ({ name: q.name, why: shapeView(shapeOf(m, q.id)).out })), school: DT_STYLES[m.style].name,
  };
}
export type TacticsView = NonNullable<ReturnType<typeof tacticsView>>;

export function staffView(st: CareerState, roles: readonly StaffRole[] = TEAM.staff.roles) {
  const m = dt(st);
  if (!m.clubId) return null;
  return {
    bill: euros(staffBill(st)), budget: euros(m.money.transfers),
    roles: roles.map((role) => { const now = m.staff.find((x) => x.role === role); return { ...STAFF[role], role, now: now ? { name: now.name, level: now.level, wage: euros(now.wage) } : null, hire: m.hire.filter((x) => x.role === role).map((x) => ({ id: x.id, name: x.name, level: x.level, wage: euros(x.wage), fee: euros(staffFee(x)), better: x.level > (now?.level ?? 0), can: staffFee(x) <= m.money.transfers })) }; }),
  };
}

/** La banda en pleno partido: quién está, quién puede entrar y la pizarra de ahora. */
export function benchView(st: CareerState, match: MatchState, out: string | null, into: string | null = null) {
  const side: Side = match.teams.local.clubId === dt(st).clubId ? 'local' : 'visitante';
  const t = match.teams[side];
  const orders = t.orders ?? [];
  const row = (p: MatchState['players'][number]) => ({ id: p.id, name: p.name, position: p.position, jersey: p.jersey, energy: Math.round(p.energy), tired: p.energy < 40, rating: p.rating.toFixed(1), yellow: p.yellow, short: surname(p.name), look: p.look ?? lookOf(p.id) });
  const leaver = match.players.find((p) => p.id === out);
  const name = (id: string) => surname([...match.players, ...t.bench].find((p) => p.id === id)?.name ?? '');
  const suits = (p: MatchState['players'][number]) => leaver !== undefined && misfit(p.position, leaver.position) <= 4;
  return {
    minute: minuteOf(match), left: t.substitutionsLeft - orders.length, out, field: match.players.filter((p) => p.side === side && !p.sentOff).map((p) => ({ ...row(p), x: p.slot.x, y: p.slot.y, on: p.id === out, going: orders.some((o) => o.outId === p.id) })), bench: t.bench.map((p) => ({ ...row(p), ovr: Math.round(overall(p.skill, archetypeOf(p.position))), on: p.id === into, fits: suits(p), coming: orders.some((o) => o.inId === p.id) })).sort((a, b) => Number(b.fits) - Number(a.fits) || b.ovr - a.ovr),
    pending: orders.map((o) => ({ out: name(o.outId), in: name(o.inId) })),
    formations: keys<Formation>(FORMATIONS).map((id) => ({ id, name: id, on: id === t.formation })), plays: keys<PlayStyle>(STYLES).map((id) => ({ id, name: playName(id), on: id === t.style })), mentalities: keys<Mentality>(MENTALITY).map((id) => ({ id, name: MENTALITY[id], on: id === t.mentality })),
  };
}
export type BenchView = ReturnType<typeof benchView>;
