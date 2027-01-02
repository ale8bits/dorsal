import { BALANCE_CONFIG } from '../../config/balance.ts';
import { TALE } from '../../config/tales.ts';
import type { AttributeKey, CareerState, DramaEffects, DramaEvent } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { clubOf, draw, pick, pushLog } from './world.ts';
import { audienceFactor } from './social.ts';
import { note, recruit } from './memory.ts';
import { advise } from './protege.ts';
import { sponsorFactor } from './life.ts';
import { leanByChoice } from './persona.ts';
import { overall } from './rating.ts';
import { train } from './week.ts';

const D = BALANCE_CONFIG.drama;
const BRANDS = ['Volta Sport', 'Refrescos Nube', 'Banco Marea', 'Relojes Órbita', 'Botas Rayo', 'Café Andén', 'Móvil Eco', 'Aerolínea Sur'];

/** Marca que toca evento; cuál, lo decide `chooseEvent` con el catálogo que pasa `app`. */
export function rollDrama(st: CareerState): void {
  if (st.dramaCooldown > 0) { st.dramaCooldown--; return; }
  if (draw(st, 'drama')() < D.chancePerWeek * 1.6) st.pendingDecision = { eventId: '', who: '' };
}

export function chooseEvent(st: CareerState, events: readonly DramaEvent[]): void {
  if (!st.pendingDecision || st.pendingDecision.eventId) return;
  const rng = draw(st, 'drama');
  const { player } = st;
  const possible = events.filter((e) => !e.when
    || (e.when === 'coach-low' && player.relationships.coach < BALANCE_CONFIG.relationships.coachStarterThreshold)
    || (e.when === 'lineage' && st.lineage !== undefined)
    || (e.when === 'form-low' && player.form < -0.3) || (e.when === 'form-high' && player.form > 0.45));
  // Lo que encaja con tu momento pesa triple.
  // Y lo que ya te pasó hace poco no vuelve mientras quede algo nuevo.
  const fresh = possible.filter((e) => !st.asked?.includes(e.id));
  const bag = (fresh.length ? fresh : possible).flatMap((e) => (e.when ? [e, e, e] : [e]));
  const event = pick(rng, bag);
  st.asked = [...(st.asked ?? []).filter((x) => x !== event.id), event.id].slice(-BALANCE_CONFIG.talks.memory);
  st.pendingDecision = { eventId: event.id, who: pick(rng, clubOf(st, player.clubId).squad).name };
  st.dramaCooldown = D.cooldownWeeks;
}

/** Pone nombres en los huecos de un texto de evento. */
export function fillEvent(st: CareerState, text: string): string {
  const d = st.pendingDecision;
  const values: Record<string, string> = { ago: 'un tiempo', ...d?.vars, who: d?.who ?? '', club: clubOf(st, st.player.clubId).identity.name, parent: st.lineage?.ancestors.at(-1)?.name ?? '' };
  return text.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);
}

export function resolveDecision(st: CareerState, event: DramaEvent, option: number): string | null {
  const chosen = event.options[option];
  if (!chosen || st.pendingDecision?.eventId !== event.id) return null;
  const [title, label, result] = [event.title, chosen.label, chosen.result].map((t) => fillEvent(st, t)) as [string, string, string];
  applyEffects(st, chosen.effects);
  leanByChoice(st, chosen.effects);
  st.pendingDecision = null;
  note(st, `${title}: ${label}. ${result}`);
  pushLog(st, `🗞️ ${title}: ${result}`);
  return result;
}

/** Lo aprendido se queda. Un portero aprende a parar donde otros aprenden a tirar, regatear o entrar. */
function study(st: CareerState, learn: NonNullable<DramaEffects['learn']>): void {
  const p = st.player;
  const rate = overall(p.attributes, p.archetype) >= p.potential ? TALE.capped : 1;
  for (const [k, by] of Object.entries(learn) as [AttributeKey, number][]) {
    const key = p.position === 'POR' && ['finishing', 'dribbling', 'tackling'].includes(k) ? 'goalkeeping' : k;
    p.attributes[key] = clamp(p.attributes[key] + by * rate, BALANCE_CONFIG.rating.attributeMin, BALANCE_CONFIG.rating.attributeMax);
  }
}
export function applyEffects(st: CareerState, effects: DramaEffects): void {
  const p = st.player;
  const { form, money, sponsor, training, recruit: signs, mentor, energy, morale, charisma, reputation, learn, ...relations } = effects;
  for (const [key, by] of Object.entries(relations) as [keyof typeof relations, number][]) {
    p.relationships[key] = clamp(p.relationships[key] + by, 0, 100);
  }
  p.energy = clamp(p.energy + (energy ?? 0), 0, 100);
  p.morale = clamp(p.morale + (morale ?? 0), 0, 100);
  p.charisma = clamp(p.charisma + (charisma ?? 0), 0, 100);
  p.reputation = clamp(p.reputation + (reputation ?? 0), 0, 100);
  p.form = clamp(p.form + (form ?? 0), -1, 1);
  if (money) p.bank = Math.max(0, Math.round(p.bank + money * st.contract.weeklyWage));
  if (learn) study(st, learn);
  if (signs) recruit(st);
  if (mentor) advise(st, mentor);
  if (training) train(st, 'tactica', 2);
  if (sponsor && p.sponsors.length < 4) {
    const rng = draw(st, 'drama');
    const brand = pick(rng, BRANDS.filter((b) => !p.sponsors.some((s) => s.brand === b)));
    p.sponsors.push({ id: `s${st.rngSteps.drama}`, brand, pay: Math.round((20 + st.contract.weeklyWage * (0.1 + p.charisma / 400 + p.reputation / 500)) * sponsorFactor(st) * audienceFactor(st)) });
  }
}
