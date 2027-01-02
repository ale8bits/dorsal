import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, PostKind, Reply, ReplyId, Social } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import type { Performance } from './matchday.ts';
import { draw, pushLog } from './world.ts';

const S = BALANCE_CONFIG.social;
export const socialOf = (st: CareerState): Social => (st.social ??= { followers: S.start, change: 0, feed: [], posted: null, heat: 0 });
/** Seguidores que corresponden a tu fama: crecen en escala, no en línea. */
const reach = (st: CareerState): number => S.start * Math.exp(st.player.reputation * S.growth);
/** Las marcas pagan más a quien tiene público. */
export const audienceFactor = (st: CareerState): number => 1 + Math.log10(Math.max(1, socialOf(st).followers / S.start)) * S.sponsorPerDecade;
/** Lo que pagan por un anuncio tuyo. */
export const adPay = (st: CareerState): number => Math.round(S.ad.base + socialOf(st).followers * S.ad.perFollower);

function reply(st: CareerState, rng: () => number, id: ReplyId, tone: Reply['tone']): Reply {
  return { id, line: Math.floor(rng() * 1000), fan: Math.floor(rng() * 1000), likes: Math.max(1, Math.round(socialOf(st).followers * (0.002 + rng() * 0.02))), tone };
}
/** Cuanto más cerca del techo, más cuesta sumar gente nueva. */
const move = (s: Social, by: number): void => {
  const room = clamp(1 - s.followers / S.ceiling, 0, 1);
  const n = Math.round(clamp(by > 0 ? by * room : by, -s.followers * 0.5, 2e7));
  s.followers = Math.min(S.ceiling, s.followers + n);
  s.change += n;
};

/** La afición reacciona a tu partido y se abre una publicación nueva. */
export function reactToMatch(st: CareerState, perf: Performance, diff: number): void {
  const s = socialOf(st);
  const rng = draw(st, 'drama');
  s.change = 0;
  s.posted = null;
  s.heat = clamp(s.heat - S.cool, 0, 100);
  const played = perf.minutes > 0;
  const pull = Math.max(0, reach(st) - s.followers) * S.pull;
  move(s, played ? pull * clamp(perf.rating - 5, 0.2, 4) + s.followers * ((perf.rating - 6.2) * 0.004 + perf.goals * 0.006) : pull * 0.2);
  const list: Reply[] = [];
  const add = (id: ReplyId, tone: Reply['tone']) => list.push(reply(st, rng, id, tone));
  if (!played) add('banquillo', 0);
  else {
    if (perf.red) add('roja', -1);
    if (perf.goals) add('gol', 1);
    if (perf.assists) add('asistencia', 1);
    if (perf.rating >= 8) add('crack', 1); else if (perf.rating < 5.8) add('mal', -1); else add('normal', 0);
  }
  add(diff > 0 ? 'victoria' : diff < 0 ? 'derrota' : 'normal', diff > 0 ? 1 : diff < 0 ? -1 : 0);
  s.feed = [...list, ...s.feed].slice(0, S.feed);
  // Demasiado ruido espanta a las marcas.
  if (s.heat >= S.heatLimit && st.player.sponsors.length && rng() < S.dropChance) {
    st.player.sponsors.pop();
    s.heat -= 30;
    st.lastReport?.notes.push('📱 Un patrocinador rompe contigo por la polémica en redes.');
    pushLog(st, '📱 Pierdes un patrocinador por la polémica en redes.');
  }
}

/** Publica algo. Cada tono tiene lo suyo; picar es la única apuesta de verdad. */
export function publish(st: CareerState, kind: PostKind): { ok: true } | { ok: false; reason: string } {
  const s = socialOf(st);
  if (s.posted) return { ok: false, reason: 'Ya has publicado. Vuelve tras el próximo partido.' };
  const p = st.player;
  const r = p.relationships;
  const rng = draw(st, 'drama');
  const up = (v: number, by: number): number => clamp(v + by, 0, 100);
  s.posted = kind;
  let id: ReplyId = kind === 'pique' ? 'pique-bien' : kind;
  let tone: Reply['tone'] = 1;
  if (kind === 'humilde') { r.coach = up(r.coach, 1.5); r.dressingRoom = up(r.dressingRoom, 1.5); s.heat = clamp(s.heat - 10, 0, 100); move(s, s.followers * 0.002); }
  else if (kind === 'grada') { r.fans = up(r.fans, 3); move(s, s.followers * 0.008); }
  else if (kind === 'anuncio') {
    const pay = adPay(st);
    p.bank += pay; st.careerEarnings += pay;
    const tired = rng() < 0.35;
    r.fans = up(r.fans, tired ? -3 : -1);
    s.heat = up(s.heat, 6);
    move(s, -s.followers * (tired ? 0.012 : 0.003));
    if (tired) { id = 'anuncio-mal'; tone = -1; }
  } else {
    // Con buen momento y carisma, el pique hace gracia.
    const good = rng() < clamp(0.42 + p.form * 0.2 + p.charisma / 400, 0.2, 0.8);
    s.heat = up(s.heat, good ? 14 : 34);
    r.fans = up(r.fans, good ? 5 : -4);
    r.press = up(r.press, good ? 1 : -6);
    r.coach = up(r.coach, good ? -1 : -5);
    move(s, s.followers * (good ? 0.06 : 0.03));
    if (!good) { id = 'pique-mal'; tone = -1; }
  }
  s.feed = [reply(st, rng, id, tone), reply(st, rng, id, tone), ...s.feed].slice(0, S.feed);
  return { ok: true };
}
