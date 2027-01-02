import { GROUP_END } from '../app/daily.ts';
import { createView, managerSetup, splitPreview, type DtDraft } from '../app/dt.ts';
import type { Game } from '../app/game.ts';
import { benchView } from '../app/dt-team.ts';
import { hudView } from '../app/live.ts';
import type { CareerState, ChatTone, Dial, GroupPlanId, DialId, DtStyle, FameId, Formation, Mentality, PlayStyle, TakerId, WorkId } from '../types/index.ts';
import { createDt, mode } from '../ui/dt-create.ts';
import { benchPanel, openSlot, pickSlot, turnLive, turnPage } from '../ui/dt-board.ts';
import { toggleRow, turnCard } from '../ui/dt-squad.ts';
import { TradeDesk } from './dt-trade.ts';
import type { LiveMatch } from './live.ts';
import { dtFired, dtReport, dtReview, dtShell, toggleSheet } from '../ui/dt.ts';

interface Host { game: Game; /** Los micrófonos y las decisiones se viven en escenas. */ full(): boolean; seed(): number; go(to: 'modo' | 'dt' | 'create' | 'career'): void; settings(): string; mount(live: LiveMatch): void; live(): unknown; nations: { id: string; name: string }[]; look: DtDraft['look'] }

/** El Modo Mánager en pantalla: el borrador del DT y las órdenes de sus botones. */
export class DtDesk {
  readonly trade: TradeDesk;
  /** Quién sale y quién entra, mientras eliges al otro. */
  private out: string | null = null;
  private into: string | null = null;
  /** Al campo: llevando al equipo o dirigiéndolo desde la banda. */
  enter(live: LiveMatch, watch: boolean): void {
    this.out = this.into = null;
    live.panel = () => benchPanel(hudView(this.host.game.view()!, this.host.game.match!), benchView(this.host.game.state!, this.host.game.match!, this.out, this.into), live.resting);
    this.host.mount(live);
    if (!watch) return;
    live.speed = 2;
    const box = document.querySelector('.match')!;
    box.classList.add('watching');
    box.insertAdjacentHTML('beforeend', '<div class="tempo"><button data-cmd="pause">Pizarra</button><button data-cmd="lb-speed" id="lb-speed">×2</button></div>');
  }
  /** Una orden desde la banda, y el menú al día. */
  private order(o: Parameters<Game['dt']['order']>[1]): void {
    const { game } = this.host;
    if (!game.match) return;
    const why = game.dt.order(game.match, o);
    const live = this.host.live() as LiveMatch;
    const at = document.querySelector('.dugout .duo-b')?.scrollTop ?? 0;
    live.setPaused(true);
    const list = document.querySelector('.dugout .duo-b');
    if (list && o.sub === undefined) list.scrollTop = at;
    if (why) document.getElementById('dug-why')!.textContent = why;
  }
  private swap(): void {
    const { out, into } = this;
    if (!out || !into) { this.order({}); return; }
    this.out = this.into = null;
    this.order({ sub: [out, into] });
  }
  readonly draft: DtDraft;
  private readonly host: Host;
  constructor(host: Host) {
    this.host = host;
    this.trade = new TradeDesk(host.game);
    this.draft = { name: '', nationId: 'es', style: 'gegen', start: 'exjugador', seed: 0, aliases: false, look: host.look, league: '', clubId: '', jobless: false };
  }
  mode(): string { return mode(); }
  create(): string { return createDt(this.draft, this.host.nations, createView(this.draft)); }
  screen(st: CareerState, tab: string): string {
    const { phase } = st.manager!;
    if (phase === 'informe') return dtReport(st, this.host.full());
    if (phase === 'despido') return dtFired(st);
    if (phase === 'cierre') return dtReview(st);
    return dtShell(st, tab, () => this.host.settings(), this.host.full());
  }
  /** Nuevo DT, con un mundo nuevo. */
  open(): void { Object.assign(this.draft, { seed: this.host.seed(), clubId: '' }); this.host.go('dt'); }

  readonly commands: Record<string, (arg: string) => void> = {
    'dt-style': (id) => { this.draft.style = id as DtStyle; },
    'dt-fame': (id) => { this.draft.start = id as FameId; },
    'dt-club': (id) => { this.draft.clubId = id; },
    'dt-jobless': (on) => { this.draft.jobless = on === '1'; },
    'dt-start': () => { if (this.host.game.startManager(managerSetup(this.draft))) this.host.go('career'); },
    'dt-sim': () => { this.host.game.dt.simulate(); window.scrollTo(0, 0); },
    'dt-skip': () => { this.host.game.dt.skip(5); window.scrollTo(0, 0); },
    'dt-next': () => { this.host.game.dt.next(); window.scrollTo(0, 0); },
    'dt-row': (id) => toggleRow(id),
    'dt-sheet': (id) => toggleSheet(id),
    'dt-pin': (id) => { this.host.game.dt.pin(id); },
    'dt-renew': (id) => { this.host.game.dt.renew(id); },
    'dt-release': (id) => { if (confirm('¿Rescindir su contrato? Se va del club y no se puede deshacer.')) this.host.game.dt.release(id); },
    'dt-apply': (id) => { this.host.game.dt.apply(id); },
    'dt-decline': (id) => { this.host.game.dt.decline(id); },
    'dt-accept': (id) => {
      const mine = this.host.game.state?.manager?.clubId;
      if (!mine || confirm('Dejas tu club actual ahora mismo. ¿Firmar?')) { if (this.host.game.dt.accept(id)) this.host.go('career'); }
    },
    'dt-resign': () => { if (confirm('¿Dimitir? Te quedas sin equipo hasta que aceptes otra oferta.')) this.host.game.dt.resign(); },
  };
  /** Las de la segunda fase: pizarra, charlas, ayudantes y banda. */
  readonly team: Record<string, (arg: string) => void> = {
    'dt-slot': (n) => pickSlot(n),
    'dt-page': (id) => turnPage(id),
    'dt-card': (id) => turnCard(id),
    'lb-page': (id) => { turnLive(id); this.order({}); },
    'dt-place': (id) => { const n = openSlot(); if (n !== null && this.host.game.dt.place(n, id)) pickSlot(''); },
    'dt-auto': () => { this.host.game.dt.plan({ auto: true }); },
    'dt-form': (f) => { this.host.game.dt.plan({ formation: f as Formation }); pickSlot(''); },
    'dt-play': (p) => { this.host.game.dt.plan({ play: p as PlayStyle }); },
    'dt-ment': (v) => { this.host.game.dt.plan({ mentality: v as Mentality }); },
    'dt-work': (w) => { this.host.game.dt.plan({ work: w as WorkId }); },
    'dt-dial': (a) => { const [id, v] = a.split(':'); this.host.game.dt.plan({ dial: [id as DialId, Number(v) as Dial] }); },
    'dt-hire': (id) => { if (confirm('¿Contratarle? Quien ocupa ese puesto se va.')) this.host.game.dt.hire(id); },
    // Con las escenas quitadas, el plan se hace igual y se cuenta en una línea.
    'dt-group': (id) => { const { game } = this.host; const luck = game.dt.group(id as GroupPlanId); if (luck) game.message = GROUP_END[luck]; },
    'dt-chat': (a) => { const at = a.indexOf(':'); this.host.game.dt.chat(a.slice(at + 1), a.slice(0, at) as ChatTone); },
    // Da igual por quién empieces: en el campo quien sale, en la lista quien entra.
    'lb-out': (id) => { turnLive('cambios'); this.out = this.out === id ? null : id; this.swap(); },
    'lb-in': (id) => { this.into = this.into === id ? null : id; this.swap(); },
    'lb-ment': (v) => this.order({ mentality: v as Mentality }),
    'lb-form': (v) => this.order({ formation: v as Formation }),
    'lb-play': (v) => this.order({ style: v as PlayStyle }),
    'lb-speed': () => { const live = this.host.live() as LiveMatch; live.speed = live.speed === 1 ? 2 : live.speed === 2 ? 4 : 1; document.getElementById('lb-speed')!.textContent = `×${live.speed}`; },
  };
  /** Mientras se escribe o se arrastra: sin redibujar la pantalla. */
  input(el: HTMLInputElement): void {
    this.trade.input(el);
    if (el.id === 'dt-name') { this.draft.name = el.value; document.querySelector('.stage h2')!.textContent = el.value || 'Tu entrenador'; }
    else if (el.id === 'dt-split') {
      const v = splitPreview(Number(el.dataset.pot), Number(el.value));
      document.getElementById('split-a')!.textContent = v.transfers;
      document.getElementById('split-b')!.textContent = v.room;
    }
  }
  /** Al soltar o elegir. Devuelve si hay que redibujar. */
  change(el: HTMLInputElement): boolean {
    if (el.id === 'dt-nation') Object.assign(this.draft, { nationId: el.value, league: '', clubId: '' });
    else if (el.id === 'dt-league') Object.assign(this.draft, { league: el.value, clubId: '' });
    else if (el.id === 'dt-alias') this.draft.aliases = el.checked;
    else if (el.id === 'dt-split') this.host.game.dt.split(Number(el.value));
    else if (el.dataset.taker) this.host.game.dt.taker(el.dataset.taker as TakerId, el.value || null);
    else return this.trade.change(el);
    return true;
  }
}
