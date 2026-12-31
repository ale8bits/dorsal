import { JOURNEY } from '../../config/journey.ts';
import type { CareerState, Club, MoveRequest, SquadStatus } from '../../types/index.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import { journeyOf } from './aims.ts';
import { reachOf, zoneOf } from './homeland.ts';
import { clubOf, inLeague, isMinor, pushLog, userOvr } from './world.ts';

const A = JOURNEY.agent;
type Result = { ok: true } | { ok: false; reason: string };
const onLoan = (st: CareerState): boolean => st.contract.ownerClubId !== st.contract.playingClubId;

/** Por qué no puedes pedirlo ahora; null si puedes. */
export function askBlocked(st: CareerState, kind: MoveRequest): string | null {
  const club = clubOf(st, st.player.clubId);
  if (club.tier === 5) return 'En el barrio no hay traspasos: primero tiene que llamarte un club.';
  if (isMinor(club)) return 'Estás en la cantera: primero sube al primer equipo.';
  if (onLoan(st)) return 'Estás cedido: vuelves a tu club al acabar el curso.';
  if (kind === 'cesion' && ageAt(st.player.birth, st.date) > A.loanMaxAge) return `Las cesiones son para menores de ${A.loanMaxAge + 1}.`;
  return null;
}
/** Pide salir, o retira lo pedido. Se atiende en la próxima ventana. */
export function askMove(st: CareerState, kind: MoveRequest): Result {
  const j = journeyOf(st);
  if (j.ask === kind) { delete j.ask; pushLog(st, '🤝 Retiras tu petición de salida.'); return { ok: true }; }
  const no = askBlocked(st, kind);
  if (no) return { ok: false, reason: no };
  j.ask = kind;
  const r = st.player.relationships;
  if (kind === 'traspaso') {
    r.board = clamp(r.board + A.board, 0, 100);
    r.fans = clamp(r.fans + A.fans, 0, 100);
    r.coach = clamp(r.coach + A.coach, 0, 100);
    pushLog(st, '📣 Pides el traspaso. La directiva no lo toma bien; tu agente empieza a llamar.');
  } else { r.board = clamp(r.board + A.loanBoard, 0, 100); pushLog(st, '📣 Pides salir cedido para jugar más. Tu agente busca sitio.'); }
  return { ok: true };
}

/** Clubes con los que se puede soñar, los grandes primero. */
export const dreamClubs = (st: CareerState): Club[] => st.clubs.filter((c) => inLeague(c) && c.tier !== 5 && !isMinor(c) && c.id !== st.player.clubId).sort((a, b) => b.ovr - a.ovr);
export function setDream(st: CareerState, id: string): Result {
  const j = journeyOf(st);
  if (!id) { delete j.dream; return { ok: true }; }
  if (!dreamClubs(st).some((c) => c.id === id)) return { ok: false, reason: 'Ese club no puede ficharte.' };
  j.dream = id;
  return { ok: true };
}
export interface DreamStep { id: 'nivel' | 'fama' | 'papel' | 'zona'; value: number; need: number; done: boolean }
/** Lo que te falta para que tu club soñado llame. */
export function dreamSteps(st: CareerState): DreamStep[] {
  const club = st.clubs.find((c) => c.id === st.journey?.dream);
  if (!club || club.id === st.player.clubId) return [];
  const step = (id: DreamStep['id'], value: number, need: number): DreamStep => ({ id, value: Math.round(value), need, done: value >= need });
  const RANK: SquadStatus[] = ['juvenil', 'suplente', 'rotacion', 'titular', 'estrella', 'capitan'];
  return [
    step('nivel', userOvr(st), club.ovr - A.dreamGap), step('fama', st.player.reputation, Math.max(0, Math.round((club.ovr - 60) * 1.5))),
    step('papel', RANK.indexOf(st.player.squadStatus), 3), step('zona', zoneOf(st, club) <= reachOf(st, userOvr(st)) ? 1 : 0, 1),
  ];
}
/** Tu club soñado, si ya cumples todo y esta ventana se decide. */
export function dreamCalls(st: CareerState, roll: number): Club | null {
  const steps = dreamSteps(st);
  return steps.length && steps.every((s) => s.done) && roll < A.dreamChance ? clubOf(st, st.journey!.dream!) : null;
}
