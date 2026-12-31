import type { MatchInput, SwitchMode } from '../types/index.ts';
import { link, type LinkEvent } from '../platform/link.ts';
import type { RoomView } from '../ui/room.ts';
import { Lockstep, type Packet, type Sim } from './lockstep.ts';

/** Los dos teléfonos tienen que llevar el mismo juego: sube al cambiar algo del partido. */
export const NET_VERSION = 1;
export interface Deal { home: string; away: string; street: boolean; seed: number; halfSeconds: number; offside: boolean; switching: SwitchMode }
type Message = Packet | { k: 'hola'; v: number; name: string; club: string } | { k: 'club'; club: string } | { k: 'campo'; street: boolean } | { k: 'jugar'; deal: Deal };
interface Hooks { change(): void; start(deal: Deal): void; lost(why: string): void; known(club: string): boolean }

/** La sala de dos teléfonos: buscarse, elegir club y jugar los partidos que quieran. */
export class Room {
  stage: 'fuera' | 'crear' | 'buscar' | 'sala' = 'fuera';
  host = false;
  name = '';
  club = 'rmadrid';
  street = false;
  private other: { name: string; club: string } | null = null;
  private address = '';
  private error = '';
  private readonly found = new Map<string, string>();
  private epoch = 0;
  private step: Lockstep | null = null;
  /** Lo que llega de un partido que este teléfono aún no ha abierto. */
  private early: Packet[] = [];
  private readonly hooks: Hooks;
  constructor(hooks: Hooks) { this.hooks = hooks; link.listen((kind, text) => this.event(kind, text)); }

  get view(): RoomView {
    return { stage: this.stage, host: this.host, name: this.name, club: this.club, street: this.street, other: this.other, address: this.address, error: this.error, found: [...this.found].map(([address, name]) => ({ address, name })) };
  }
  create(): void { this.reset('crear', true); link.host(this.name || 'Un amigo'); }
  search(): void { this.reset('buscar', false); link.search(); }
  join(address: string): void { this.error = 'Entrando…'; link.join(address.trim()); }
  leave(): void { this.reset('fuera', false); link.close(); }
  private reset(stage: Room['stage'], host: boolean): void { this.stage = stage; this.host = host; this.other = null; this.address = this.error = ''; this.found.clear(); this.step = null; this.early = []; this.epoch = 0; }

  pick(club: string): void { this.club = club; this.send({ k: 'club', club }); }
  field(street: boolean): void { this.street = street; this.send({ k: 'campo', street }); }
  /** Solo quien creó la partida da el saque. */
  play(rest: Pick<Deal, 'seed' | 'halfSeconds' | 'offside' | 'switching'>): void {
    if (!this.host || !this.other || this.other.club === this.club) return;
    const deal: Deal = { home: this.club, away: this.other.club, street: this.street, ...rest };
    this.send({ k: 'jugar', deal });
    this.hooks.start(deal);
  }
  /** Partido o tanda nuevos: los dos los abren en el mismo orden. */
  begin(sim: Sim): Lockstep {
    const step = this.step = new Lockstep(++this.epoch, this.host, sim, (p) => this.send(p));
    const waiting = this.early.filter((p) => p.e === step.epoch);
    this.early = this.early.filter((p) => p.e > step.epoch);
    waiting.forEach((p) => step.receive(p));
    return step;
  }
  private send(m: Message): void { link.send(JSON.stringify(m)); }

  private event(kind: LinkEvent, text: string): void {
    if (kind === 'direccion') this.address = text;
    else if (kind === 'partida') { const at = text.indexOf('|'); if (this.stage !== 'buscar' || this.found.get(text.slice(0, at)) === text.slice(at + 1)) return; this.found.set(text.slice(0, at), text.slice(at + 1) || 'Partida'); }
    else if (kind === 'fallo') { this.error = text; if (this.stage === 'buscar') link.search(); }
    else if (kind === 'unidos') this.send({ k: 'hola', v: NET_VERSION, name: this.name || 'Tu rival', club: this.club });
    else if (kind === 'cortado') { this.reset('fuera', false); this.hooks.lost('Se cortó la conexión con el otro celular.'); return; }
    else { this.message(text); return; }
    this.hooks.change();
  }
  private message(text: string): void {
    let m: Message;
    try { m = JSON.parse(text) as Message; } catch { return; }
    if (m.k === 'i' || m.k === 'h' || m.k === 'need' || m.k === 's') {
      if (this.step?.epoch === m.e) this.step.receive(m);
      else if (m.e > this.epoch) this.early.push(m);
      return;
    }
    if (m.k === 'hola') {
      if (m.v !== NET_VERSION) { this.leave(); this.hooks.lost('Los dos celulares necesitan la misma versión del juego.'); return; }
      this.stage = 'sala'; this.error = '';
      this.other = { name: String(m.name).slice(0, 24), club: this.hooks.known(m.club) ? m.club : 'barca' };
      if (this.host) this.send({ k: 'campo', street: this.street });
    } else if (m.k === 'club' && this.other && this.hooks.known(m.club)) this.other.club = m.club;
    else if (m.k === 'campo' && !this.host) this.street = m.street === true;
    else if (m.k === 'jugar' && !this.host && this.stage === 'sala') {
      const d = m.deal;
      if (this.hooks.known(d.home) && this.hooks.known(d.away)) this.hooks.start(d);
      return;
    }
    this.hooks.change();
  }
}
