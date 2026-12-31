import { MANAGER } from '../../config/manager.ts';
import { TEAM } from '../../config/team.ts';
import type { CareerState, Club, Dial, DialId, DtStyle, Formation, ManagerState, Mentality, Plan, PlayStyle, TakerId, WorkId } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import { styleOf } from '../career/squads.ts';
import { FORMATIONS } from '../match/formations.ts';
import { dt, myClub, pct } from './core.ts';
import { clash, edgeOf, fit, levelOfStaff, pickEleven, shapeOf } from './lineup.ts';

const no = (reason: string): OfferResult => ({ ok: false, reason });
const FORMS = Object.keys(FORMATIONS) as Formation[];
const PLAYS = Object.keys(TEAM.beats) as PlayStyle[];
/** La pizarra con la que llega un DT de cada escuela. */
export function newPlan(style: DtStyle): Plan {
  const rule = MANAGER.styles[style];
  const want = TEAM.suits[rule.play];
  return {
    formation: rule.formation, play: rule.play, mentality: rule.mentality, dials: { press: want.press ?? 1, line: want.line ?? 1, tempo: want.tempo ?? 1, width: want.width ?? 1 },
    auto: true, eleven: [], takers: { captain: null, penalty: null, freeKick: null }, known: { [rule.formation]: TEAM.known.start }, work: 'normal',
  };
}
/** Lo que se ve de tu equipo en el resto del juego sale de la pizarra. */
const mirror = (club: Club, plan: Plan): void => { club.formation = plan.formation; club.style = plan.play; club.mentality = plan.mentality; };

export function setPlan(st: CareerState, change: { formation?: Formation; play?: PlayStyle; mentality?: Mentality; work?: WorkId; dial?: [DialId, Dial]; auto?: boolean }): OfferResult {
  const { plan } = dt(st);
  const club = myClub(st);
  if (!club) return no('No diriges ningún club.');
  if (change.formation && change.formation !== plan.formation) {
    if (!FORMATIONS[change.formation]) return no('Ese dibujo no existe.');
    // Se quedan los mismos once, recolocados donde mejor encajan.
    const ids = pickEleven(dt(st), club).map((q) => q.id);
    plan.formation = change.formation;
    if (!plan.auto) plan.eleven = seat(dt(st), club, ids);
  }
  if (change.play) { if (!PLAYS.includes(change.play)) return no('Ese estilo no existe.'); plan.play = change.play; }
  if (change.mentality) plan.mentality = change.mentality;
  if (change.work) { if (!TEAM.work[change.work]) return no('Ese entrenamiento no existe.'); plan.work = change.work; }
  if (change.dial) { const [id, v] = change.dial; if (!(id in plan.dials) || ![0, 1, 2].includes(v)) return no('Ajuste no válido.'); plan.dials[id] = v; }
  if (change.auto !== undefined) { if (!change.auto) plan.eleven = pickEleven(dt(st), club).map((q) => q.id); plan.auto = change.auto; }
  mirror(club, plan);
  return { ok: true };
}
/** Reparte a esos once por el dibujo actual. */
function seat(m: ManagerState, club: Club, ids: readonly string[]): (string | null)[] {
  const only = { ...club, squad: club.squad.filter((q) => ids.includes(q.id)) };
  return pickEleven({ ...m, plan: { ...m.plan, auto: true }, picks: [] }, only).map((q) => q.id);
}
/** Pone a un jugador en un puesto. Si ya estaba en otro, se cambian. */
export function placePlayer(st: CareerState, slot: number, id: string): OfferResult {
  const m = dt(st);
  const club = myClub(st);
  const q = club?.squad.find((x) => x.id === id);
  if (!club || !q) return no('Ese jugador no está en tu plantilla.');
  if (!Number.isInteger(slot) || slot < 0 || slot >= FORMATIONS[m.plan.formation].length) return no('Ese puesto no existe.');
  const s = shapeOf(m, id);
  if (!fit(s)) return no(s.out ? 'Está lesionado.' : 'Está sancionado.');
  const now: (string | null)[] = pickEleven(m, club).map((x) => x.id);
  const from = now.indexOf(id);
  if (from >= 0) now[from] = now[slot]!;
  now[slot] = id;
  m.plan.eleven = now;
  m.plan.auto = false;
  return { ok: true };
}
export function setTaker(st: CareerState, role: TakerId, id: string | null): OfferResult {
  const m = dt(st);
  if (!(role in m.plan.takers)) return no('Ese papel no existe.');
  if (id !== null && !myClub(st)?.squad.some((q) => q.id === id)) return no('Ese jugador no está en tu plantilla.');
  m.plan.takers[role] = id;
  return { ok: true };
}
/** Lo que el equipo aprende del dibujo en una fecha. */
export function learn(m: ManagerState, played: boolean): void {
  const { plan } = m;
  const K = TEAM.known;
  for (const f of FORMS) if (f !== plan.formation && plan.known[f] !== undefined) plan.known[f] = Math.max(K.other, plan.known[f]! - 0.4);
  plan.known[plan.formation] = pct((plan.known[plan.formation] ?? K.other) + (played ? K.match : 0) + TEAM.work[plan.work].known + levelOfStaff(m, 'asistente') * K.level * 0.5);
}

export type AdviceId = 'estilo' | 'estilo-mal' | 'dibujo' | 'cansados' | 'mentalidad' | 'mandos' | 'bien';
/** Consejos del ayudante para el próximo partido. Cuanto mejor es, más cosas ve. */
export function adviceFor(st: CareerState, rival: Club): { id: AdviceId; vars: Record<string, string> }[] {
  const m = dt(st);
  const club = myClub(st)!;
  const style = styleOf(rival);
  const edge = edgeOf(m, club, { ovr: rival.ovr, style });
  const out: { id: AdviceId; vars: Record<string, string> }[] = [];
  const better = PLAYS.find((p) => clash(p, style) > 0);
  if (edge.style < 0) out.push({ id: 'estilo-mal', vars: { style, better: better ?? m.plan.play } });
  else if (edge.style === 0 && better) out.push({ id: 'estilo', vars: { style, better } });
  const tired = pickEleven(m, club).filter((q) => shapeOf(m, q.id).energy < 62);
  if (tired.length) out.push({ id: 'cansados', vars: { n: String(tired.length), who: tired[0]!.name } });
  if (edge.known < -0.8) out.push({ id: 'dibujo', vars: { formation: m.plan.formation, known: String(Math.round(m.plan.known[m.plan.formation] ?? 0)) } });
  if (edge.mentality < 0) out.push({ id: 'mentalidad', vars: { up: club.ovr > rival.ovr ? '1' : '' } });
  if (edge.dials < 0.2) out.push({ id: 'mandos', vars: { style: m.plan.play } });
  const seen = out.slice(0, 1 + Math.ceil(levelOfStaff(m, 'asistente') / 2));
  return seen.length ? seen : [{ id: 'bien', vars: {} }];
}
