import type { MatchPlayer, Role, SceneBeat, SetId } from '../types/index.ts';
import { ease } from './backdrop.ts';
import type { SetDef } from './sets/kit.ts';
import { casa, cena, clinica, despacho, prensa, vestuario } from './sets/inside.ts';
import { aeropuerto, barrio, bus, calle, campo, estadio, fuera, pasillo } from './sets/outside.ts';
import { mesa, sorteo } from './sets/table.ts';
import { Space, type Camera } from './space.ts';

const SETS: Record<SetId, SetDef> = { mesa, sorteo, fuera, pasillo, despacho, prensa, vestuario, campo, estadio, casa, calle, barrio, clinica, bus, aeropuerto, cena };
const HOME: Camera = { x: 0, y: 1.6, z: 0, yaw: 0, rise: 0.34, zoom: 0.95 };

/** Pone en pie una escena: decorado, reparto y cámara. Entre dos planos del mismo sitio, la cámara viaja en vez de cortar. */
export class SceneStage extends Space {
  private from: Camera | null = null;
  private last: SceneBeat | null = null;
  private set: SetId | null = null;
  /** `t`: segundos del plano; `time`: de la escena entera. */
  draw(f: SceneBeat & { talking: boolean }, t: number, time: number, since: number): void {
    this.fit();
    const def = SETS[f.set];
    if (f !== this.last) { this.from = this.set === f.set ? { ...this.cam } : null; this.set = f.set; }
    this.last = f;
    const goal = this.aim(def, f);
    const push = (def.push ?? 0) * ease(t / 7) * (f.shot === 'cerca' ? 0.3 : 1);
    goal.z += push * Math.cos(goal.yaw); goal.x += push * Math.sin(goal.yaw);
    const k = this.from ? ease(t / 0.9) : 1;
    const { from } = this;
    for (const key of Object.keys(HOME) as (keyof Camera)[]) this.cam[key] = from ? from[key] + (goal[key] - from[key]) * k : goal[key];
    this.block(0, 0, this.w, this.h, '#05060c');
    def.draw(this, f, since, time);
    f.cast.forEach((r, i) => this.role(def, r, i, f, since, time));
    this.flush();
    if (f.confetti) this.confetti([f.kit.primary, f.kit.secondary], time);
    this.shade();
    if (!from) this.open(t);
  }

  private aim(def: SetDef, f: SceneBeat): Camera {
    if (f.shot !== 'cerca') return { ...HOME, ...def.cam[f.shot] };
    const i = Math.max(0, f.cast.findIndex((r) => r.actor.id === f.speaker));
    const m = def.marks[i % def.marks.length]!;
    const side = m.left ? 1 : -1;
    // De tres cuartos, mirando a la cara de quien habla.
    return { ...HOME, x: m.x - side * 0.6, y: 1.68 + (m.y ?? 0), z: m.z - 2.15, yaw: side * 0.15, rise: 0.36 };
  }
  private role(def: SetDef, r: Role, i: number, f: SceneBeat & { talking: boolean }, since: number, time: number): void {
    const m = def.marks[i % def.marks.length]!;
    const walk = r.enter && since < 1.5;
    const k = r.enter ? 1 - ease(since / 1.5) : 0;
    const x = m.x + (m.left ? 1 : -1) * k * 3.4;
    const talks = f.talking && f.speaker === r.actor.id;
    // Quien habla mueve las manos; quien escucha, casi no.
    const beat = Math.floor(time * 0.9) % 3;
    const pose = r.pose ?? (talks ? (['palma', 'saludo', undefined] as const)[beat] : undefined);
    const extra: Partial<MatchPlayer> = r.holds === 'trofeo' ? { prop: { kind: 'trofeo' } } as Partial<MatchPlayer> : {};
    const moving = walk || f.set === 'pasillo';
    this.human(r.actor, x, m.z, f.kit, time + i * 0.7, { ...(pose && !moving ? { pose } : {}), ...(m.left ? { left: true } : {}), ...(m.back ? { back: true } : {}), ...(moving ? { walk: 3.2 } : {}), extra, y: m.y ?? 0 });
    if (r.holds && r.holds !== 'trofeo') this.later(m.z - 0.05, () => this.item(r, x, m.z - 0.05, m.left === true, f), x);
  }
  private item(r: Role, x: number, z: number, left: boolean, f: SceneBeat): void {
    const s = left ? -1 : 1;
    if (r.holds === 'camiseta') { this.shirt([x, 1.02, z], 0.72, f.kit, r.actor.jersey ? String(r.actor.jersey) : ''); return; }
    if (r.holds === 'caja') { this.solid(x + s * 0.12, z, 0.6, 0.35, 0.36, '#b98a55', 0.72); this.wall(x + s * 0.12 - 0.05, x + s * 0.12 + 0.05, 0.72, 1.08, z - 0.01, '#e2c08c'); this.wall(x + s * 0.12 - 0.2, x + s * 0.12 - 0.05, 1.08, 1.24, z, f.kit.primary); return; }
    if (r.holds === 'maleta') { this.solid(x + s * 0.5, z, 0.42, 0.22, 0.62, '#2d5c8f'); this.wall(x + s * 0.5 - 0.06, x + s * 0.5 + 0.06, 0.62, 0.9, z, '#1a2230'); return; }
    this.wall(x - 0.3, x + 0.3, 1.02, 1.15, z, f.kit.primary); this.wall(x - 0.1, x + 0.1, 1.02, 1.15, z - 0.01, f.kit.secondary); this.wall(x + s * 0.1, x + s * 0.24, 0.62, 1.04, z, f.kit.primary);
  }
  /** Bordes algo más oscuros: la vista va al centro. */
  private shade(): void {
    const { ctx, w, h } = this;
    const g = ctx.createRadialGradient(w / 2, h * 0.4, h * 0.45, w / 2, h * 0.4, w * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(3,4,12,.5)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
}
