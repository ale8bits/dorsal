import { EVENTS, type Effect } from '../config/press.ts';
import { ACCOUNTS, EVENT_TEXT, LETTERS, POSTS, questionOf, TONES, WORLD } from '../data/press.ts';
import { dt } from '../engine/manager/core.ts';
import { waiting } from '../engine/manager/events.ts';
import { clubOf } from '../engine/career/world.ts';
import type { CareerState, EventId, LetterId, Mail, Tone, ScoopId } from '../types/index.ts';
import { euros, leagueName } from './labels.ts';
import { clubView } from './views.ts';

const fill = (text: string, v: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
const signed = (v: number): string => `${v > 0 ? '+' : '−'}${String(Math.abs(v)).replace('.', ',')}`;
/** Lo que cambió, en pocas palabras. */
function changes(st: CareerState, e: Effect): { text: string; good: boolean }[] {
  const { scale } = dt(st).money;
  const out: { text: string; good: boolean }[] = [];
  const add = (name: string, v: number | undefined) => { if (v) out.push({ text: `${name} ${signed(v)}`, good: v > 0 }); };
  add('Directiva', e.board); add('Afición', e.fans); add('Prestigio', e.fame); add('Vestuario', e.team); add('Su ánimo', e.who); add('Energía del equipo', e.legs); add('Dibujo', e.known);
  if (e.cash) out.push({ text: `Caja ${e.cash > 0 ? '+' : '−'}${euros(Math.abs(e.cash) * scale)}`, good: e.cash > 0 });
  if (e.pot) out.push({ text: `Fichajes ${e.pot > 0 ? '+' : '−'}${euros(Math.abs(e.pot) * scale)}`, good: e.pot > 0 });
  const off = e.leave ?? e.ill ?? e.hurt;
  if (off) out.push({ text: `Baja de ${off} ${off === 1 ? 'fecha' : 'fechas'}`, good: false });
  if (e.promise) out.push({ text: 'Le debes minutos', good: false });
  return out;
}
const isEvent = (id: Mail['id']): id is EventId => id in EVENTS;
function mailView(st: CareerState, x: Mail) {
  const when = `Semana ${x.date.week}`;
  if (!isEvent(x.id)) { const t = LETTERS[x.id as LetterId]; const vars = { ...x.vars, ...(x.vars.cash ? { cash: euros(Number(x.vars.cash)) } : {}) }; return { key: x.key, icon: t.icon, title: t.title, text: fill(t.text, vars), when, read: x.read, open: false, left: 0, options: [], answer: '', luck: undefined, changes: [] }; }
  const t = EVENT_TEXT[x.id];
  const rule = EVENTS[x.id];
  const done = x.choice === undefined ? null : rule.options[x.choice]!;
  const scale = dt(st).money.scale;
  return {
    key: x.key, icon: t.icon, title: t.title, text: fill(t.text, x.vars), when, read: x.read, open: done === null, left: x.left ?? 0,
    options: done ? [] : t.options.map((name, n) => { const o = rule.options[n]!; return { n, name, hint: o.pot && o.pot < 0 ? `Cuesta ${euros(-o.pot * scale)}` : o.pot ? `Ganas ${euros(o.pot * scale)}` : o.odds !== undefined ? 'Puede salir mal' : '' }; }),
    answer: done ? t.options[x.choice!]! : '', luck: x.luck, changes: done ? [...changes(st, done), ...(x.luck ? changes(st, (x.luck === 'bien' ? done.good : done.bad) ?? {}) : [])] : [],
  };
}
export type MailView = ReturnType<typeof mailView>;
export const unread = (st: CareerState): number => dt(st).press.inbox.filter((x) => !x.read).length;
export function pressView(st: CareerState) {
  const p = dt(st).press.press;
  return {
    urgent: waiting(st).map((x) => mailView(st, x)),
    press: p ? { when: p.when === 'previa' ? 'Antes del partido' : 'Tras el partido', ask: fill(questionOf(p).ask, p.vars), answers: (Object.keys(TONES) as Tone[]).map((tone) => ({ tone, name: TONES[tone], say: fill(questionOf(p).say[tone], p.vars) })) } : null,
  };
}
export type PressView = NonNullable<ReturnType<typeof pressView>['press']>;
export function worldView(st: CareerState, only?: readonly ScoopId[]) {
  return dt(st).press.world.filter((x) => !only || only.includes(x.id)).map((x) => ({ icon: WORLD[x.id].icon, tone: '', text: fill(WORLD[x.id].text, { ...x.vars, league: x.vars.competition ? leagueName(x.vars.competition) : '' }), when: `Semana ${x.date.week}`, club: x.clubId ? clubView(clubOf(st, x.clubId)) : null }));
}
export function inboxView(st: CareerState) {
  const { press } = dt(st);
  return {
    ...pressView(st), mails: press.inbox.map((x) => mailView(st, x)), world: worldView(st),
    feed: press.feed.map((x) => { const [name, tag] = ACCOUNTS[x.by % ACCOUNTS.length]!; const list = POSTS[x.id]; return { name, tag, text: fill(list[x.n % list.length]!, x.vars), likes: x.likes >= 1000 ? `${(x.likes / 1000).toFixed(1).replace('.', ',')} mil` : String(x.likes), when: `Semana ${x.date.week}`, letter: name[0]!, hue: x.by * 47 % 360 }; }),
  };
}
