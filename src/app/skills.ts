import { CELEBRATIONS } from '../data/celebrations.ts';
import { SKILLS } from '../data/skills.ts';
import { ROLES } from '../config/roles.ts';
import { roleOf } from '../engine/career/roles.ts';
import { RULES, skillSlots, skillsOf } from '../engine/career/skills.ts';
import type { CareerState, SkillId } from '../types/index.ts';
import { ATTRIBUTE_NAMES } from './views.ts';

export function skillsView(st: CareerState) {
  const s = skillsOf(st);
  return {
    celebrations: CELEBRATIONS.map((c) => ({ ...c, on: c.id === (st.player.celebration ?? 'brazos') })),
    points: s.points, slots: skillSlots(st), used: s.on.length,
    list: // Las de tu puesto, y las que ya supieras de otro.
    [...new Set<SkillId>([...ROLES[roleOf(st)].skills, ...s.known])].map((id) => {
      const rule = RULES[id];
      const has = Math.floor(st.player.attributes[rule.key]);
      const known = s.known.includes(id);
      return { id, ...SKILLS[id], known, on: s.on.includes(id), able: has >= rule.min, need: `${ATTRIBUTE_NAMES[rule.key]} ${has}/${rule.min}` };
    }),
  };
}
