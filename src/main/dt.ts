import { createView, managerSetup, splitPreview, type DtDraft } from '../app/dt.ts';
import type { Game } from '../app/game.ts';
import type { CareerState, DtStyle, FameId } from '../types/index.ts';
import { createDt, mode } from '../ui/dt-create.ts';
import { dtFired, dtReport, dtReview, dtShell, toggleRow } from '../ui/dt.ts';

interface Host { game: Game; seed(): number; go(to: 'modo' | 'dt' | 'create' | 'career'): void; settings(): string; nations: { id: string; name: string }[]; look: DtDraft['look'] }

/** El Modo Mánager en pantalla: el borrador del DT y las órdenes de sus botones. */
export class DtDesk {
  readonly draft: DtDraft;
  private readonly host: Host;
  constructor(host: Host) {
    this.host = host;
    this.draft = { name: '', nationId: 'es', style: 'gegen', start: 'exjugador', seed: 0, aliases: false, look: host.look, league: '', clubId: '', jobless: false };
  }
  mode(): string { return mode(); }
  create(): string { return createDt(this.draft, this.host.nations, createView(this.draft)); }
  screen(st: CareerState, tab: string): string {
    const { phase } = st.manager!;
    if (phase === 'informe') return dtReport(st);
    if (phase === 'despido') return dtFired(st);
    if (phase === 'cierre') return dtReview(st);
    return dtShell(st, tab, () => this.host.settings());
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
  /** Mientras se escribe o se arrastra: sin redibujar la pantalla. */
  input(el: HTMLInputElement): void {
    if (el.id === 'dt-name') { this.draft.name = el.value; document.querySelector('.stage h2')!.textContent = el.value || 'Sin nombre'; }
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
    else return false;
    return true;
  }
}
