import { archetypeOf } from '../engine/career/squads.ts';
import { overall } from '../engine/career/rating.ts';
import { clubOf, userOvr } from '../engine/career/world.ts';
import type { CareerState, Gesture, HookReason, MatchEvent, MatchPlayer, MatchState, Side, Vec2 } from '../types/index.ts';
import { replayState, type Frame } from './live.ts';
import { clubView, matchVisuals } from './views.ts';
import { REFEREE_STYLES, refereeName } from '../data/referees.ts';

/** Escenas que se intercalan con el partido parado. Solo se ven: no tocan el partido. */
export interface Shot { /** Cambia el rótulo mientras se ve. */ text?: string; players: MatchPlayer[]; focus: { x: number; y: number; view: number }; ball?: MatchState['ball']; owner?: string | null; line?: OffsideLine }
/** Fuera de juego: la línea del último defensa y la de quien estaba adelantado. */
/** `who` y `last`: el adelantado y el último defensa; la línea se pone donde acaba el dibujo de cada uno. `dir`: hacia dónde se ataca. */
export interface OffsideLine { x: number; at: Vec2; label: string; k: number; who: string; last: string | null; dir: number }
export interface Film { /** Hasta este segundo no se sabe qué decide el árbitro: ni título ni color, solo `before`. */ reveal?: number; before?: string; /** Segundos en los que suena el silbato. */ whistles?: number[]; seconds: number; title: string; text: string; tone: string; at(t: number): Shot }

const DOWN = Math.PI / 2;
const clamp01 = (k: number): number => Math.max(0, Math.min(1, k));
export const smooth = (k: number): number => { const c = clamp01(k); return c * c * (3 - 2 * c); };

type Pose = Partial<Pick<MatchPlayer, 'gesture' | 'prop' | 'hands' | 'facing' | 'yellow'>>;
/** Un jugador del partido, puesto a actuar. */
export const act = (p: MatchPlayer, pos: Vec2, vel: Vec2, o: Pose = {}): MatchPlayer => {
  const speed = Math.hypot(vel.x, vel.y);
  const { gesture: _g, prop: _p, ...rest } = p;
  return { ...rest, pos, vel, facing: speed > 0.1 ? Math.atan2(vel.y, vel.x) : DOWN, action: 'libre', actionLock: 0, mood: null, hands: false, energy: 100, yellow: false, ...o };
};
export const official = (m: MatchState, n = 0): MatchPlayer => ({
  ...m.players[0]!, id: `arbitro${n}`, name: '', jersey: 0, position: 'MC', referee: true, look: [{ skin: 1, hair: 1, hairColor: 0 }, { skin: 3, hair: 0, hairColor: 0 }, { skin: 0, hair: 2, hairColor: 2 }, { skin: 2, hair: 1, hairColor: 1 }][n % 4]!,
});
/** Recorre una línea quebrada: dónde está a `d` metros del principio y con qué velocidad. */
export function along(points: Vec2[], d: number, v: number): { pos: Vec2; vel: Vec2; done: boolean } {
  let left = Math.max(0, d);
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (left < len) { const [ux, uy] = [(b.x - a.x) / len, (b.y - a.y) / len]; return { pos: { x: a.x + ux * left, y: a.y + uy * left }, vel: d > 0 ? { x: ux * v, y: uy * v } : { x: 0, y: 0 }, done: false }; }
    left -= len;
  }
  return { pos: { ...points.at(-1)! }, vel: { x: 0, y: 0 }, done: true };
}
const everyone = (m: MatchState): MatchPlayer[] => [...m.players, ...m.teams.local.replaced, ...m.teams.visitante.replaced, ...m.teams.local.bench, ...m.teams.visitante.bench];
export const find = (m: MatchState, id: string | null | undefined): MatchPlayer | undefined => everyone(m).find((p) => p.id === id);

/** Lo que tarda en decidirse: llega, se lo piensa y entonces lo enseña. */
const DECIDES = 1.75;
const foulSpot = (m: MatchState): Vec2 => ({ x: Math.max(-m.pitch.length / 2 + 8, Math.min(m.pitch.length / 2 - 8, m.setPiece?.at.x ?? m.ball.x)), y: Math.max(-m.pitch.width / 2 + 5, Math.min(m.pitch.width / 2 - 5, m.setPiece?.at.y ?? m.ball.y)) });
/** Solo avisa: el mismo paseo y la misma duda que con una tarjeta, pero la mano sale del bolsillo vacía. */
export function warnFilm(m: MatchState, e: MatchEvent): Film | null {
  const who = find(m, e.playerId);
  if (!who || who.sentOff) return null;
  const at = foulSpot(m);
  const mates = m.players.filter((p) => p.side === who.side && p.id !== who.id && p.position !== 'POR').slice(-2);
  return {
    seconds: 3.9, tone: 'aviso', title: 'SOLO AVISO', text: `${who.name} se libra. A la próxima, tarjeta.`, before: `Falta de ${who.name}`, reveal: DECIDES,
    at: (t) => {
      const walk = along([{ x: at.x - 5.4, y: at.y }, { x: at.x - 1.35, y: at.y }], t * 4.6, 4.6);
      const told = t > DECIDES;
      return {
        focus: { x: at.x + 0.2, y: at.y - 0.4, view: 15 - smooth(t / 1.2) * 4.5 },
        players: [
          act(official(m, m.referee?.who), walk.pos, walk.vel, walk.done ? { facing: 0.2, gesture: !told ? 'piensa' : t < 3 ? 'mano' : 'firme' } : {}),
          act(who, { x: at.x + 1.35, y: at.y }, { x: 0, y: 0 }, { facing: Math.PI - 0.2, gesture: told && t > 2.5 ? 'cabizbajo' : 'agradece' }),
          ...mates.map((p, i) => act(p, { x: at.x + 3 + i * 1.5, y: at.y - 1.7 - i * 0.7 }, { x: 0, y: 0 }, { facing: Math.PI - 0.3, ...(i ? {} : { gesture: told ? 'palma' as const : 'agradece' as const }) })),
        ],
      };
    },
  };
}
/** El árbitro llega, se lo piensa, saca la tarjeta y la enseña. Con la segunda amarilla, enseña las dos. */
export function cardFilm(m: MatchState, e: MatchEvent): Film | null {
  const who = find(m, e.playerId);
  if (!who) return null;
  const double = e.type === 'roja' && e.second === true;
  const at = foulSpot(m);
  const mates = m.players.filter((p) => p.side === who.side && p.id !== who.id && p.position !== 'POR').slice(-2);
  const seconds = double ? 4.9 : 3.7;
  return {
    seconds, before: `Falta de ${who.name}`, reveal: DECIDES, tone: e.type, title: double ? 'DOBLE AMARILLA' : e.type === 'roja' ? 'TARJETA ROJA' : 'TARJETA AMARILLA', text: `${who.name} · ${double || e.type === 'roja' ? 'expulsado' : `${e.minute}'`}`,
    at: (t) => {
      const walk = along([{ x: at.x - 5.4, y: at.y }, { x: at.x - 1.35, y: at.y }], t * 4.6, 4.6);
      const up = t > DECIDES;
      const red = e.type === 'roja' && (!double || t > DECIDES + 1.3);
      const swap = double && t > DECIDES + 1.05 && t <= DECIDES + 1.3;
      const leaving = e.type === 'roja' && t > seconds - 1.1;
      const go = along([{ x: at.x + 1.35, y: at.y }, { x: at.x + 9, y: at.y + 1.5 }], (t - seconds + 1.1) * 2.2, 2.2);
      return {
        focus: { x: at.x + 0.2, y: at.y - 0.4, view: 15 - smooth(t / 1.2) * 4.5 },
        players: [
          act(official(m, m.referee?.who), walk.pos, walk.vel, { ...(walk.done ? { facing: 0.2 } : {}), ...(up && !swap ? { gesture: 'tarjeta' as const, prop: { kind: red ? 'roja' as const : 'amarilla' as const } } : walk.done && !up ? { gesture: 'piensa' as const } : {}) }),
          act(who, leaving ? go.pos : { x: at.x + 1.35, y: at.y }, leaving ? go.vel : { x: 0, y: 0 }, { ...(leaving ? {} : { facing: Math.PI - 0.2 }), gesture: up ? (e.type === 'roja' ? 'lamenta' : 'cabizbajo') : 'agradece' }),
          ...mates.map((p, i) => act(p, { x: at.x + 3 + i * 1.5, y: at.y - 1.7 - i * 0.7 }, { x: 0, y: 0 }, { facing: Math.PI - 0.3, ...(i ? {} : { gesture: 'agradece' as const }) })),
        ],
      };
    },
  };
}

/** Cinco maneras de irse y cinco de entrar. */
export const EXITS: { name: string; speed: number; gesture: Gesture; stop?: boolean }[] = [
  { name: 'aplaude a la grada', speed: 1.9, gesture: 'aplaude' },
  { name: 'choca la mano con quien entra', speed: 3, gesture: 'palma', stop: true },
  { name: 'cabizbajo', speed: 1.6, gesture: 'cabizbajo' },
  { name: 'no se lo cree', speed: 2, gesture: 'lamenta' },
  { name: 'saluda con los brazos en alto', speed: 2.4, gesture: 'agradece' },
];
const INJURED: (typeof EXITS)[number] = { name: 'lesionado', speed: 1.3, gesture: 'cojea' };
export const ENTRIES: { name: string; wait: Gesture; run: Gesture | null; speed: number }[] = [
  { name: 'salta y sale al esprint', wait: 'saltos', run: null, speed: 7 },
  { name: 'mira al cielo', wait: 'cielo', run: null, speed: 4.6 },
  { name: 'anima a los suyos', wait: 'anima', run: 'anima', speed: 4 },
  { name: 'estira y sale al trote', wait: 'estira', run: null, speed: 3.4 },
  { name: 'choca la mano y aplaude', wait: 'palma', run: 'aplaude', speed: 4.4 },
];

export const HOOK_TEXT: Record<HookReason, string> = { nota: 'No es tu día', cansancio: 'Estás fundido', rotacion: 'Te guarda para el próximo', despedida: 'Todo el estadio, en pie' };
/** Lo que se oye desde la banda antes de cambiarte. */
export const HOOK_WARNING: Record<HookReason, string> = { nota: 'El DT mira al banquillo: mejora o te cambia', cansancio: 'El DT te ve cansado: guarda aire o te cambia', rotacion: '', despedida: '' };
/** Los cambios de un equipo en una parada: el cuarto árbitro con la tabla, los que se van y los que entran. `turn` alterna las animaciones. */
export function changeFilm(m: MatchState, events: MatchEvent[], turn: number): Film | null {
  // En tu despedida sales solo: los demás cambios de esa parada no se enseñan.
  const bye = events.filter((e) => e.why === 'despedida');
  const pairs = (bye.length ? bye : events).flatMap((e) => { const [a, b] = [find(m, e.outId), find(m, e.playerId)]; return a && b ? [{ out: a, in: b, hurt: e.hurt === true, why: e.why }] : []; });
  if (!pairs.length) return null;
  const line = -m.pitch.width / 2;
  const each = 1.25;
  const cross = 0.7 + pairs.length * each * 0.5;
  const seconds = cross + 4.2 + (pairs.length - 1) * 0.5;
  return {
    seconds, tone: 'cambio', title: pairs.some((p) => p.why === 'despedida') ? 'ADIÓS, LEYENDA' : pairs.some((p) => p.why) ? 'EL DT TE CAMBIA' : pairs.some((p) => p.hurt) ? 'CAMBIO POR LESIÓN' : pairs.length > 1 ? `${pairs.length} CAMBIOS` : 'CAMBIO', text: pairs.map((p) => `▼ ${p.out.name}   ▲ ${p.in.name}`).join('  ·  ') + pairs.filter((p) => p.why).map((p) => `  ·  ${HOOK_TEXT[p.why!]}`).join(''),
    at: (t) => {
      const shown = pairs[Math.min(pairs.length - 1, Math.floor(Math.max(0, t - 0.3) / each))]!;
      const players = [act(official(m, 3), { x: -2.6, y: line + 0.1 }, { x: 0, y: 0 }, { gesture: 'tabla', prop: { kind: 'tabla', out: shown.out.jersey, in: shown.in.jersey } })];
      pairs.forEach((p, i) => {
        const leave = p.hurt ? INJURED : EXITS[(turn + i) % EXITS.length]!;
        const enter = ENTRIES[(turn * 2 + i + 1) % ENTRIES.length]!;
        const x = 0.4 + i * 2.6;
        const gate = { x, y: line + 0.7 };
        // Quien sale llega a la línea en `meet`; hasta entonces, el otro espera.
        const meet = cross + 1 + i * 0.5;
        const away = [{ x: x + 3.5, y: line + 0.7 + leave.speed * meet }, { x: x + 0.8, y: line + 0.9 }, { x: x + 1.4, y: line - 1.6 }];
        const reach = Math.hypot(away[0]!.x - away[1]!.x, away[0]!.y - away[1]!.y);
        const pause = leave.stop ? 0.45 : 0;
        const s = t < meet ? t / meet * reach : reach + Math.max(0, t - meet - pause) * leave.speed;
        const out = along(away, s, leave.speed);
        if (!out.done) players.push(act(p.out, out.pos, t > meet && t < meet + pause ? { x: 0, y: 0 } : out.vel, { gesture: leave.gesture, ...(t > meet && t < meet + pause ? { facing: Math.PI } : {}) }));
        const start = meet + 0.35 + pause;
        const run = along([gate, { x: x - 2, y: line + 26 }], Math.max(0, t - start) * enter.speed, enter.speed);
        const going = t > start;
        const greet = Math.abs(t - meet - 0.15) < 0.4;
        players.push(act(p.in, run.pos, run.vel, going ? (enter.run ? { gesture: enter.run } : {}) : { gesture: greet && leave.stop ? 'palma' : enter.wait, ...(greet ? { facing: 0.4 } : {}) }));
      });
      const k = smooth((t - cross + 0.4) / 0.9);
      const wide = 13.5 + (pairs.length - 1) * 2.6;
      return { players, focus: { x: -2.3 + k * (3.2 + (pairs.length - 1) * 1.2), y: line - 0.6 + k * 2.4, view: 9.5 + k * (wide - 9.5) } };
    },
  };
}

export const metres = (by: number): string => (by < 1 ? `${Math.max(1, Math.round(by * 100))} cm` : `${by.toFixed(2).replace('.', ',')} m`);
/** Fuera de juego, en cuatro tiempos: el instante parado con la línea; la cámara se aleja y se ve que justo ahí sale el pase; la jugada entera; y el árbitro pita. `frames`: 30 por segundo, la última es ahora. */
export function offsideFilm(m: MatchState, e: MatchEvent, frames: Frame[]): Film | null {
  const who = find(m, e.playerId);
  const at = frames.length - 1 - Math.round((e.offside?.ago ?? 99) * 30);
  if (!who || !e.offside || at < 0) return null;
  const { line, by, still } = e.offside;
  const stop = replayState(m, frames[at]!);
  // La parada usa la foto que se guardó al salir el pase, no el fotograma más parecido.
  if (still) {
    stop.players = stop.players.map((p) => { const q = still.spots.find((o) => o.id === p.id); return q ? { ...p, pos: { x: q.x, y: q.y }, facing: q.facing } : p; });
    stop.ball = { ...stop.ball, ...still.ball };
  }
  const spot = stop.players.find((p) => p.id === who.id)?.pos;
  if (!spot) return null;
  // En el encuadre caben los dos: el adelantado y el defensa que marca la línea.
  const mark = stop.players.find((p) => p.id === still?.last)?.pos ?? spot;
  const close = Math.min(44, Math.max(17, Math.abs(mark.y - spot.y) * 1.9 + 9));
  const near = { x: (line + spot.x) / 2, y: (spot.y + mark.y) / 2 + close * 0.13, view: close };
  // Alejada, entran también quien pasa y el balón.
  const far = { x: (stop.ball.x + spot.x) / 2, y: (stop.ball.y + spot.y) / 2, view: Math.min(75, Math.max(close + 8, Math.abs(stop.ball.x - spot.x) * 1.35 + 14, Math.abs(stop.ball.y - spot.y) * 2 + 14)) };
  const from = Math.max(0, at - 30);
  const [zoom, play] = [2.3, 4.6];
  const pass = play + (at - from) / 20;
  const end = play + (frames.length - 1 - from) / 20;
  const seconds = end + 1.9;
  const drawn = (k: number): OffsideLine => ({ x: line, at: { ...spot }, label: metres(by), k, who: who.id, last: still?.last ?? null, dir: who.side === 'local' ? 1 : -1 });
  const blow = { x: clampTo(far.x, m.pitch.length / 2 - 6), y: clampTo(far.y, m.pitch.width / 2 - 6) };
  return {
    seconds, tone: 'fuera-de-juego', title: 'FUERA DE JUEGO', text: `${who.name} · adelantado ${metres(by)}`, whistles: [0.15, end + 0.35],
    at: (t) => {
      if (t < play) {
        const k = smooth((t - zoom) / 0.9);
        return { players: stop.players, ball: stop.ball, owner: stop.ballOwnerId, focus: { x: near.x + (far.x - near.x) * k, y: near.y + (far.y - near.y) * k, view: near.view + (far.view - near.view) * k }, line: drawn(smooth((t - 0.5) / 0.5)), ...(t > zoom ? { text: 'Justo aquí sale el pase' } : {}) };
      }
      if (t < end) {
        const s = replayState(m, frames[Math.min(frames.length - 1, from + Math.floor((t - play) * 20))]!);
        return { players: s.players, ball: s.ball, owner: s.ballOwnerId, focus: { x: (s.ball.x + far.x) / 2, y: (s.ball.y + far.y) / 2, view: Math.max(30, far.view) }, text: t < pass ? 'La jugada completa' : `${who.name} ya estaba adelantado` };
      }
      return { players: [act(official(m, m.referee?.who), blow, { x: 0, y: 0 }, { gesture: 'agradece' })], focus: { x: blow.x, y: blow.y - 0.4, view: 12 }, text: 'El árbitro lo señala' };
    },
  };
}
const clampTo = (v: number, most: number): number => Math.max(-most, Math.min(most, v));

/** Salida al campo, himno y saludo de manos. */
export function openingFilm(m: MatchState, home: string, away: string, cup: string): Film {
  const top = -m.pitch.width / 2 - 1.8;
  const row = -m.pitch.width / 2 + Math.min(13, m.pitch.width * 0.42);
  const side = (s: Side) => m.players.filter((p) => p.side === s).sort((a, b) => Number(b.position === 'POR') - Number(a.position === 'POR'));
  const teams = [side('local'), side('visitante')] as const;
  const n = Math.max(teams[0].length, teams[1].length);
  const v = 4.4;
  const slot = (dir: number, i: number): number => dir * (3.4 + 1.5 * i);
  const lined = (row - top + 3.4 + 1.5 * (n - 1) + 1.4 * (n - 1) - 6) / v + 0.2;
  const greet = Math.max(lined, 3) + 2.4;
  const pace = 3.4;
  const seconds = greet + Math.min(5.2, 3 + n * 0.25);
  return {
    seconds, tone: 'himno', title: cup, text: `${home} – ${away}`,
    at: (t) => {
      const players: MatchPlayer[] = [];
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 1.4;
        const go = along([{ x: x * 0.5, y: top }, { x, y: row }], t * v + 7 - Math.abs(i - 1) * 1.2, v);
        players.push(act(official(m, i), go.pos, go.vel, i === 1 ? { hands: true } : {}));
      }
      const shaking = t > greet;
      const train = shaking ? (t - greet) * pace : 0;
      const guests = teams[1].map((p, i) => {
        // El primero en salir va al hueco más lejano, para no cruzarse.
        const place = slot(1, n - 1 - i);
        if (shaking) {
          const go = along([{ x: place, y: row }, { x: place - 1, y: row + 1.15 }, { x: -60, y: row + 1.15 }], train, pace);
          return act(p, go.pos, go.vel, go.pos.x < 2.4 && go.pos.x > slot(-1, n) ? { gesture: 'saludo', facing: Math.PI } : {});
        }
        const d = t * v + 6 - i * 1.4;
        const go = along([{ x: 1.5, y: top }, { x: 1.5, y: row }, { x: place, y: row }], d, v);
        return d > 0 ? act(p, go.pos, go.vel, go.done && t > lined ? { gesture: 'firme' } : {}) : null;
      });
      const hosts = teams[0].map((p, i) => {
        const place = slot(-1, n - 1 - i);
        const d = t * v + 6 - i * 1.4;
        const go = along([{ x: -1.5, y: top }, { x: -1.5, y: row }, { x: place, y: row }], d, v);
        const near = shaking && guests.some((g) => g && Math.abs(g.pos.x - place - 0.4) < 0.85 && g.pos.y > row + 0.5);
        return d > 0 ? act(p, go.pos, go.vel, near ? { gesture: 'saludo', facing: 0.9 } : go.done && t > lined && !shaking ? { gesture: 'firme' } : {}) : null;
      });
      for (const p of [...hosts, ...guests]) if (p) players.push(p);
      const span = 1.5 * n + 4;
      const k = smooth(t / Math.max(3, lined));
      const pan = smooth((t - lined) / (greet - lined));
      const focus = shaking ? { x: -5.5, y: row + 0.4, view: 17 } : t < lined ? { x: 0, y: top + 3 + (row - top - 3) * k, view: 20 + k * Math.min(18, span * 0.9) } : { x: (pan - 0.5) * span * 0.9, y: row, view: 20 };
      return { players, focus };
    },
  };
}

/** Las dos alineaciones con su dibujo y la media de cada uno. */
export function lineupView(st: CareerState, m: MatchState) {
  const visuals = matchVisuals(st, m);
  const team = (side: Side) => {
    const club = clubOf(st, m.teams[side].clubId);
    const players = m.players.filter((p) => p.side === side).map((p) => ({
      name: p.id === m.userId ? st.player.name : p.name, jersey: p.jersey, position: p.position, x: p.slot.x, y: p.slot.y, look: p.look, me: p.id === m.userId,
      // La media de verdad, sin lo que suma o resta la dificultad.
      ovr: p.id === m.userId ? userOvr(st) : club.squad.find((q) => q.id === p.id)?.ovr ?? overall(p.skill, archetypeOf(p.position)),
    }));
    return { club: clubView(club), kit: visuals.kits[side], change: side === 'visitante' && visuals.change === true, formation: m.pitch.boundary === 'muros' ? '5 contra 5' : m.teams[side].formation, players, ovr: Math.round(players.reduce((sum, p) => sum + p.ovr, 0) / Math.max(1, players.length)) };
  };
  const ref = m.referee && { name: refereeName(m.referee.who), kind: REFEREE_STYLES[m.referee.style].name, text: REFEREE_STYLES[m.referee.style].text };
  return { teams: [team('local'), team('visitante')] as const, referee: ref ?? null };
}
export type LineupView = ReturnType<typeof lineupView>;
