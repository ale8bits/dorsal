import { reportView, runView, type ReportView } from '../app/report.ts';
import { roleFacts } from '../app/roles.ts';
import * as V from '../app/views.ts';
import type { CareerState } from '../types/index.ts';
import { btn, crest, esc, hero } from './kit.ts';
import { goalResult, newspaper } from './story.ts';
import { plotResult } from './plot.ts';
import { ownTable, sitButtons } from './bargain.ts';
import { diary } from './memory.ts';
import { achievements, family } from './museum.ts';
import { trophies } from './screens.ts';

/** Pantallas de paso: informe, decisión, mercado, fin de temporada y retiro. */
const ICON = { gol: '⚽', amarilla: '🟨', roja: '🟥', cambio: '🔁' } as const;
const pairs = (list: [string, string | number][]): string => list.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
/** Goles, tarjetas y cambios, cada equipo en su lado. */
export function matchSheet(r: ReportView): string {
  return r.blocks.map((b) => `<h4>${b.name}</h4><div class="sheet">${b.sides.map((side) => `<ul>${side.map((e) => `<li class="${e.me ? 'own' : ''}"><time>${e.minute}'</time><i>${ICON[e.type]}</i><span>${esc(e.who)}${e.other ? ` <small>${e.type === 'cambio' ? 'por' : 'pase de'} ${esc(e.other)}</small>` : ''}</span></li>`).join('')}</ul>`).join('')}</div>`).join('');
}
/** Tras simular varios seguidos: todos los resultados, y la ficha de cada uno al tocarlo. */
export function run(st: CareerState): string {
  const v = runView(st);
  if (!v) return '';
  return `<div class="modal"><section class="panel run" role="dialog" aria-modal="true" aria-labelledby="rt"><h2 id="rt">Resultados</h2>
  <p class="tally">Victorias <b>${v.won}</b> · Empates <b>${v.drawn}</b> · Derrotas <b>${v.lost}</b>${st.player.position === 'POR' ? ` · Porterías a cero <b>${v.clean}</b>` : ` · Tus goles <b>${v.goals}</b> · Tus asistencias <b>${v.assists}</b>`}</p>
  ${v.games.map((r) => `<details class="${r.outcome.toLowerCase()}"><summary><small>${esc(r.competition)}</small><span>${crest(r.homeClub, 26)}${esc(r.homeClub.name)}</span><strong>${r.score[0]} – ${r.score[1]}</strong><span>${esc(r.awayClub.name)}${crest(r.awayClub, 26)}</span><em>${r.rating === null ? 'No jugaste' : r.rating.toFixed(1)}</em></summary>${matchSheet(r) || '<p class="note">Sin goles, tarjetas ni cambios.</p>'}</details>`).join('')}
  <div class="actions">${btn('run-ok', 'Seguir', { tone: 'go big' })}</div></section></div>`;
}

export function report(st: CareerState): string {
  const r = reportView(st);
  if (!r) return '';
  const p = V.playerView(st);
  return `<main class="flow"><section class="panel report ${r.outcome.toLowerCase()}"><p class="over">${esc(r.competition)}<span>${r.outcome}</span></p>
  <div class="score">${crest(r.homeClub, 60)}<b>${esc(r.homeClub.name)}</b><strong>${r.score[0]} – ${r.score[1]}</strong><b>${esc(r.awayClub.name)}</b>${crest(r.awayClub, 60)}</div>
  ${r.penalties ? `<p class="center">Pasa ${esc(r.penalties === r.home ? r.homeClub.name : r.awayClub.name)} por penaltis</p>` : ''}
  <div class="mine"><div class="grade g${r.grade[0]}"><b>${r.grade}</b><small>${r.rating === null ? 'No jugaste' : r.rating.toFixed(1)}</small></div>
  <dl><dt>Minutos</dt><dd>${r.minutes}</dd>${pairs(roleFacts(st.player.position, { goals: r.goals, assists: r.assists, deeds: st.lastReport?.deeds, conceded: r.conceded }))}<dt>Ingresos</dt><dd class="money">+${r.incomeText}</dd></dl>
  <div class="ovr"><small>OVR</small><b>${p.ovr}</b><span>${p.status}</span></div></div>
  ${plotResult(st)}${matchSheet(r)}${newspaper(st)}${goalResult(st)}${r.notes.map((n) => `<p class="note">${esc(n)}</p>`).join('')}
  <div class="actions">${btn('next', 'Continuar', { tone: 'go big' })}</div></section></main>`;
}

export function decision(st: CareerState): string {
  const d = V.decisionView(st);
  if (!d) return '';
  return `<div class="modal"><section class="panel drama" role="dialog" aria-modal="true" aria-labelledby="dt">${d.past ? '<p class="tagline past">El pasado vuelve</p>' : ''}<h2 id="dt">${esc(d.title)}</h2><p>${esc(d.text)}</p><div class="stack">
  ${d.options.map((o, i) => `<button class="btn option" data-cmd="decide" data-arg="${i}"><span>${esc(o.label)}</span><small>${o.effects.map((e) => `<i class="${e.up ? 'up' : 'dn'}">${e.up ? '▲' : '▼'} ${e.name}</i>`).join(' ')}</small></button>`).join('')}</div></section></div>`;
}

const TYPE = { traspaso: 'Traspaso', cesion: 'Cesión', clausula: 'Pagan tu cláusula', libre: 'Fichaje libre', renovacion: 'Renovación', cantera: 'A su cantera', ascenso: 'Subes al primer equipo' } as const;
export function market(st: CareerState): string {
  const m = V.marketView(st);
  const p = V.playerView(st);
  return `<main class="flow market"><section class="intro"><h1>${m.mustSign ? 'Elige tu próximo club' : 'Mercado abierto'}</h1>
  <p>${m.mustSign ? 'Tu contrato ha terminado. Sin firma no hay temporada.' : m.offers.length ? `Sigues en ${esc(p.club.name)} si no aceptas nada.` : `${p.academy ? '' : 'Nadie ha llamado. '}Sigues en ${esc(p.club.name)}.${p.academy ? ` ${esc(p.academy)}` : ''}`} OVR ${p.ovr}, valor ${p.value}${m.clause ? `, cláusula ${m.clause}` : ''}.</p></section>
  ${ownTable(st)}<div class="offers">${m.offers.map((o) => `<article class="panel offer" style="--club:${/^#[0-9a-f]{6}$/i.test(o.club.primary) ? o.club.primary : '#888'}"><div class="head">${crest(o.club, 52)}<div><b>${esc(o.club.name)}</b><small>${esc(o.league)} · OVR ${o.club.ovr}${o.europe ? ` · Juega ${esc(o.europe)}` : ''}</small></div></div>
    ${o.mentor ? `<p class="tagline past">Te llama ${esc(o.mentor)}, tu mentor</p>` : ''}<p class="kind">${TYPE[o.type]}${o.late ? ' · oferta de último día' : ''}</p>
    ${o.dream ? '<p class="tagline past">Tu club soñado</p>' : ''}${o.academy ? `<p class="note">${esc(o.academy)}</p>` : ''}<dl><dt>Papel</dt><dd>${o.status}</dd><dt>Sueldo por fecha</dt><dd>${o.wage}${o.wageRatio > 50 ? '' : ` <i class="${o.wageRatio >= 1 ? 'up' : 'dn'}">×${o.wageRatio.toFixed(1)}</i>`}</dd><dt>Hasta</dt><dd>${o.until}</dd>${o.fee ? `<dt>Pagan</dt><dd>${o.fee}</dd>` : ''}<dt>Cláusula</dt><dd>${o.clause ?? 'No'}</dd></dl>
    ${o.vetoed ? `<p class="veto">Tu directiva veta la venta. Puedes completar tú la cláusula: ${o.gap}.</p>` : ''}
    ${o.offer.type === 'cesion' && o.offer.proposed.buyOption ? `<p class="note">Pueden comprarte al acabar por ${o.option}. Tú decides si firmas.</p>` : ''}${o.offer.option ? '<p class="note">Ejecutan la opción de compra de tu cesión.</p>' : ''}${o.type === 'renovacion' ? '' : sitButtons(o.offer)}${btn('accept', o.type === 'renovacion' ? 'Renovar' : o.type === 'cantera' ? 'Ir a la cantera' : o.type === 'ascenso' ? 'Subir' : o.vetoed ? `Poner ${o.gap} y salir` : 'Firmar', { arg: o.id, tone: 'go', off: o.vetoed && !o.affordable })}</article>`).join('')}</div>
  <div class="actions">${m.canRetire ? btn('retire', 'Colgar las botas', { tone: 'warn' }) : ''}${btn('next', m.offers.length && !m.mustSign ? 'Quedarme y seguir' : 'Seguir', { tone: m.offers.length ? '' : 'go', off: m.mustSign })}</div></main>`;
}

export function review(st: CareerState): string {
  const r = V.reviewView(st);
  if (!r) return '';
  const p = V.playerView(st);
  const change = r.ovrAfter - r.ovrBefore;
  return `<main class="flow"><section class="panel report"><p class="over">Temporada ${r.year}/${(r.year + 1) % 100}<span>${r.age} años</span></p>
  <div class="season">${hero(p.look, r.club, p.jersey, { size: 190, mood: r.position <= 3 ? 'fiesta' : 'normal', keeper: p.positionShort === 'POR' })}<div><h1>${r.position}.º en ${esc(r.competition)}</h1><p>${esc(r.club.name)}</p>
  <p class="jump ${change >= 0 ? 'up' : 'dn'}">OVR ${r.ovrBefore} → <b>${r.ovrAfter}</b></p></div></div>
  <dl class="line"><dt>Partidos</dt><dd>${r.stats.appearances}</dd>${pairs(roleFacts(st.player.position, r.stats))}<dt>Nota media</dt><dd>${r.stats.averageRating?.toFixed(2) ?? '–'}</dd></dl>
  ${r.honoursText.map((h) => `<p class="trophy"><b>${esc(h)}</b></p>`).join('')}${r.notes.map((n) => `<p class="note">${esc(n)}</p>`).join('')}
  <div class="actions">${btn('next', 'Al mercado de verano', { tone: 'go big' })}</div></section></main>`;
}

export function retirement(st: CareerState): string {
  const r = V.retirementView(st);
  if (!r) return '';
  const p = V.playerView(st);
  const t = r.totals;
  return `<main class="flow farewell"><section class="intro">${hero(p.look, p.club, p.jersey, { size: 230, mood: 'fiesta', keeper: p.positionShort === 'POR' })}<div><p class="over">${esc(p.name)} se retira a los ${r.age}</p><h1>${esc(r.legacyTitle)}</h1>
  <div class="legacy"><i style="width:${r.legacyScore}%"></i></div><p>Legado ${r.legacyScore} de 100${r.last ? ` · ${esc(r.last)}` : ''}</p></div></section>
  <div class="tiles">${[['Partidos', t.appearances], ...roleFacts(st.player.position, t), ['Nota media', t.averageRating?.toFixed(2) ?? '–'], ['Títulos', r.honours.filter((h) => !h.individual).length], ['Internacional', r.internationalCaps], ['Mejor OVR', r.peakOvr], ['Lesiones', `${r.injuries.count} (${r.injuries.relapses} recaídas)`], ['Mayor cláusula pagada', r.clause], ['Ganado', r.earnings]].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
  <div class="two"><section class="panel"><h3>Tus clubes</h3><table><tbody>${r.clubs.map((c) => `<tr><td>${crest(c.club, 24)} ${esc(c.club.name)}${c.loan ? ' (c)' : ''}</td><td>${c.from}–${c.to}</td><td>${c.appearances} PJ</td>${st.player.position === 'POR' ? `<td>${c.cleanSheets} a cero</td>` : `<td>${c.goals} G</td><td>${c.assists} A</td>`}</tr>`).join('')}</tbody></table></section>
  <section class="panel"><h3>Palmarés</h3><div class="shelf">${trophies(r.honours)}</div></section></div>
  <div class="two">${family(st)}${diary(st)}</div>${achievements(st)}
  <section class="panel heir"><h2>El apellido sigue</h2><p>Quince años después, alguien de casa pide jugar en la cancha del barrio. Mismo mundo, otra carrera: hereda parte de tu talento y toda la presión.</p>
  <div class="actions">${btn('heir', 'Seguir con tu hijo', { arg: 'hijo', tone: 'go big' })}${btn('heir', 'Seguir con tu hija', { arg: 'hija', tone: 'go big' })}</div></section>
  <div class="actions">${btn('export', 'Exportar esta carrera')}${btn('create', 'Empezar de cero')}</div></main>`;
}
