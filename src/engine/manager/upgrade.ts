import type { CareerState, ManagerState } from '../../types/index.ts';
import { emptyAcademy, openAcademy } from './academy.ts';
import { dice, dt, myClub } from './core.ts';
import { signSquad } from './finance.ts';
import { syncShape } from './shape.ts';
import { freshCandidates, openStaff } from './staff.ts';
import { newPlan } from './tactics.ts';
import { newPress } from './events.ts';
import { newTrade, stockFree } from './trade.ts';

/** Partidas de mánager guardadas antes de que existieran la pizarra, los ayudantes o el mercado: se completan al abrirlas. */
export function upgradeManager(st: CareerState): void {
  if (!st.manager) return;
  const m = dt(st);
  const old = m as Partial<ManagerState>;
  const club = myClub(st);
  if (!old.plan) m.plan = newPlan(m.style);
  old.shape ??= {}; old.staff ??= []; old.hire ??= []; old.talks ??= 0;
  old.trade ??= newTrade(); old.press ??= newPress();
  if (club?.squad.some((q) => !m.deals[q.id])) signSquad(st, club);
  syncShape(st);
  stockFree(st, dice(st));
  if (!old.academy) { m.academy = emptyAcademy(); if (club) openAcademy(st, club, dice(st)); }
  if (club && !m.staff.length) openStaff(st, club, dice(st)); else if (!m.hire.length) freshCandidates(st, dice(st));
}
