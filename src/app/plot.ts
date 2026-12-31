import { FLOW } from '../config/plots.ts';
import { MISSION_TEXT, PLAY_TEXT, TWIST_TEXT } from '../data/plots.ts';
import { currentPlot, plotEffects } from '../engine/career/plot.ts';
import { nextUserFixture } from '../engine/career/schedule.ts';
import { flowLevel } from '../engine/match/flow.ts';
import type { CareerState, MatchState, PrepId } from '../types/index.ts';
import { clubOf } from '../engine/career/world.ts';
import { plotText, prepText, withNeed } from './roles.ts';
import { effectList } from './story.ts';

const fill = (text: string, who: string | null, rival = ''): string => text.replaceAll('{who}', who ?? 'su figura').replaceAll('{rival}', rival);
const short = (name: string): string => name.split(' ').slice(-1)[0]!;

/** De qué va el próximo partido y lo que llevas preparado; null si no juegas. */
export function plotView(st: CareerState) {
  const x = currentPlot(st);
  const f = nextUserFixture(st);
  if (!x || !f) return null;
  const mine = [st.player.clubId, `nat-${st.player.nationality}`];
  const rival = clubOf(st, mine.includes(f.home) ? f.away : f.home).identity.name;
  const t = plotText(st, x.id);
  const who = x.who?.name ?? null;
  return {
    title: fill(t.title, who && short(who), rival), text: fill(t.text, who, rival), mission: fill(withNeed(st, x.mission, MISSION_TEXT[x.mission]), who),
    win: effectList(plotEffects(x.id, true)), lose: effectList(plotEffects(x.id, false)),
    fits: x.fits, prep: x.prep.map((id) => ({ id, ...prepText(st, id), fit: x.fits.includes(id) })),
  };
}
export const prepGives = (st: CareerState, id: PrepId): string => prepText(st, id).gives;

export function plotResultView(st: CareerState) {
  const x = st.lastReport?.plot;
  if (!x) return null;
  const t = plotText(st, x.id);
  const right = x.prep.filter((id) => x.fits.includes(id)).map((id) => prepText(st, id).name);
  const missed = x.fits.filter((id) => !x.prep.includes(id)).map((id) => prepText(st, id).name);
  return {
    title: fill(t.title, x.who && short(x.who)), done: x.done, text: fill(x.done ? t.done : t.fail, x.who), mission: fill(withNeed(st, x.mission, MISSION_TEXT[x.mission]), x.who), effects: effectList(plotEffects(x.id, x.done)),
    prep: right.length ? `Acertaste preparando ${right.join(' y ')}.` : x.prep.length ? `Lo que preparaste ayudó, pero hoy pedía ${missed.join(', ')}.` : 'Llegaste sin preparar nada.',
  };
}

/** Avisos del partido que salen de su historia y de tus jugadas. Cada uno, una vez. */
export class MatchNotes {
  private twist = '';
  private total = 0;
  private cold = 0;
  next(m: MatchState): { title?: string; text: string } | null {
    const { plot, flow } = m;
    if (plot?.twist && plot.twist.id !== this.twist) {
      this.twist = plot.twist.id;
      const [title, text] = TWIST_TEXT[plot.twist.id];
      return { title, text: fill(text, plot.twist.who) };
    }
    if (!flow) return null;
    if (flow.total !== this.total) {
      this.total = flow.total;
      const n = flowLevel(m);
      // Un regate o un robo sueltos ya se ven; se cuentan cuando forman parte de algo.
      if (flow.last && n && (n > 1 || !['regate', 'robo'].includes(flow.last))) return { text: `${PLAY_TEXT[flow.last]} ${'🔥'.repeat(n)}${n > 1 ? ' ¡Remata!' : ''}` };
    }
    const known = Math.min(FLOW.read.most, flow.cold);
    const fresh = known !== this.cold && known >= 2;
    this.cold = known;
    return fresh ? { text: 'El portero ya se sabe tu tiro lejano: muévelos antes' } : null;
  }
}
