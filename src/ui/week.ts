import { chapterView, aimsView, personaView } from '../app/journey.ts';
import { bootColor } from '../app/life.ts';
import { memoryView } from '../app/memory.ts';
import { latestPress, nemesisView, specialMatch } from '../app/story.ts';
import { plotView, prepGives } from '../app/plot.ts';
import { trainings } from '../app/roles.ts';
import * as V from '../app/views.ts';
import type { CareerState, PrepId } from '../types/index.ts';
import { aimsPanel, chapterPanel, personaPanel } from './journey.ts';
import { bar, btn, crest, esc, hero } from './kit.ts';
import { peoplePanel, pledgeCard } from './memory.ts';
import { packed, plotCard } from './plot.ts';
import { shadowPanel } from './museum.ts';
import { feed, goalCard, rivalPanel } from './story.ts';

/** Lo que tienes abierto en la pestaña: solo un grupo de planes y una ficha a la vez. `fresh`: lo que se acaba de tocar, para animarlo. */
export interface WeekLook { plan: Plan; info: string | null; fresh: '' | 'plan' | 'info' }
export type Plan = 'entrena' | 'gente' | 'juega';
export const WEEK_START: WeekLook = { plan: 'entrena', info: null, fresh: '' };

/** Dibujos de línea de 24 × 24. */
const ART = {
  fisico: 'M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10', tecnica: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 8l4 3-1.500 4.500h-5L8 11zM12 3v5M16 11l4.500-2M14.500 15.500l2.500 4M9.500 15.500l-2.500 4M8 11L3.500 9',
  tactica: 'M5 5l4 4M9 5L5 9M17 17a2.500 2.500 0 1 0 .1 0M7 19c0-7 9-3 10-11M14 10l3-3l3 3', 'balon-parado': 'M4 20V6h16v14M4 10h16M4 14h16M9 6v14M15 6v14',
  descansar: 'M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10z', vestuario: 'M8 4l4 2l4-2l5 4l-3 3v9H6v-9L3 8z', 'hablar-dt': 'M4 5h16v11h-8l-5 4v-4H4zM8 9h8M8 12h5',
  prensa: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M6 11a6 6 0 0 0 12 0M12 17v4M8 21h8', plaza: 'M12 3l3 5h-6zM12 8v13M5 21h14M6 13h12M7 13v8M17 13v8', familia: 'M12 20S4 15 4 9a4 4 0 0 1 8-1a4 4 0 0 1 8 1c0 6-8 11-8 11z',
  guante: 'M7 21v-6l-3-4a1.500 1.500 0 0 1 2.500-1.500L8 11V5a1.300 1.300 0 0 1 2.600 0v4V3.800a1.300 1.300 0 0 1 2.600 0V9V4.800a1.300 1.300 0 0 1 2.600 0V10V7a1.200 1.200 0 0 1 2.400 0v7l-1.500 4v3zM7 17h9', salida: 'M3 4v16M3 4h4M3 20h4M9 12h9M14 8l4 4l-4 4M21 10.500a1.500 1.500 0 1 0 .1 0',
  aereo: 'M12 3a3 3 0 1 0 .1 0M12 21v-9M8 15l4-4l4 4M5 21h14', robo: 'M4 17l7-3l5 3h4M11 14l-2-5M6 7a2 2 0 1 0 .1 0M18 9a2.500 2.500 0 1 0 .1 0M3 21h18', centro: 'M4 20V9M4 20h5M5 14C9 4 16 4 19 11M16 9l3 2.500L21 8M18 17a2 2 0 1 0 .1 0', diana: 'M12 3a9 9 0 1 0 .1 0M12 7.500a4.500 4.500 0 1 0 .1 0M12 11a1 1 0 1 0 .1 0',
  practice: 'M3 6h18v12H3zM12 6v12M12 9.500a2.500 2.500 0 1 0 .1 0', park: 'M5 21V9M5 9l3-5l3 5M5 13h6M11 21v-8M19 21V4h-5M14 8h5M12 21h9',
} as const;
type Icon = keyof typeof ART;
const icon = (id: Icon): string => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ART[id]}"/></svg>`;

const PLANS: [Plan, string][] = [['entrena', 'Entrenar'], ['gente', 'Tu gente'], ['juega', 'Jugar libre']];

export const playButtons = (can: boolean): string => `${btn('play', 'Jugar partido', { tone: 'go big', off: !can })}${btn('sim', 'Simular')}${btn('skip', 'Simular 5')}`;

function playerCard(st: CareerState): string {
  const p = V.playerView(st);
  const stat = (name: string, value: number | string, tone: string) => `<span class="${tone}"><small>${name}</small><b>${value}</b></span>`;
  const heat = (n: number) => (n < 35 ? 'low' : n < 60 ? 'mid' : 'high');
  return `<section class="panel card keep"><div class="cardtop">${hero(p.look, p.club, p.jersey, { size: 168, energy: p.energy, boots: bootColor(st), keeper: p.positionShort === 'POR' })}
    <div class="ovr"><b>${p.ovr}</b><span>${p.positionShort}</span></div></div><p class="status">${p.status}</p>
    <div class="vitals">${stat('Energía', p.energy, heat(p.energy))}${stat('Moral', p.morale, heat(p.morale))}${stat('Forma', p.form, 'form')}</div></section>`;
}

interface Tile { id: string; name: string; value: string; tone: string; body: string }
function tiles(st: CareerState, p: ReturnType<typeof V.playerView>): Tile[] {
  const a = aimsView(st);
  const c = chapterView(st);
  const n = nemesisView(st);
  const m = memoryView(st);
  const low = [...p.relations].sort((x, y) => x.value - y.value)[0];
  const facts = [['Valor', p.value], ['Fama', p.reputation], ['Riesgo de lesión', `${p.risk} %`], ['Cuidado físico', p.care], p.potential ? ['Techo según ojeadores', p.potential] : ['Mejor OVR', p.peak]] as const;
  const press = latestPress(st, 1)[0];
  return [
    { id: 'metas', name: 'Metas', value: a ? (a.choosing && a.left ? `Elige ${a.left}` : `${a.list.filter((o) => o.on && o.done).length} de 3`) : '', tone: 'gold', body: aimsPanel(st) },
    { id: 'capitulo', name: 'Capítulo', value: c ? `${c.list.filter((x) => x.done).length} de ${c.list.length}` : '', tone: 'blue', body: chapterPanel(st) },
    { id: 'tu', name: 'Atributos', value: `OVR ${p.ovr}`, tone: 'mint', body: `<section class="panel"><h3>Atributos</h3>${p.attributes.map((x) => bar(x.name, x.value, 'attr')).join('')}<dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></section>` },
    { id: 'trato', name: 'Relaciones', value: low ? `${low.name} ${low.value}` : '', tone: low && low.value < 40 ? 'red' : 'blue', body: `<section class="panel"><h3>Relaciones</h3>${p.relations.map((r) => bar(r.name, r.value)).join('')}</section>` },
    { id: 'gente', name: 'Tu gente', value: (m.partner ?? m.friend ?? m.protege ?? m.mentor)?.name.split(' ')[0] ?? '', tone: 'violet', body: peoplePanel(st) },
    { id: 'rival', name: 'Tu rival', value: n ? n.name.split(' ').at(-1)! : '', tone: 'red', body: rivalPanel(st) },
    { id: 'apellido', name: 'El apellido', value: 'Tu padre', tone: 'gold', body: shadowPanel(st) },
    { id: 'caracter', name: 'Carácter', value: personaView(st).name, tone: 'violet', body: personaPanel(st) },
    { id: 'prensa', name: 'Noticias', value: press ? 'Hablan de ti' : 'El mundo', tone: 'mint', body: `<section class="panel feed"><h3>Últimas noticias</h3>${feed(st)}${st.log.slice(0, 5).map((l) => `<p>${esc(l)}</p>`).join('') || '<p>Todo está por escribir.</p>'}</section>` },
  ].filter((t) => t.body);
}

export function week(st: CareerState, look: WeekLook = WEEK_START): string {
  const p = V.playerView(st);
  const m = V.nextMatchView(st);
  if (!m) return playerCard(st);
  const left = m.actionsLeft;
  const special = specialMatch(st);
  const plot = plotView(st);
  const ready = (id: PrepId) => plot?.prep.some((x) => x.id === id) ?? false;
  const fits = (id: PrepId) => left > 0 && !ready(id) && (plot?.fits as string[] | undefined)?.includes(id) === true;
  const act = (id: PrepId, name: string, gain: string, off = false, art: Icon = id) => `<button class="btn deed ${fits(id) ? 'hint' : ''} ${ready(id) ? 'ready' : ''}" data-cmd="act" data-arg="${id}" ${off || left <= 0 ? 'disabled' : ''}>${icon(art)}<span>${name}</span><small>${plot ? prepGives(st, id) : gain}</small></button>`;
  const free = (id: 'practice' | 'park', name: string, text: string) => `<button class="btn deed wide" data-cmd="${id}">${icon(id)}<span>${name}</span><small>${text}</small></button>`;
  const deeds: Record<Plan, string> = {
    entrena: trainings(st).map((t) => act(t.id, t.name, t.gains, !m.canTrain, t.icon)).join(''),
    gente: `${act('descansar', 'Descansar', '+Energía')}${act('familia', 'Los tuyos', '+Moral')}${act('vestuario', 'Vestuario', '+Vestuario')}${act('hablar-dt', 'El DT', 'más minutos')}${V.isYouth(st) ? act('plaza', 'La plaza', 'afición, carisma') : act('prensa', 'Prensa', 'afición, carisma')}`,
    juega: `${free('practice', 'Campo de práctica', 'Sin gastar hueco')}${free('park', 'El Parque', p.positionShort === 'POR' ? 'Sin guantes, por una vez' : 'Un reto por fecha, con premio')}`,
  };
  // Cuántas de las que hoy valen doble hay en cada grupo.
  const doubles = (plan: Plan) => deeds[plan].split('deed hint').length - 1;
  const list = tiles(st, p);
  const choosing = aimsView(st)?.choosing && aimsView(st)!.left > 0;
  const open = look.info === null ? (choosing ? 'metas' : '') : look.info;
  const shown = list.find((t) => t.id === open);
  return `${playerCard(st)}
  <div class="col">
  <section class="panel next"><p class="over"><b>${esc(m.competition)} · ${m.round}${special ? ` <em class="tagline">${esc(special)}</em>` : ''}</b><span>Fecha ${m.progress}</span></p>
    <div class="versus"><div>${crest(m.home, 84)}<b>${esc(m.home.name)}</b><small>${m.home.ovr}</small></div><em>VS</em><div>${crest(m.away, 84)}<b>${esc(m.away.name)}</b><small>${m.away.ovr}</small></div></div>
    <p class="role"><b>${esc(m.role)}</b>${m.street ? ' · 5 contra 5 en la calle' : ` · Rival: ${esc(m.style.name)}`}</p>
    ${p.academy ? `<p class="note">${esc(p.academy)}</p>` : ''}${plotCard(st)}${goalCard(st)}${pledgeCard(st)}
    <div class="actions">${playButtons(m.canPlay)}</div></section>
  ${p.injury ? `<section class="panel hurt keep"><h3>${p.injury.name} <span>${p.injury.left} ${p.injury.left === 1 ? 'fecha' : 'fechas'}</span></h3>
    <p>${p.injury.playing ? 'Has vuelto antes del alta: juegas mermado y con riesgo alto de recaída.' : 'Las fechas pasan simulando. Volver antes del alta es posible al final, y peligroso.'}</p>
    <div class="actions">${btn('physio', p.injury.treated ? 'Fisio ya contratado' : `Fisio privado (${p.injury.physio})`, { off: !p.injury.canPay })}${btn('early', 'Forzar la vuelta', { tone: 'warn', off: !p.injury.canReturn })}</div></section>` : ''}
  <section class="panel keep plans"><h3>Tu semana <span class="slots-left" aria-label="${left} ${left === 1 ? 'hueco' : 'huecos'}">${left > 0 ? `${'<i></i>'.repeat(left)} ${left === 1 ? 'hueco' : 'huecos'}` : 'Sin huecos'}</span></h3>
    <div class="switch" role="group" aria-label="Qué hacer">${PLANS.map(([id, name]) => `<button data-cmd="plan" data-arg="${id}" class="${id === look.plan ? 'on' : ''}" aria-pressed="${id === look.plan}">${name}${doubles(id) ? `<em title="Valen doble hoy">${doubles(id)}</em>` : ''}</button>`).join('')}</div>
    ${PLANS.map(([id]) => `<div class="deeds ${id} ${id === look.plan && look.fresh === 'plan' ? 'pop' : ''}" ${id === look.plan ? '' : 'hidden'}>${deeds[id]}</div>`).join('')}${packed(st)}</section>
  </div>
  <div class="col side info keep"><div class="facts-grid">${list.map((t) => `<button class="tile ${t.tone} ${t.id === open ? 'on' : ''}" data-cmd="info" data-arg="${t.id}" aria-expanded="${t.id === open}"><small>${t.name}</small><b>${esc(t.value)}</b></button>`).join('')}</div>
  ${shown ? `<div class="sheet-open ${look.fresh === 'info' ? 'pop' : ''}">${shown.body.replace('class="panel', 'class="panel keep')}</div>` : ''}</div>`;
}
