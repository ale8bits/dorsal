import { staffView } from '../app/dt-team.ts';
import type { CareerState } from '../types/index.ts';
import { btn, esc } from './kit.ts';

export function staff(st: CareerState): string {
  const v = staffView(st);
  if (!v) return '';
  const dots = (n: number) => `<span class="lv" aria-label="Nivel ${n} de 5">${'●'.repeat(n)}${'○'.repeat(5 - n)}</span>`;
  return `<section class="panel"><h3>Cuerpo técnico <span>${v.bill}/sem</span></h3><p class="fine">Contratar a uno sustituye al que tienes. La prima sale del presupuesto de fichajes: te quedan ${v.budget}.</p>${v.roles.map((r) => `<details class="aide"><summary><i>${r.icon}</i><b>${r.name}<small>${r.now ? `${esc(r.now.name)} · ${r.now.wage}/sem` : 'Vacante'}</small></b>${dots(r.now?.level ?? 0)}</summary><p class="fine">${r.text}</p>${r.hire.map((h) => `<p class="tie"><span>${esc(h.name)} ${dots(h.level)}<small>${h.wage}/sem</small></span>${btn('dt-hire', h.better ? 'Contratar' : 'Cambiar', { arg: h.id, sub: `Prima ${h.fee}`, off: !h.can, tone: h.better && h.can ? 'go' : '' })}</p>`).join('') || '<p class="fine">Nadie disponible ahora. Pregunta más adelante.</p>'}</details>`).join('')}</section>`;
}
