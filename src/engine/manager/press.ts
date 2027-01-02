import { PRESS } from '../../config/press.ts';
import type { CareerState, Fixture, ManagerState, Press, QuestionId, SheetEvent, Side, Tone } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import { CONTINENTAL, standings } from '../career/schedule.ts';
import { matchStory } from '../career/matchstory.ts';
import { isDerby } from '../career/story.ts';
import { clubOf, pick } from '../career/world.ts';
import type { Rng } from '../core/rng.ts';
import { benches, dt, expected, myClub } from './core.ts';
import { applyEffect, expireMail, letter, maybeEvent } from './events.ts';
import { isNation } from './nation.ts';
import { pickEleven, shapeOf } from './lineup.ts';
import type { Played } from './shape.ts';
import { crowdTalks, post, tell } from './social.ts';
import { rankIn, windowOf } from './trade.ts';

const nameOf = (st: CareerState, id: string): string => clubOf(st, id).identity.name;
const rivalOf = (f: Fixture, mine: string): string => (f.home === mine ? f.away : f.home);

/** Cada vez que sale un tema se pregunta de otra forma. */
function worded(m: ManagerState, p: Press): Press { const asked = (m.press.asked ??= {}); const key = p.story ? `tras-${p.story}` as const : p.id; const n = asked[key] ?? 0; asked[key] = n + 1; return { ...p, n }; }
/** Lo que te preguntan antes del partido. */
function before(st: CareerState, f: Fixture, rng: Rng): Press {
  const m = dt(st);
  const club = myClub(st)!;
  const rival = clubOf(st, rivalOf(f, club.id));
  const vars: Record<string, string> = { rival: rival.identity.name };
  const list: Press[] = [];
  const ask = (id: QuestionId, more: Record<string, string> = {}, who?: string) => list.push({ id, when: 'previa', vars: { ...vars, ...more }, ...(who ? { who } : {}) });
  const run = m.form.findIndex((r) => r <= 0);
  const dry = m.form.findIndex((r) => r > 0);
  const wins = run < 0 ? m.form.length : run;
  const without = dry < 0 ? m.form.length : dry;
  if (isDerby(f.home, f.away)) return { id: 'derbi', when: 'previa', vars };
  if (m.ultimatum) ask('ultimatum');
  if (wins >= 3) ask('racha', { n: String(wins) });
  if (without >= 4) ask('crisis', { n: String(without) });
  if (CONTINENTAL.includes(f.competitionId)) ask('europa');
  const eleven = pickEleven(m, club);
  const out = club.squad.filter((q) => shapeOf(m, q.id).out);
  if (out.length >= 3) ask('bajas', { n: String(out.length) });
  const star = club.squad.find((q) => rankIn(club, q) < 6 && !eleven.includes(q) && !out.includes(q));
  if (star) ask('suplente', { who: star.name }, star.id);
  const fresh = m.notes.find((n) => n.id === 'llega');
  const signed = fresh && club.squad.find((q) => q.name === fresh.vars.who);
  if (signed) ask('fichaje', { who: signed.name }, signed.id);
  const e = expected(club.ovr, rival.ovr, f.home === club.id);
  if (e > 0.62) ask('favorito'); else if (e < 0.38) ask('pequeno');
  const table = isNation(st) ? [] : standings(st, club.competitionId);
  if (table[0]?.clubId === club.id && table[0].played >= 5) ask('lider');
  ask('rutina');
  return pick(rng, list);
}
/** Al llegar a la semana de un partido: imprevisto, prensa y cartas. */
export function openWeek(st: CareerState, f: Fixture, rng: Rng): void {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return;
  maybeEvent(st, f, rng);
  m.press.press = rng() < PRESS.press || isDerby(f.home, f.away) ? worded(m, before(st, f, rng)) : null;
  const played = m.stints.at(-1)!.played;
  const goal = m.goals.find((g) => g.id === 'liga');
  if (played > 0 && played % PRESS.letterEvery === 0 && goal && goal.now > 0) {
    letter(st, 'balance', { say: goal.now <= goal.target ? 'Estamos contentos con lo que vemos.' : m.board < 45 ? 'Esto no es lo que hablamos.' : 'Esperamos algo más, pero confiamos en ti.', place: String(goal.now), target: String(goal.target), board: String(Math.round(m.board)) });
    const kid = m.academy.kids.find((k) => k.ovr >= club.ovr - 9);
    if (kid) letter(st, 'cantera', { who: kid.name });
  }
  const w = windowOf(st);
  if (!isNation(st) && w.open && w.which === 'invierno' && !m.press.inbox.some((x) => x.id === 'mercado' && x.date.year === st.date.year)) {
    letter(st, 'mercado', { cash: String(m.money.transfers), n: String(w.left) });
    const n = club.squad.filter((q) => !m.deals[q.id]?.loan && (m.deals[q.id]?.until ?? 9999) <= st.season.year + 1).length;
    if (n) letter(st, 'contratos', { n: String(n) });
  }
}
/** Lo que se habla después: la grada, tu palabra y los micrófonos. */
export function closeMatch(st: CareerState, f: Fixture, sign: number, played: Played, sheet: readonly SheetEvent[], side: Side, rng: Rng): void {
  const m = dt(st);
  const club = myClub(st);
  if (!club || !f.score) return;
  const rival = nameOf(st, rivalOf(f, club.id));
  const score = `${f.score[0]}-${f.score[1]}`;
  const gap = Math.abs(f.score[0] - f.score[1]);
  const rated = [...played.ratings].map(([id, rating]) => ({ q: club.squad.find((x) => x.id === id), rating })).filter((x) => x.q && (played.minutes.get(x.q.id) ?? 0) >= 30).sort((a, b) => b.rating - a.rating);
  const goals = new Map<string, number>();
  for (const e of sheet) if (e.side === side && e.type === 'gol' && club.squad.some((q) => q.name === e.who)) goals.set(e.who, (goals.get(e.who) ?? 0) + 1);
  const top = [...goals].sort((a, b) => b[1] - a[1])[0];
  crowdTalks(st, { sign, gap, rival, score, best: rated[0]?.q?.name ?? null, worst: rated.at(-1)?.q?.name ?? null, scorer: top ? { name: top[0], goals: top[1] } : null }, rng);
  const { vow } = m.press;
  if (vow && sign !== 0) {
    applyEffect(st, PRESS.vow[vow.tone][sign > 0 ? 0 : 1]);
    if (vow.tone !== 'calma') post(st, sign > 0 ? 'palabra-ok' : 'palabra-mal', { dt: m.name, rival, score }, rng);
  }
  m.press.vow = null;
  const best = rated[0];
  const id: QuestionId = sign > 0 ? (gap >= PRESS.rout ? 'goleada' : best && best.rating >= 8.2 && rng() < 0.25 ? 'figura' : 'victoria') : sign < 0 ? (gap >= PRESS.rout ? 'paliza' : 'derrota') : 'empate';
  const told = matchStory(sheet, f.score, side, f.penalties ? f.penalties === club.id : null);
  m.press.press = rng() < PRESS.press ? worded(m, { id, when: 'despues', ...(told.id && id !== 'figura' ? { story: told.id } : {}), vars: { rival, score, when: told.when, who: best?.q?.name ?? '' }, ...(id === 'figura' ? { who: best!.q!.id } : {}) }) : null;
}
/** Tu respuesta a los micrófonos. Lo de antes del partido se mide después. */
export function answerPress(st: CareerState, tone: Tone, say: string, rng: Rng): OfferResult {
  const m = dt(st);
  const p = m.press.press;
  if (!p || !PRESS.tones[tone]) return { ok: false, reason: 'La rueda de prensa ya terminó.' };
  applyEffect(st, PRESS.tones[tone][p.when]);
  if (p.who && PRESS.about.includes(p.id)) applyEffect(st, { who: PRESS.whoTone[tone] }, [p.who]);
  if (p.when === 'previa') { const f = m.press; f.vow = { tone, rival: p.vars.rival ?? '' }; }
  if (tone === 'pulla' || rng() < 0.5) post(st, 'rueda', { dt: m.name, say }, rng);
  m.press.press = null;
  return { ok: true };
}
export function skipPress(st: CareerState): void { dt(st).press.press = null; }

/** Lo que pasa en el resto del fútbol en esta fecha. */
export function worldNews(st: CareerState, fixtures: readonly Fixture[], league: boolean): void {
  const m = dt(st);
  const known = new Map(benches(st).map((c) => [c.id, c]));
  const mine = myClub(st)?.competitionId;
  let big: { f: Fixture; gap: number } | null = null;
  let shock: { f: Fixture; gap: number } | null = null;
  for (const f of fixtures) {
    if (!f.score || f.home === m.clubId || f.away === m.clubId) continue;
    const [h, a] = [known.get(f.home), known.get(f.away)];
    if (!h || !a) continue;
    const gap = Math.abs(f.score[0] - f.score[1]);
    if (gap >= 5 && gap > (big?.gap ?? 0)) big = { f, gap };
    const under = f.score[0] > f.score[1] ? a.ovr - h.ovr : f.score[1] > f.score[0] ? h.ovr - a.ovr : 0;
    if (under >= 9 && under > (shock?.gap ?? 0)) shock = { f, gap: under };
  }
  const story = (id: 'goleada' | 'sorpresa', f: Fixture) => { const home = f.score![0] > f.score![1]; const win = home ? f.home : f.away; tell(st, id, win, { club: nameOf(st, win), other: nameOf(st, home ? f.away : f.home), score: `${f.score![0]}-${f.score![1]}` }); };
  if (big) story('goleada', big.f);
  if (shock) story('sorpresa', shock.f);
  if (!league) return;
  for (const id of new Set([...(mine ? [mine] : []), 'laliga', 'premier', 'seriea', 'bundesliga'])) {
    const first = standings(st, id)[0];
    if (!first || first.played < 4 || m.press.leaders[id] === first.clubId) continue;
    const had = m.press.leaders[id] !== undefined;
    m.press.leaders[id] = first.clubId;
    if (had) tell(st, 'lider', first.clubId, { club: nameOf(st, first.clubId), competition: id });
  }
}
export function turnPress(st: CareerState, rng: Rng): void { if (dt(st).clubId) expireMail(st, rng); }
