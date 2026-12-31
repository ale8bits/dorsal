import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, Fixture, MatchState, Position, SheetEvent, Side } from '../../types/index.ts';
import { streamRng, type Rng } from '../core/rng.ts';
import type { Performance } from './matchday.ts';
import { teamSheet, type UserRole } from './squads.ts';
import { NEMESIS_ID } from './story.ts';
import { clubOf } from './world.ts';

const K = BALANCE_CONFIG.sheet;
const byMinute = (list: SheetEvent[]): SheetEvent[] => list.sort((a, b) => a.minute - b.minute);

/** Ficha de un partido jugado en el campo. */
export function liveSheet(m: MatchState): SheetEvent[] {
  const all = [...m.players, ...m.teams.local.replaced, ...m.teams.visitante.replaced];
  const name = (id: string | null | undefined) => all.find((p) => p.id === id)?.name;
  return byMinute(m.events.flatMap((e): SheetEvent[] => {
    if (e.type !== 'gol' && e.type !== 'amarilla' && e.type !== 'roja' && e.type !== 'cambio') return [];
    const other = name(e.type === 'cambio' ? e.outId : e.assistId);
    const me = m.userId !== null && [e.playerId, e.outId, e.assistId].includes(m.userId);
    return [{ minute: e.minute, side: e.side, type: e.type, who: name(e.playerId) ?? 'En propia puerta', ...(other ? { other } : {}), ...(me ? { me: true as const } : {}) }];
  }));
}

type Man = { id: string; name: string; position: Position };
/** Un partido simulado también tiene su ficha: goles, tarjetas y cambios que cuadran con el marcador y con lo tuyo. */
export function simulatedSheet(st: CareerState, f: Fixture, perf: Performance, userTeam: string, role: UserRole): SheetEvent[] {
  const rng: Rng = streamRng(st.seed, 'match', 500_000 + st.season.year * 100 + st.season.cursor);
  const out: SheetEvent[] = [];
  const minute = (from = 1, to = 90) => from + Math.floor(rng() * (to - from + 1));
  const chance = (p: Man, table: Record<string, number>) => table[p.position] ?? table.otros!;
  (['local', 'visitante'] as const).forEach((side: Side, i) => {
    const clubId = i === 0 ? f.home : f.away;
    const mine = clubId === userTeam && perf.minutes > 0;
    const sheet = teamSheet(st, clubOf(st, clubId), mine ? role : clubId === userTeam ? 'fuera' : null, false);
    const starters: Man[] = sheet.starters.filter((p) => p !== null);
    const bench: Man[] = sheet.bench.filter((p) => p.id !== st.player.id);
    const user = st.player.id;
    const me = [...starters, ...sheet.bench].find((p) => p.id === user);
    const enters = me && !starters.includes(me) ? Math.max(1, 90 - perf.minutes) : 0;
    const leaves = me && enters === 0 && perf.minutes < 90 ? perf.minutes : 90;
    // Quién está en el campo y entre qué minutos.
    const spans = new Map<Man, [number, number]>(starters.map((p) => [p, [1, p.id === user ? leaves : 90]]));
    const swap = (from: Man, to: Man, at: number) => {
      spans.set(from, [spans.get(from)![0], at]);
      spans.set(to, [at, 90]);
      out.push({ minute: at, side, type: 'cambio', who: to.name, other: from.name, ...(from.id === user || to.id === user ? { me: true as const } : {}) });
    };
    const field = () => starters.filter((p) => p.position !== 'POR' && p.id !== user && spans.get(p)![1] === 90);
    const take = (list: Man[]) => list[Math.floor(rng() * list.length)];
    const fresh = (like: Man) => { const at = bench.findIndex((p) => p.position === like.position); const ok = at >= 0 ? at : bench.findIndex((p) => p.position !== 'POR'); return ok >= 0 ? bench.splice(ok, 1)[0] : undefined; };
    if (me && mine && !perf.red) {
      if (enters) { const from = take(field()); if (from) swap(from, me, enters); }
      else if (leaves < 90) { const to = fresh(me); if (to) swap(me, to, leaves); }
    } else if (me && enters) { const from = take(field()); if (from) swap(from, me, enters); }
    for (const from of K.subs) { const who = take(field()); const to = who && fresh(who); if (who && to) swap(who, to, minute(from, from + 14)); }
    // Tarjetas.
    if (me && (perf.red || perf.yellow)) {
      const [a, b] = spans.get(me)!;
      const at = perf.red ? b : minute(a, b);
      if (perf.red) spans.set(me, [a, at]);
      out.push({ minute: at, side, type: perf.red ? 'roja' : 'amarilla', who: me.name, me: true });
    }
    for (const [p, [a, b]] of spans) if (p.id !== user && rng() < chance(p, K.yellow)) out.push({ minute: minute(a, b), side, type: 'amarilla', who: p.name });
    // Goles: primero los tuyos, luego el resto según el puesto.
    const pickBy = (at: number, table: Record<string, number>, not?: Man): Man | undefined => {
      const list = [...spans].filter(([p, [a, b]]) => p.name !== not?.name && p.id !== user && p.id !== NEMESIS_ID && at >= a && at <= b).map(([p]) => p);
      let r = rng() * list.reduce((sum, p) => sum + chance(p, table), 0);
      return list.find((p) => (r -= chance(p, table)) <= 0) ?? list.at(-1);
    };
    for (let g = 0; g < perf.score[i]!; g++) {
      const [a, b] = me ? spans.get(me) ?? [1, 90] : [1, 90];
      const scored = me !== undefined && mine && g < perf.goals;
      const helped = me !== undefined && mine && !scored && g < perf.goals + perf.assists;
      const at = scored || helped ? minute(a, b) : minute();
      const who = scored ? me : pickBy(at, K.goal);
      const other = helped ? me : rng() < K.assisted ? pickBy(at, K.assist, who) : undefined;
      if (who) out.push({ minute: at, side, type: 'gol', who: who.name, ...(other ? { other: other.name } : {}), ...(scored || helped ? { me: true as const } : {}) });
    }
  });
  return byMinute(out);
}
