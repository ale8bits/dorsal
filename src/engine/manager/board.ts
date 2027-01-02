import { MANAGER } from '../../config/manager.ts';
import type { CareerState, Fixture } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { standings } from '../career/schedule.ts';
import { isDerby } from '../career/story.ts';
import { clubOf } from '../career/world.ts';
import { dt, expected, myClub, note, pct, standing } from './core.ts';
import { leaveClub } from './jobs.ts';

const B = MANAGER.board;

/** Tu partido visto desde el palco y desde la grada: cuenta lo que se esperaba, no solo el resultado. */
export function judgeMatch(st: CareerState, f: Fixture, neutral: boolean): void {
  const m = dt(st);
  const club = myClub(st);
  if (!club || !f.score) return;
  const home = f.home === club.id;
  const other = clubOf(st, home ? f.away : f.home);
  const [gf, ga] = home ? f.score : [f.score[1], f.score[0]];
  const sign = gf === ga ? (f.penalties ? (f.penalties === club.id ? 1 : -1) : 0) : Math.sign(gf - ga);
  const swing = (sign + 1) / 2 - expected(standing(st, club), other.ovr, neutral ? null : home);
  const derby = isDerby(f.home, f.away) ? B.derby : 1;
  m.board = pct(m.board + swing * B.match);
  m.fans = pct(m.fans + swing * B.fansMatch * derby + (Math.abs(gf - ga) >= B.rout.goals ? sign * B.rout.fans : 0));
  m.form = [sign, ...m.form].slice(0, 10);
  if (home) {
    m.homeRun = sign > 0 ? m.homeRun + 1 : 0;
    if (m.homeRun >= B.homeRun.from) m.fans = pct(m.fans + B.homeRun.fans);
  }
  m.fame = pct(m.fame + swing * MANAGER.fameMoves.match);
  const stint = m.stints.at(-1)!;
  stint.played++;
  if (sign > 0) stint.won++; else if (sign < 0) stint.lost++; else stint.drawn++;
  if (m.ultimatum) { m.ultimatum.left--; m.ultimatum.got += sign > 0 ? 3 : sign === 0 ? 1 : 0; }
}
/** Cada pocas jornadas la directiva mira la tabla y las cuentas. */
export function boardReview(st: CareerState): void {
  const m = dt(st);
  const club = myClub(st);
  const goal = m.goals.find((g) => g.id === 'liga');
  if (!club || !goal) return;
  const table = standings(st, club.competitionId);
  const row = table.find((r) => r.clubId === club.id)!;
  if (row.played < B.review.every || row.played % B.review.every) return;
  const gap = goal.target - (table.indexOf(row) + 1);
  // Ir donde se espera ya cuenta un poco a favor.
  m.board = pct(m.board + clamp((gap + (gap >= 0 ? 1 : 0)) * B.review.perPlace, -B.review.max, B.review.max) + (m.money.balance < 0 ? B.review.debt : 0));
}
/** Ultimátum por debajo del 35 %; a la calle por debajo del 20 % o si no lo superas. Devuelve si te han echado. */
export function verdict(st: CareerState, rng: Rng): boolean {
  const m = dt(st);
  if (!m.clubId) return false;
  const fresh = m.stints.at(-1)!.played < B.grace;
  const u = m.ultimatum;
  if (u && u.got >= u.need) {
    m.ultimatum = null;
    m.board = Math.max(m.board, B.saved);
    note(st, 'ultimatum-ok');
  } else if (u && u.got + u.left * 3 < u.need) { leaveClub(st, 'despedido', rng); return true; }
  if (fresh) return false;
  if (m.board < B.sack) { leaveClub(st, 'despedido', rng); return true; }
  if (m.board < B.ultimatum && !m.ultimatum) {
    m.ultimatum = { left: B.trial.matches, need: Math.ceil(B.trial.matches * B.trial.rate), got: 0 };
    note(st, 'ultimatum', { need: String(m.ultimatum.need), left: String(B.trial.matches) });
  }
  return false;
}
