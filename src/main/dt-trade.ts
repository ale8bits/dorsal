import { newFilter, type TradeFilter } from '../app/dt-trade.ts';
import type { Game } from '../app/game.ts';
import type { ScoutLine, ScoutProfile, Tone, TradeKind } from '../types/index.ts';
import { view } from '../ui/dt-press.ts';
import { results, ui } from '../ui/dt-trade.ts';

const two = (arg: string): [string, string] => { const at = arg.lastIndexOf(':'); return [arg.slice(0, at), arg.slice(at + 1)]; };
/** Botones de Fichajes, ojeadores y cantera. */
export class TradeDesk {
  private readonly game: Game;
  constructor(game: Game) { this.game = game; }
  private filter(change: Partial<TradeFilter>): void { Object.assign(ui.filter, { shown: newFilter().shown }, change); ui.row = ''; }
  private open(id: string, kind: TradeKind): void { if (this.game.dt.deal.open(id, kind)) { ui.part = 'tratos'; ui.row = ''; window.scrollTo(0, 0); } }
  readonly commands: Record<string, (arg: string) => void> = {
    'ml-pick': (a) => { const [key, n] = two(a); if (this.game.dt.mail(key, Number(n))) view.open = key; },
    'ml-open': (key) => { view.open = view.open === key ? '' : key; this.game.dt.read(key); },
    'ml-part': (p) => { view.part = p as typeof view.part; },
    'pr-say': (tone) => { this.game.dt.press(tone as Tone); },
    'pr-skip': () => { this.game.dt.silence(); },
    'tr-part': (p) => { ui.part = p; ui.row = ''; },
    'tr-row': (id) => { ui.row = ui.row === id ? '' : id; },
    'tr-line': (v) => this.filter({ line: v as ScoutLine }),
    'tr-age': (v) => this.filter({ age: v as TradeFilter['age'] }),
    'tr-order': (v) => this.filter({ order: v as TradeFilter['order'] }),
    'tr-more': (n) => { ui.filter.shown += Number(n); },
    'tr-watch': (id) => { this.game.dt.deal.watch(id); },
    'tr-buy': (id) => this.open(id, 'compra'),
    'tr-loan': (id) => this.open(id, 'cesion'),
    'tr-free': (id) => this.open(id, 'libre'),
    'tr-fee': (a) => { const [id, v] = two(a); this.game.dt.deal.fee(id, Number(v)); },
    'tr-years': (a) => { const [id, v] = two(a); ui.years[id] = Number(v); },
    'tr-wage': (a) => { const [id, v] = two(a); const bid = this.game.state?.manager?.trade.bids.find((b) => b.playerId === id); this.game.dt.deal.wage(id, Number(v), bid?.kind === 'cesion' ? 1 : ui.years[id] ?? bid?.years ?? 3); },
    'tr-drop': (id) => { this.game.dt.deal.drop(id); },
    'tr-list': (a) => { const [id, how] = two(a); this.game.dt.deal.list(id, how as 'venta' | 'cesion' | 'no'); },
    'tr-keep': (id) => { this.game.dt.deal.keep(id); },
    'tr-accept': (a) => { if (confirm('¿Aceptar la oferta? El jugador se va ahora mismo.')) this.game.dt.deal.accept(...two(a)); },
    'tr-push': (a) => { this.game.dt.deal.push(...two(a)); },
    'tr-reject': (a) => { this.game.dt.deal.reject(...two(a)); },
    'sc-line': (v) => { ui.scout.line = v as ScoutLine; },
    'sc-profile': (v) => { ui.scout.profile = v as ScoutProfile; },
    'sc-send': () => { this.game.dt.deal.scout(ui.scout.region, ui.scout.profile === 'juvenil' ? 'todas' : ui.scout.line, ui.scout.profile); },
    'ac-build': () => { this.game.dt.deal.build(); },
    'ac-raise': (id) => { this.game.dt.deal.raise(id); },
    'ac-let': (id) => { if (confirm('¿Dejarle ir? No se puede deshacer.')) this.game.dt.deal.let(id); },
  };
  input(el: HTMLInputElement): void {
    if (el.id !== 'tr-text' || !this.game.state) return;
    this.filter({ text: el.value });
    document.getElementById('tr-list')!.innerHTML = results(this.game.state);
  }
  change(el: HTMLInputElement): boolean {
    if (el.id === 'tr-league') this.filter({ league: el.value });
    else if (el.id === 'tr-afford') this.filter({ afford: el.checked });
    else if (el.id === 'sc-region') ui.scout.region = el.value;
    else return false;
    return true;
  }
}
