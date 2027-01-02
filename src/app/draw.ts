import { CONTINENTAL } from '../engine/career/schedule.ts';
import { clubOf } from '../engine/career/world.ts';
import type { CareerState, DrawBoard, Fixture, Script, Tag, Tone } from '../types/index.ts';
import { fill, type Scene, type Stage } from './stage.ts';
import { DRAW_OPEN, LEGEND_SAY, TIE_OPEN } from '../data/draw-lines.ts';
import { pickBy, seedOf } from './stage.ts';
import { competitionName } from './labels.ts';

const of = (st: CareerState, clubId: string): Fixture[] => st.season.fixtures.filter((f) => CONTINENTAL.includes(f.competitionId) && (f.home === clubId || f.away === clubId));
/** Eliminatorias que ya conocías, para saber cuál es nueva. */
export const tiesOf = (st: CareerState, clubId: string | null): Set<Fixture> => new Set(clubId ? of(st, clubId).filter((f) => !f.group) : []);
const ASK = [{ id: 'calma', label: 'Respeto a todos' }, { id: 'ambicion', label: 'Vamos a por la copa' }, { id: 'pulla', label: 'Que tiemblen ellos' }];
const SAY: Record<Tone, string> = {
  calma: 'Aquí no hay partido fácil. Quien ha llegado hasta este bombo sabe jugar.', ambicion: 'No hemos venido a hacer turismo. Queremos la copa.', pulla: 'Yo solo he visto caras largas cuando ha salido nuestra bola.',
};
const BACK: Record<Tone, string> = { calma: 'Aplausos educados en la sala.', ambicion: 'Los móviles se levantan a la vez. Ya hay titular.', pulla: 'Risas en la sala. En algunas filas, ninguna.' };
type Apply = (tone: Tone) => Tag[];
const answer = (stage: Stage, apply: Apply): NonNullable<Scene['reply']> => (id) => {
  const tone = id as Tone;
  if (!SAY[tone]) return [];
  const tags = apply(tone);
  const [a, b] = stage.play([{ by: 'yo', shot: 'cerca', sound: 'flash', say: SAY[tone] }, { shot: 'general', say: BACK[tone] }]);
  return [a!, { ...b!, tags }];
};

/** La gala de principio de curso: salen las bolas y sabes contra quién juegas. `null` si tu club no está en ningún torneo continental. */
export function drawScene(st: CareerState, clubId: string, stage: Stage, apply: Apply): Scene | null {
  const games = of(st, clubId).filter((f) => f.group).sort((a, b) => a.round - b.round);
  if (!games.length) return null;
  const cup = competitionName(st, games[0]!.competitionId);
  const name = (id: string) => clubOf(st, id).identity.name;
  const rival = (f: Fixture) => (f.home === clubId ? f.away : f.home);
  const hard = games.map(rival).sort((a, b) => clubOf(st, b).ovr - clubOf(st, a).ovr)[0]!;
  const group = games[0]!.group!;
  const four = games[0]!.competitionId === 'libertadores';
  const team = (id: string) => ({ name: name(id), mine: id === clubId });
  const board: DrawBoard = four ? { title: `${cup} · Grupo ${group}`, groups: [{ name: `Grupo ${group}`, teams: [clubId, ...new Set(games.map(rival))].map(team) }] }
    : { title: `${cup} · Fase de liga`, groups: [{ name: 'En casa', teams: games.filter((f) => f.home === clubId).map((f) => team(f.away)) }, { name: 'Fuera', teams: games.filter((f) => f.away === clubId).map((f) => team(f.home)) }] };
  const clubs = new Set(st.season.fixtures.filter((f) => f.competitionId === games[0]!.competitionId && f.group).flatMap((f) => [f.home, f.away])).size;
  const n = st.season.year + seedOf(clubId);
  const script: Script = [
    { at: 'sorteo', night: true, with: ['presi', 'yo', 'leyenda'], shot: 'general', title: `Sorteo de la ${cup}`, sound: 'aplauso', say: fill(pickBy(DRAW_OPEN, n), { clubs: String(clubs) }) },
    { by: 'leyenda', shot: 'medio', say: pickBy(LEGEND_SAY, n) },
    { shot: 'general', say: four ? 'Van saliendo las bolas de vuestro grupo.' : 'Sale vuestro nombre. Ahora, los seis rivales, uno a uno.' },
    { by: 'presi', shot: 'medio', say: `${name(hard)}… Podía haber sido peor. No mucho, pero podía. Te esperan los micrófonos: di algo.`, ask: ASK },
  ];
  const beats = stage.play(script);
  beats[2]!.draw = board;
  return { big: true, beats, reply: answer(stage, apply) };
}
const ROUND: Record<number, string> = { 1: 'La final', 2: 'Semifinales', 4: 'Cuartos de final', 8: 'Octavos de final' };
/** Os ha tocado alguien nuevo en una eliminatoria. */
export function tieScene(st: CareerState, clubId: string, was: Set<Fixture>, stage: Stage): Scene | null {
  const f = of(st, clubId).find((x) => !x.group && !x.score && !was.has(x));
  if (!f) return null;
  const same = st.season.fixtures.filter((x) => x.competitionId === f.competitionId && x.round === f.round && !x.group);
  // Un cruce de ida y vuelta son dos partidos con los mismos clubes.
  const ties = new Set(same.map((x) => [x.home, x.away].sort().join())).size;
  const round = ROUND[ties] ?? 'Eliminatoria';
  const name = (id: string) => clubOf(st, id).identity.name;
  const other = f.home === clubId ? f.away : f.home;
  const gap = clubOf(st, other).ovr - clubOf(st, clubId).ovr;
  const beats = stage.play([
    { at: 'sorteo', night: true, with: ['leyenda', 'yo'], shot: 'general', title: round, sound: 'aplauso', say: `${competitionName(st, f.competitionId)}. ${pickBy(TIE_OPEN, st.season.year * 3 + f.round + seedOf(clubId))}` },
    { by: 'leyenda', shot: 'medio', say: `${name(f.home)}… contra… ${name(f.away)}.` },
    { by: 'yo', shot: 'cerca', say: gap > 3 ? 'Los favoritos son ellos. Mejor. Que carguen con eso.' : gap < -3 ? 'Todos van a decir que está hecho. Así se pierden estas noches.' : 'Está igualado. Lo decidirá un detalle, así que hay que cuidar todos.' },
  ]);
  beats[1]!.draw = { title: round, groups: [{ name: competitionName(st, f.competitionId), teams: [f.home, f.away].map((id) => ({ name: name(id), mine: id === clubId })) }] };
  return { big: ties <= 4, beats };
}
