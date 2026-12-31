import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, SkillId, SkillRule, Skills } from '../../types/index.ts';
import { userOvr } from './world.ts';

const S = BALANCE_CONFIG.skills;
export const RULES: Record<SkillId, SkillRule> = S.rules;
export const skillsOf = (st: CareerState): Skills => (st.skills ??= { points: S.startPoints, known: [], on: [] });
/** Huecos: dos al empezar y uno más en cada escalón de OVR. */
export const skillSlots = (st: CareerState): number => S.slots + S.slotOvr.filter((o) => userOvr(st) >= o).length;
export const equipped = (st: CareerState): SkillId[] => (st.skills?.on ?? []).slice(0, skillSlots(st));
export function givePoints(st: CareerState, n: number): void { skillsOf(st).points += n; }

/** Aprende, o si ya la sabe la lleva o la deja. */
export function useSkill(st: CareerState, id: string): { ok: true } | { ok: false; reason: string } {
  const rule = RULES[id as SkillId];
  if (!rule) return { ok: false, reason: 'Esa jugada no existe.' };
  const s = skillsOf(st);
  const skill = id as SkillId;
  if (!s.known.includes(skill)) {
    if (st.player.attributes[rule.key] < rule.min) return { ok: false, reason: 'Todavía no tienes el nivel que pide.' };
    if (s.points < 1) return { ok: false, reason: 'No te quedan puntos. Ganas uno por temporada y por cada tres objetivos seguidos.' };
    s.points--;
    s.known.push(skill);
    if (s.on.length < skillSlots(st)) s.on.push(skill);
    return { ok: true };
  }
  if (s.on.includes(skill)) s.on = s.on.filter((x) => x !== skill);
  else if (s.on.length >= skillSlots(st)) return { ok: false, reason: 'No te caben más: quita una primero.' };
  else s.on.push(skill);
  return { ok: true };
}
