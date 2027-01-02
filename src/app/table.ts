import * as D from '../data/table.ts';
import { TRADE } from '../config/trade.ts';
import { clubOf } from '../engine/career/world.ts';
import { cancelBid } from '../engine/manager/bids.ts';
import { dice, dt, myClub } from '../engine/manager/core.ts';
import { tidy, upfront } from '../engine/manager/papers.ts';
import { rejectBuyer } from '../engine/manager/sales.ts';
import * as M from '../engine/manager/table.ts';
import { findPlayer, gateOf, quoteOf, untilOf } from '../engine/manager/trade.ts';
import type { Answer, Bid, Buyer, CareerState, Cue, DealBoard, DealRow, DealTerms, Euros, Gesture, Move, SceneBeat, SceneReply, TradeKind } from '../types/index.ts';
import type { Game } from './game.ts';
import { euros } from './labels.ts';
import { voicesOf } from './scenes-dt.ts';
import { clubVoices, fill, pickBy, seedOf, squadVoice, Stage, type Scene } from './stage.ts';

const row = (id: string, name: string, list: readonly (readonly [string, string])[], on: string): DealRow => ({ id, name, options: list.map(([k, label]) => ({ id: k, label, on: k === on })) });
const formOf = (t: DealTerms): string => (t.kind === 'compra' ? 'compra' : t.option ? 'opcion' : 'cesion');
const temper = (p: number): string => D.TEMPER.find(([from]) => p >= from)![1];
/** Se le nota en el cuerpo: tranquilo, de brazos cruzados o mirando la hora. */
const poseOf = (p: number, how?: Answer): Gesture => (how === 'insulto' ? 'golpe' : how === 'lejos' ? 'cruzado' : p < 28 ? 'reloj' : p < 48 ? 'cruzado' : 'piensa');
const board = (title: string, rows: DealRow[], cash: string, patience: number, warn?: string): DealBoard => ({ title, rows, cash, patience, temper: temper(patience), ...(warn ? { warn } : {}) });
const TALK: readonly SceneReply[] = [{ id: 'oferta', label: 'Poner la oferta' }, { id: 'preguntar', label: 'Preguntar' }, { id: 'apretar', label: 'Apretar' }, { id: 'descanso', label: 'Pedir un café' }, { id: 'levantarse', label: 'Levantarse' }];

/** Lo que cambia de una mesa a otra: quién está enfrente, qué hay en el papel y qué pasa al ponerlo sobre la mesa. */
interface Desk {
  stage: Stage; rival: string; at(): Bid | Buyer | undefined; board(warn?: string): DealBoard; tune(id: string): void;
  who: string; offer(): SceneBeat[]; limit(): string; taste(): string; leave(): SceneBeat[]; extra?: SceneReply; quiz: readonly D.Quiz[]; seed: number;
}
/** La conversación, igual para comprar, firmar o vender. */
function talk(game: Game, d: Desk): { table(say: string, how?: Answer, warn?: string): SceneBeat; reply(id: string): SceneBeat[]; open(say: string): SceneBeat[] } {
  const st = game.state!;
  let quiz: D.Quiz | null = null;
  const line = (c: Cue, more: Record<string, string> = {}): SceneBeat => d.stage.play([c], more)[0]!;
  const table = (say: string, how?: Answer, warn?: string): SceneBeat => {
    const patience = Math.round(d.at()?.mood?.patience ?? 0);
    const left = d.at()?.mood;
    const ask = [...TALK.filter((r) => !(r.id === 'descanso' && left?.rested) && !(r.id === 'preguntar' && (left?.asked ?? 0) >= 2)), ...(d.extra ? [d.extra] : [])];
    return { ...line({ by: d.rival, shot: 'medio', say, pose: { [d.rival]: poseOf(patience, how) }, ask }), deal: d.board(warn) };
  };
  const move = (m: Move): SceneBeat[] => {
    const at = d.at();
    if (!at?.mood) return [];
    const r = M.gesture(st, at, m, dice(st));
    game.keep();
    if (m === 'gusto' || m === 'limite') return r.gone ? gone() : [table(m === 'gusto' ? d.taste() : d.limit())];
    const words = D.MOVE[m];
    const mine = line({ by: 'yo', shot: 'cerca', say: words.say, ...(m === 'apretar' ? { pose: { yo: 'golpe' as const } } : {}) });
    const back = pickBy(r.ok ? words.ok : words.bad, d.seed + at.mood.rounds);
    return r.gone ? [mine, ...gone(back)] : [mine, table(back, r.ok ? undefined : 'lejos')];
  };
  const gone = (say = pickBy(D.REACT.fuera, d.seed)): SceneBeat[] => d.stage.play([{ by: d.rival, shot: 'cerca', say, pose: { [d.rival]: 'golpe' } }, { with: ['yo'], shot: 'general', sound: 'puerta', title: 'Sin acuerdo', say: 'La silla de enfrente se queda vacía.' }]);
  return {
    table,
    open(say) {
      if (d.at()?.mood?.quiz) return [table(say)];
      quiz = pickBy(d.quiz, d.seed);
      return [line({ by: d.rival, shot: 'medio', say: quiz.ask, ask: quiz.replies.map(([label], i) => ({ id: `q${i}`, label: fill(label, { who: d.who }) })) })];
    },
    reply(id) {
      const at = d.at();
      if (!at) return [];
      if (quiz && id.startsWith('q')) {
        const [say, fit, back] = quiz.replies[Number(id[1])]!;
        quiz = null;
        M.quiz(at, fit);
        game.keep();
        return [line({ by: 'yo', shot: 'cerca', say }), { ...line({ by: d.rival, shot: 'medio', say: back, pose: { [d.rival]: fit > 0 ? 'aplaude' : fit < 0 ? 'cruzado' : 'piensa' } }), tags: fit ? [{ text: fit > 0 ? 'Baja la guardia' : 'Le ha molestado', good: fit > 0 }] : [] }, table(opening())];
      }
      if (id === 'oferta') return d.offer();
      if (id === 'preguntar') return [line({ by: 'yo', shot: 'medio', say: 'Antes de seguir, una pregunta…', ask: [{ id: 'gusto', label: '¿Qué es lo que más os importa?' }, { id: 'limite', label: '¿Dónde está vuestro límite?', hint: 'Cansa un poco' }, { id: 'volver', label: 'Nada, sigamos' }] })];
      if (id === 'levantarse') return [line({ by: 'yo', shot: 'medio', say: 'Te levantas y coges la chaqueta.', pose: { yo: 'firme' }, ask: [...(at.mood?.bluffed ? [] : [{ id: 'farol', label: 'Caminar despacio hacia la puerta', hint: 'Por si te llaman' }]), { id: 'pausa', label: 'Seguir otro día', hint: 'Guarda la negociación' }, { id: 'irse', label: 'Romper la negociación' }, { id: 'volver', label: 'Volver a sentarte' }] })];
      if (id === 'volver') return [table('Te escucho.')];
      if (id === 'pausa') return d.stage.play([{ by: d.rival, shot: 'medio', say: 'De acuerdo. Pero no tardes: esto no se queda fresco.' }]);
      if (id === 'irse') { const out = d.leave(); game.keep(); return out; }
      return move(id as Move);
    },
  };
  function opening(): string { return d.at() ? openers.get(d) ?? 'Hablemos de números.' : ''; }
}
const openers = new WeakMap<Desk, string>();
const nudge = (v: Euros, arg: string, ask: Euros): Euros => (arg === '=' ? ask : tidy(Math.max(1, v * (1 + Number(arg) / 100))));
const YEARS = [1, 2, 3, 4, 5].map((n) => [String(n), String(n)] as const);
const RESALE = [['0', 'Nada'], ['10', '10 %'], ['20', '20 %'], ['30', '30 %']] as const;
const PARTS = [['1', 'Al contado'], ['2', '2 años'], ['3', '3 años']] as const;
const FORMS = [['compra', 'Traspaso'], ['opcion', 'Cesión con opción'], ['cesion', 'Solo cesión']] as const;
const SOON = { hoy: 'Ahora mismo', invierno: 'En el mercado de invierno' } as const;
const SHARES = [['100', 'Todo'], ['75', '75 %'], ['50', 'La mitad']] as const;
/** Cambia una casilla del papel. */
function change(t: DealTerms, key: string, v: string, ask: (t: DealTerms) => { fee: Euros; option: Euros }): void {
  const was = ask(t);
  if (key === 'fee') { t.fee = nudge(t.fee, v, was.fee); return; }
  if (key === 'option') { t.option = nudge(t.option, v, was.option); return; }
  const ratio = was.fee > 0 ? t.fee / was.fee : 0.85;
  if (key === 'form') { t.kind = v === 'compra' ? 'compra' : 'cesion'; t.option = v === 'opcion' ? was.option : 0; t.share = 100; t.parts = 1; t.resale = 0; }
  else if (key === 'parts') t.parts = Number(v) as DealTerms['parts'];
  else if (key === 'resale') t.resale = Number(v);
  else if (key === 'share') t.share = Number(v);
  else if (key === 'now') t.now = v === 'ya';
  // El resto del papel cambia, pero tu cifra guarda la misma distancia con la suya.
  const next = ask(t).fee;
  t.fee = next ? tidy(next * (key === 'form' ? 0.85 : ratio)) : 0;
}

/** Vas a por alguien: primero su club, luego su agente. */
export function buyScene(game: Game, id: string, kind: TradeKind): Scene | null {
  const st = game.state!;
  const mine = myClub(st);
  const lead = findPlayer(st, id);
  if (!mine || !lead || !game.dt.deal.sit(id, kind)) return null;
  const { q, club } = lead;
  const m = dt(st);
  const seed = seedOf(id) + m.clock;
  const director = clubVoices(club ?? mine).director!;
  const voices = { ...voicesOf(st, mine, q), rival: { ...director, name: club ? `Director deportivo del ${club.identity.name}` : 'Su agente', color: club?.identity.primaryColor ?? '#3a3f55' }, agente: { name: `Agente de ${q.name}`, look: { skin: seed % 5, hair: 1 + seed % 6, hairColor: (seed >>> 3) % 5 }, wear: 'traje' as const, color: '#5a2f4a' }, él: { ...squadVoice(q), wear: 'calle' as const } };
  const stage = new Stage(mine, voices, { who: q.name, club: mine.identity.name, from: club?.identity.name ?? '' });
  const bid = () => M.bidAt(st, id);
  const gate = gateOf(st);
  const terms: DealTerms = { ...bid()!.terms! };
  const asks = (t: DealTerms) => { const b = bid(); return (b && M.askNow(st, b, t)) || { fee: 0, option: 0 }; };
  if (!terms.fee) terms.fee = tidy(Math.max(1, asks(terms).fee) * 0.85);
  const ask = () => asks(terms);
  const clubDesk: Desk = {
    stage, who: q.name, rival: 'rival', at: bid, quiz: D.QUIZ_CLUB, seed,
    board(warn) {
      const a = ask();
      const loan = terms.kind === 'cesion';
      return board(q.name, [
        row('form', 'Fórmula', FORMS, formOf(terms)), { id: 'fee', name: loan ? 'Pago por la cesión' : 'Traspaso', value: euros(terms.fee), asked: a.fee ? euros(a.fee) : 'Nada' },
        ...(loan ? [...(terms.option ? [{ id: 'option', name: 'Opción de compra', value: euros(terms.option), asked: euros(a.option) }] : []), row('share', 'Sueldo que pagas', SHARES, String(terms.share))]
          : [row('parts', 'Forma de pago', PARTS, String(terms.parts)), row('resale', 'Para ellos si lo revendes', RESALE, String(terms.resale)), ...(gate === 'verano' ? [] : [row('now', 'Llega', [['verano', 'Al acabar el curso'], ['ya', SOON[gate]]], terms.now ? 'ya' : 'verano')])]),
      ], `Tienes ${euros(m.money.transfers)}${terms.parts > 1 && !loan ? `. Hoy pagas ${euros(upfront(terms.fee, terms.parts))}, y lo mismo ${terms.parts === 2 ? 'el próximo verano' : `los próximos ${terms.parts - 1} veranos`}` : ''}`, bid()?.mood?.patience ?? 0, warn);
    },
    tune(x) { const [k, v] = x.split(':') as [string, string]; change(terms, k, v, asks); },
    taste: () => D.ASKED[M.tasteOf(st, id, club!.id)],
    limit: () => fill(pickBy(D.LIMIT, seed), { fee: euros(M.limitOf(st, bid()!, terms)) }),
    offer() {
      const r = M.propose(st, id, { ...terms }, dice(st));
      game.keep();
      const said = stage.play([{ by: 'yo', shot: 'cerca', say: terms.kind === 'compra' ? `${euros(terms.fee)}${terms.parts > 1 ? `, en ${terms.parts} pagos` : ', al contado'}${terms.resale ? ` y el ${terms.resale} % de su próxima venta` : ''}.` : `Cedido${terms.option ? `, con una opción de ${euros(terms.option)}` : ' y vuelve en verano'}. Pagamos ${terms.share === 100 ? 'todo su sueldo' : `el ${terms.share} % de su sueldo`}.` }]);
      if (r.reason) return r.how === 'fuera' ? [] : [desk.table('Cuando quieras.', undefined, r.reason)];
      if (r.how === 'trato') {
        const hands = stage.play([{ by: 'rival', shot: 'medio', say: pickBy(D.DEAL, seed), pose: { rival: 'mano', yo: 'mano' }, sound: 'aplauso' }]);
        if (terms.kind === 'cesion') return [...said, ...hands, ...stage.play([{ at: 'aeropuerto', with: ['él', 'director'], shot: 'general', holds: { él: 'maleta' }, title: `${q.name}, cedido`, sound: 'flash', say: `${gate === 'hoy' ? 'Llega hoy' : gate === 'invierno' ? 'Llega cuando abra el mercado de invierno' : 'Llega el curso que viene'}. ${terms.option ? `En verano decidirás si te lo quedas por ${euros(terms.option)}.` : 'Después, vuelve a su casa.'}` }])];
        desk = talk(game, agentDesk);
        pay.wage = tidy(M.wageAsk(st, bid()!, pay) * 0.88);
        return [...said, ...hands, ...agentOpen()];
      }
      if (r.how === 'fuera') return [...said, ...stage.play([{ by: 'rival', shot: 'cerca', say: pickBy(D.REACT.fuera, seed), pose: { rival: 'golpe' } }, { with: ['yo'], shot: 'general', sound: 'puerta', title: 'Sin acuerdo', say: 'La silla de enfrente se queda vacía.' }])];
      return [...said, desk.table(pickBy(D.REACT[r.how as Exclude<Answer, 'trato'>], seed + (bid()?.mood?.rounds ?? 0)), r.how)];
    },
    leave() { cancelBid(st, id); return stage.play([{ by: 'yo', shot: 'medio', say: 'No va a poder ser. Gracias por vuestro tiempo.', title: 'Negociación rota' }]); },
  };
  const pay: M.Pay = { wage: 0, years: 3, bonus: 0 };
  const agentDesk: Desk = {
    stage, who: q.name, rival: 'agente', at: bid, quiz: D.QUIZ_AGENT, seed: seed + 1,
    board: (warn) => board(`Contrato de ${q.name}`, [
      { id: 'wage', name: 'Sueldo por semana', value: euros(pay.wage), asked: euros(M.wageAsk(st, bid()!, pay)) }, row('years', 'Años de contrato', YEARS, String(pay.years)),
      row('bonus', 'Prima al firmar', [['0', 'Sin prima'], ['1', '6 semanas'], ['2', '14 semanas']], String(pay.bonus)),
    ], `Para sueldos: ${euros(m.money.room)}/sem${pay.bonus ? `. Prima: ${euros(M.bonusOf(pay))}` : ''}`, bid()?.mood?.patience ?? 0, warn),
    tune(x) {
      const [k, v] = x.split(':') as [string, string];
      const was = M.wageAsk(st, bid()!, pay);
      if (k === 'wage') { pay.wage = nudge(pay.wage, v, was); return; }
      const ratio = pay.wage / Math.max(1, was);
      if (k === 'years') pay.years = Number(v); else pay.bonus = Number(v) as M.Pay['bonus'];
      pay.wage = tidy(M.wageAsk(st, bid()!, pay) * ratio);
    },
    taste: () => `${pay.years > 3 ? 'Un contrato tan largo le ata' : pay.years < 3 ? 'Un contrato tan corto le da miedo' : 'Tres años le parecen bien'}. Y una prima al firmar siempre ayuda a bajar el sueldo.`,
    limit: () => fill('Si llegas a {fee} por semana, le digo que firme.', { fee: euros(tidy(M.wageAsk(st, bid()!, pay) * 0.94)) }),
    offer() {
      const when = bid()?.kind === 'libre' ? 'hoy' : bid()?.terms?.now ? gate : 'verano';
      const r = M.proposePay(st, id, { ...pay }, dice(st));
      game.keep();
      const said = stage.play([{ by: 'yo', shot: 'cerca', say: `${euros(pay.wage)} por semana, ${pay.years === 1 ? 'un año' : `${pay.years} años`}${pay.bonus ? ' y una prima al firmar' : ''}.` }]);
      if (r.reason) return r.how === 'fuera' ? [] : [desk.table('Usted dirá.', undefined, r.reason)];
      if (r.how === 'trato') return [...said, ...stage.play([
        { by: 'él', shot: 'medio', say: pickBy(D.HAPPY, seed), pose: { él: 'mano' } },
        { at: 'prensa', with: ['él', 'yo'], shot: 'general', holds: { él: 'camiseta' }, sound: 'flash', title: when === 'hoy' ? `Fichado: ${q.name}` : `Firmado: ${q.name}`, say: pickBy(when === 'hoy' ? D.SIGNED_NOW : when === 'invierno' ? D.SIGNED_WINTER : D.SIGNED_LATE, seed) }])];
      if (r.how === 'fuera') return [...said, ...stage.play([{ by: 'agente', shot: 'cerca', say: pickBy(D.REACT.fuera, seed), pose: { agente: 'golpe' } }, { with: ['yo'], shot: 'general', sound: 'puerta', title: 'No firma', say: 'El traspaso estaba hecho. El jugador, no.' }])];
      return [...said, desk.table(pickBy(D.REACT[r.how as Exclude<Answer, 'trato'>], seed + (bid()?.mood?.rounds ?? 0)), r.how)];
    },
    leave: clubDesk.leave,
  };
  const agentOpen = (): SceneBeat[] => {
    const say = fill(pickBy(D.OPEN_AGENT, seed), { who: q.name, wage: euros(M.wageAsk(st, bid()!, pay)) });
    openers.set(agentDesk, say);
    return [...stage.play([{ at: 'mesa', night: true, with: ['yo', 'agente', 'director', 'él'], shot: 'general', sound: 'puerta', title: 'El jugador', say: 'Esa misma noche, con el jugador y su agente.' }]), ...desk.open(say)];
  };
  const atClub = bid()!.stage === 'club';
  let desk = talk(game, atClub ? clubDesk : agentDesk);
  if (!atClub) pay.wage = tidy(M.wageAsk(st, bid()!, pay) * 0.88);
  const first = fill(pickBy(D.OPEN_BUY[terms.kind === 'compra' ? 'compra' : 'cesion'], seed), { who: q.name, fee: euros(asks(terms).fee) });
  openers.set(clubDesk, first);
  return {
    big: true,
    beats: atClub ? [...stage.play([{ at: 'mesa', with: ['yo', 'rival', 'director'], shot: 'general', sound: 'puerta', title: `Negociar por ${q.name}`, say: `Contrato hasta ${untilOf(st, q)}. Vale unos ${euros(quoteOf(st, q))} hoy en el mercado.` }]), ...desk.open(first)] : agentOpen(),
    reply: (x) => desk.reply(x),
    tune: (x) => { (bid()?.stage === 'club' ? clubDesk : agentDesk).tune(x); return desk.table('…'); },
  };
}

/** Vienen a por uno de los tuyos. */
export function sellScene(game: Game, id: string, clubId: string): Scene | null {
  const st = game.state!;
  const mine = myClub(st);
  const b = M.buyerAt(st, id, clubId);
  const q = mine?.squad.find((x) => x.id === id);
  if (!mine || !b || !q) return null;
  M.receive(st, b);
  const m = dt(st);
  const club = clubOf(st, clubId);
  const seed = seedOf(id + clubId) + m.clock;
  const voices = { ...voicesOf(st, mine, q), rival: { ...clubVoices(club).director!, name: `Enviado del ${club.identity.name}`, color: club.identity.primaryColor } };
  const stage = new Stage(mine, voices, { who: q.name, club: mine.identity.name, to: club.identity.name });
  const at = () => M.buyerAt(st, id, clubId);
  const gate = gateOf(st);
  const terms: DealTerms = { ...b.terms! };
  const gives = (t: DealTerms) => (at() ? M.theyGive(st, b, t) : { fee: 0, option: 0 });
  if (terms.kind === 'compra') terms.fee = tidy(b.fee * 1.25);
  const desk: Desk = {
    stage, who: q.name, rival: 'rival', at, quiz: D.QUIZ_BUYER, seed, extra: { id: 'aceptar', label: 'Aceptar lo suyo' },
    board(warn) {
      const g = gives(terms);
      const loan = terms.kind === 'cesion';
      return board(q.name, [
        row('form', 'Fórmula', FORMS, formOf(terms)), { id: 'fee', name: loan ? 'Te pagan por la cesión' : 'Pides', value: euros(terms.fee), asked: g.fee ? euros(g.fee) : 'Nada' },
        ...(loan ? [...(terms.option ? [{ id: 'option', name: 'Opción de compra', value: euros(terms.option), asked: euros(g.option) }] : []), row('share', 'Sueldo que pagan', SHARES, String(terms.share))]
          : [row('parts', 'Cobras', PARTS, String(terms.parts)), row('resale', 'Tu parte si lo revenden', RESALE, String(terms.resale)), ...(gate === 'verano' ? [] : [row('now', 'Se va', [['ya', SOON[gate]], ['verano', 'Al acabar el curso']], terms.now ? 'ya' : 'verano')])]),
      ], `Vale unos ${euros(quoteOf(st, q))}. Cobra ${euros(m.deals[id]?.wage ?? 0)}/sem`, at()?.mood?.patience ?? 0, warn);
    },
    tune(x) { const [k, v] = x.split(':') as [string, string]; change(terms, k, v, gives); },
    taste: () => D.ASKED_BUYER[M.tasteOf(st, id, clubId)],
    limit: () => fill(pickBy(D.LIMIT, seed), { fee: euros(M.limitOf(st, b, terms)) }),
    offer() {
      const { name } = q;
      const r = M.demand(st, b, { ...terms });
      game.keep();
      const said = stage.play([{ by: 'yo', shot: 'cerca', say: terms.kind === 'compra' ? `${euros(terms.fee)}${terms.resale ? ` y el ${terms.resale} % si lo vendéis` : ''}. ${terms.parts > 1 ? `En ${terms.parts} pagos, no soy un monstruo.` : 'Al contado.'}` : `Os lo dejo hasta el verano${terms.option ? `, con opción de ${euros(terms.option)}` : ' y vuelve'}.` }]);
      if (r.reason) return [talking.table('¿Y bien?', undefined, r.reason)];
      if (r.how === 'trato') return [...said, ...stage.play([{ by: 'rival', shot: 'medio', say: pickBy(D.DEAL, seed), pose: { rival: 'mano', yo: 'mano' }, sound: 'aplauso' },
        (terms.kind === 'compra' && !terms.now) || gate !== 'hoy' ? { at: 'campo', with: ['él', 'yo'], shot: 'general', title: `${terms.kind === 'compra' ? 'Vendido' : 'Cedido'}: ${name}`, say: fill(pickBy(gate === 'invierno' && (terms.now || terms.kind === 'cesion') ? D.SOLD_WINTER : D.SOLD_LATE, seed), { who: name }) }
          : { at: 'vestuario', with: ['él', 'yo', 'capi'], by: 'él', holds: { él: 'caja' }, title: terms.kind === 'compra' ? `Vendido: ${name}` : `Cedido: ${name}`, say: terms.kind === 'compra' ? 'Bueno, míster. Ha sido un honor. Cuide de estos.' : 'Vuelvo mejor, míster. Guárdeme la taquilla.' }])];
      if (r.how === 'fuera') return [...said, ...stage.play([{ by: 'rival', shot: 'cerca', say: pickBy(D.REACT.fuera, seed), pose: { rival: 'golpe' } }, { with: ['yo'], shot: 'general', sound: 'puerta', title: 'Se marchan', say: `${name} se queda. Al menos, de momento.` }])];
      return [...said, talking.table(pickBy(D.REACT[r.how as Exclude<Answer, 'trato'>], seed + (b.mood?.rounds ?? 0)), r.how)];
    },
    leave() { rejectBuyer(st, id, clubId); return stage.play([{ by: 'yo', shot: 'medio', say: `${q.name} no se mueve de aquí. Buen viaje.`, title: 'Oferta rechazada' }]); },
  };
  const talking = talk(game, desk);
  const opened = fill(pickBy(b.kind === 'cesion' ? D.OPEN_SELL_LOAN : D.OPEN_SELL, seed), { who: q.name, fee: euros(b.fee) });
  openers.set(desk, opened);
  return {
    big: true,
    beats: [...stage.play([{ at: 'mesa', with: ['yo', 'rival', 'director'], shot: 'general', sound: 'puerta', title: `Quieren a ${q.name}`, say: `El ${club.identity.name} ha mandado a su mejor negociador.` }]), ...talking.open(opened)],
    reply(x) {
      if (x === 'aceptar') { const g = gives(terms); terms.fee = g.fee; if (terms.option) terms.option = Math.min(terms.option, g.option); return desk.offer(); }
      return talking.reply(x);
    },
    tune: (x) => { desk.tune(x); return talking.table('…'); },
  };
}
/** Llaman por uno de los tuyos: los recibes, los dejas esperando o cierras la puerta. */
export function interestScene(game: Game, b: Buyer): Scene | null {
  const st = game.state!;
  const mine = myClub(st);
  const q = mine?.squad.find((x) => x.id === b.playerId);
  if (!mine || !q) return null;
  const seed = seedOf(q.id) + dt(st).clock;
  const cue = pickBy(D.INTEREST, seed);
  const stage = new Stage(mine, voicesOf(st, mine, q), { who: q.name, club: clubOf(st, b.clubId).identity.name });
  let inner: Scene | null = null;
  return {
    big: false,
    beats: stage.play([{ at: cue.at, with: cue.by === 'director' ? ['yo', 'director'] : ['yo', 'ayudante'], by: cue.by, shot: 'medio', sound: 'telefono', title: `Preguntan por ${q.name}`, say: cue.say, ask: [{ id: 'recibir', label: 'Que suban' }, { id: 'luego', label: 'Que esperen', hint: `Aguantan ${b.left} ${b.left === 1 ? 'fecha' : 'fechas'}` }, { id: 'no', label: 'No está en venta' }] }]),
    reply(x) {
      if (inner) return inner.reply!(x);
      if (x === 'luego') return [];
      if (x === 'no') { rejectBuyer(st, b.playerId, b.clubId); game.keep(); return stage.play([{ by: 'yo', shot: 'cerca', say: 'Dile que ese no se vende. Y que se lleve un paraguas, que llueve.' }]); }
      inner = sellScene(game, b.playerId, b.clubId);
      return inner?.beats ?? [];
    },
    tune: (x) => inner!.tune!(x),
  };
}
export const saleable = (st: CareerState): Buyer | undefined => dt(st).trade.buyers.find((b) => !b.mood && b.left >= TRADE.sale.left);
