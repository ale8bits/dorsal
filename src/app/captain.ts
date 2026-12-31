import { CAPTAIN } from '../config/captain.ts';
import { REFEREE_STYLES, refereeName } from '../data/referees.ts';
import { captainCall } from '../engine/match/captain.ts';
import type { CaptainMove, CareerState, MatchEvent, MatchState } from '../types/index.ts';
import { clubView, matchVisuals } from './views.ts';
import { clubOf } from '../engine/career/world.ts';
import { lookOf } from '../engine/career/squads.ts';
import { rival } from '../engine/match/geometry.ts';
import { find } from './films.ts';

export { captainMove, flipCoin, pickSide } from '../engine/match/captain.ts';
/** ¿Falta el sorteo de campo? */
export const tossDue = (m: MatchState): boolean => m.captain !== undefined && m.tick === 0 && !m.captain.toss?.pick;

const person = (name: string, look: { skin: number; hair: number; hairColor: number }, shirt: string, trim: string, jersey: number) => ({ name, look, shirt, trim, jersey });
/** Las caras que se ven: tú, el árbitro y el otro capitán. */
function cast(st: CareerState, m: MatchState) {
  const c = m.captain!;
  const v = matchVisuals(st, m);
  const other = m.players.filter((p) => p.side !== c.side && p.position !== 'POR').sort((a, b) => b.skill.positioning - a.skill.positioning)[0]!;
  const you = m.players.find((p) => p.id === m.userId)!;
  const who = refereeName(m.referee?.who ?? 0);
  return {
    you: person(st.player.name, you.look, v.kits[c.side].primary, v.kits[c.side].secondary, you.jersey),
    referee: person(who, lookOf(who), '#ffd23f', '#15181c', 0),
    other: person(other.name, other.look, v.kits[other.side].primary, v.kits[other.side].secondary, other.jersey),
  };
}
export function tossView(st: CareerState, m: MatchState) {
  const c = m.captain!;
  const t = c.toss;
  const mine = clubView(clubOf(st, m.teams[c.side].clubId)).name;
  const other = clubView(clubOf(st, m.teams[rival(c.side)].clubId)).name;
  const night = matchVisuals(st, m).light === 'noche';
  const against = night ? 'el viento en contra' : 'el sol de cara';
  const text = !t ? 'El árbitro saca la moneda. Eres el capitán: ¿qué pides?'
    : t.won ? (t.pick ? (t.pick === 'saque' ? `${mine} saca de centro.` : `${other} saca, pero arranca con ${against}.`) : `¡Salió ${t.fell}! Eliges tú.`)
      : `Salió ${t.fell}. Elige ${other}: ${t.pick === 'saque' ? 'se quedan el saque.' : `prefieren campo. Sacas tú, pero con ${against}.`}`;
  return {
    ...cast(st, m), title: 'Sorteo de campo', text, coin: t?.fell ?? null, done: t?.pick !== undefined,
    options: !t ? [{ id: 'cara', label: 'Cara', sub: '' }, { id: 'cruz', label: 'Cruz', sub: '' }]
      : t.pick ? [{ id: 'jugar', label: 'A jugar', sub: '' }]
        : [{ id: 'saque', label: 'Sacar de centro', sub: 'El balón es tuyo desde el primer segundo' }, { id: 'campo', label: 'Elegir campo', sub: `El rival arranca con ${against}: −${CAPTAIN.sun} de energía` }],
  };
}
export type TossView = ReturnType<typeof tossView>;

export function callView(st: CareerState, m: MatchState, events: MatchEvent[]) {
  const kind = captainCall(m, events);
  if (!kind) return null;
  const c = m.captain!;
  const people = cast(st, m);
  const style = REFEREE_STYLES[m.referee?.style ?? 'normal'];
  if (kind === 'rina') {
    const fight = events.find((e) => e.type === 'rina')!;
    const inside = [fight.playerId, fight.against].includes(m.userId);
    const mate = find(m, find(m, fight.playerId)?.side === c.side ? fight.playerId : fight.against);
    const booked = events.some((e) => (e.type === 'roja' || e.type === 'amarilla') && e.side === c.side && e.playerId !== m.userId);
    return {
      kind, ...people, title: '¡Se encaran!', text: inside ? 'Estás en medio de la bronca y llevas el brazalete. Todos te miran.' : `${mate?.name ?? 'Tu compañero'} está fuera de sí y tú llevas el brazalete.`,
      options: [
        { id: 'calmar', label: inside ? 'Calmar a los tuyos' : 'Sujetarlo', sub: booked ? 'Si llegas a tiempo, se libra de la tarjeta' : 'Que nadie haga una tontería' },
        { id: 'encararse', label: 'Dar la cara', sub: 'Los tuyos se encienden; puedes ver la amarilla' },
        { id: 'apartarse', label: 'No meterte', sub: 'Que lo arregle el árbitro' },
      ] as { id: CaptainMove; label: string; sub: string }[],
    };
  }
  const card = events.find((e) => (e.type === 'roja' || e.type === 'amarilla') && e.side === c.side)!;
  const mine = card.playerId === m.userId;
  return {
    kind, ...people, title: 'Habla el capitán', text: `${card.type === 'roja' ? 'Roja' : 'Amarilla'} ${mine ? 'para ti' : `para ${find(m, card.playerId)?.name ?? 'un compañero'}`}. ${people.referee.name}: ${style.text}. Te escuchará ${c.talks === 1 ? 'una vez más' : `${c.talks} veces`}.`,
    options: [
      { id: 'respeto', label: 'Hablarle con respeto', sub: 'Si te escucha, será más blando con los tuyos' },
      { id: 'protestar', label: 'Protestar', sub: 'Puede compensar con el rival… o sacarte amarilla' },
      { id: 'callar', label: 'Seguir jugando', sub: 'Guardas la charla para después' },
    ] as { id: CaptainMove; label: string; sub: string }[],
  };
}
export type CallView = NonNullable<ReturnType<typeof callView>>;

export const callResult = (move: CaptainMove, ok: boolean, calmed: boolean, booked: boolean): string | null => {
  if (move === 'callar' || move === 'apartarse') return null;
  if (move === 'respeto') return ok ? 'El árbitro asiente: os da un poco de aire' : 'No quiere hablar: «Juegue, capitán»';
  if (move === 'protestar') return ok ? 'Se lo piensa… y ahora mira al rival' : booked ? 'Amarilla por protestar' : 'Ni caso';
  if (move === 'calmar') return ok ? (calmed ? '¡Llegaste a tiempo! Se libra de la tarjeta' : 'Los tuyos se calman') : booked ? 'Te metiste en medio y viste la amarilla' : 'No llegaste a tiempo';
  return ok ? 'Los tuyos se vienen arriba' : 'Se vienen arriba… pero ves la amarilla';
};
