import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, Club, Memory, SquadPlayer } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { streamRng, type Rng } from '../core/rng.ts';
import { roleOf } from './roles.ts';
import { currentSlot, isNational, nextUserFixture } from './schedule.ts';
import { clubOf, inLeague, makeSquadPlayer, userOvr, isMinor } from './world.ts';

const M = BALANCE_CONFIG.memory;
export const memoryOf = (st: CareerState): Memory => (st.memory ??= { turn: 0, queue: [], pledge: null, friend: null, mentor: null, exits: [], kept: 0, broken: 0, diary: [] });
const dice = (st: CareerState, salt: number): Rng => streamRng(st.seed, 'drama', 700_000 + memoryOf(st).turn * 20 + st.season.year * 7 + salt);
const isTeam = inLeague;

export function note(st: CareerState, text: string): void {
  const m = memoryOf(st);
  m.diary.unshift({ year: st.date.year, text });
  m.diary.length = Math.min(m.diary.length, M.diaryLimit);
}
/** La decisión queda sembrada: volverá dentro de unas fechas. */
export function plant(st: CareerState, eventId: string | null | undefined, who: string): void {
  if (!eventId) return;
  const m = memoryOf(st);
  const [min, max] = M.echoAfter;
  m.queue.push({ eventId, who, due: m.turn + min + Math.floor(dice(st, 1)() * (max - min)), year: st.date.year, clubId: st.player.clubId });
}

/** Quien promete en público, queda apuntado. Solo una promesa a la vez. */
export function pledge(st: CareerState, to: 'prensa' | 'dt', who: string): boolean {
  const m = memoryOf(st);
  if (m.pledge) return false;
  const a = roleOf(st);
  const kind = a === 'DC' || a === 'EXT' ? 'goles' : a === 'MC' || a === 'MCO' ? 'participar' : a === 'MCD' ? 'victorias' : 'ceros';
  m.pledge = { to, who, kind, need: kind === 'ceros' ? M.pledge.sheets : M.pledge.need, done: 0, left: M.pledge.matches, clubId: st.player.clubId, ...(st.player.injury ? { hurt: true as const } : {}) };
  return true;
}
/** Una buena charla de vestuario hace un amigo; las siguientes lo afianzan. */
export function befriend(st: CareerState, name: string): void {
  const m = memoryOf(st);
  if (m.friend) { if (m.friend.name === name) m.friend.bond = clamp(m.friend.bond + M.friend.talk, 0, 100); return; }
  const q = clubOf(st, st.player.clubId).squad.find((x) => x.name === name && x.id !== 'nemesis');
  if (!q) return;
  m.friend = { id: q.id, name: q.name, look: q.look ?? { skin: 2, hair: 1, hairColor: 0 }, clubId: st.player.clubId, bond: M.friend.start, faced: 0 };
  note(st, `${q.name} y tú os hacéis amigos en el vestuario del ${clubOf(st, st.player.clubId).identity.name}.`);
}

const ago = (years: number): string => (years < 1 ? 'unos meses' : years === 1 ? 'un año' : `${years} años`);

/** Tras cada partido: mira si algo del pasado llama a la puerta. `hurt`: llegaste a esta fecha lesionado. */
export function remember(st: CareerState, hurt = false): void {
  const m = memoryOf(st);
  const r = st.lastReport;
  m.turn++;
  const raise = (eventId: string, who: string, vars: Record<string, string> = {}) => { st.pendingDecision = { eventId, who, vars }; st.dramaCooldown = Math.max(st.dramaCooldown, 1); };
  const p = m.pledge;
  const now = st.player.injury !== null;
  // Lesionado no se falta a la palabra: lo que no juegas no cuenta, y quien te oyó lo entiende.
  const out = p && r && ((hurt && r.minutes === 0) || (!hurt && now && p.done + (p.kind === 'victorias' || p.kind === 'ceros' ? 0 : r.goals + (p.kind === 'participar' ? r.assists : 0)) < p.need));
  if (out) {
    if (!hurt) p.done += p.kind === 'goles' ? r.goals : p.kind === 'participar' ? r.goals + r.assists : 0;
    if (!p.hurt && now) {
      p.hurt = true;
      note(st, `Tu lesión deja en espera lo prometido ${p.to === 'dt' ? 'al DT' : 'a la prensa'}.`);
      if (!st.pendingDecision) { raise(`promesa-lesion-${p.to}`, p.who, {}); return; }
    }
  } else if (p && r) {
    delete p.hurt;
    const mine = r.home === st.player.clubId || r.home.startsWith('nat-') && r.home === `nat-${st.player.nationality}` ? 0 : 1;
    p.done += p.kind === 'goles' ? r.goals : p.kind === 'participar' ? r.goals + r.assists : p.kind === 'ceros' ? Number(r.minutes > 0 && r.score[1 - mine]! === 0) : Number(r.score[mine]! > r.score[1 - mine]!);
    p.left--;
    const kept = p.done >= p.need;
    if (p.to === 'dt' && p.clubId !== st.player.clubId) m.pledge = null;
    else if (kept || p.left <= 0) {
      m.pledge = null;
      if (kept) m.kept++; else m.broken++;
      const deed = `${p.need} ${{ goles: 'goles', participar: 'goles o asistencias', victorias: 'victorias', ceros: 'portería a cero' }[p.kind]} en ${M.pledge.matches} partidos`;
      note(st, `${kept ? 'Cumpliste' : 'No cumpliste'} lo prometido ${p.to === 'dt' ? 'al DT' : 'a la prensa'}: ${deed}.`);
      raise(`promesa-${kept ? 'cumplida' : 'rota'}-${p.to}`, p.who, { deed });
      return;
    }
  }
  if (st.pendingDecision) return;
  if (r?.brawl) { raise(r.red ? 'rina-expulsado' : 'rina', clubOf(st, st.player.clubId).coachName); return; }
  const f = m.friend;
  const home = f && st.clubs.find((c) => isTeam(c) && c.squad.some((q) => q.id === f.id));
  if (f && !home) { m.friend = null; note(st, `${f.name}, tu amigo, se retira.`); raise('amigo-retiro', f.name); return; }
  if (f && home) f.clubId = home.id;
  const slot = currentSlot(st);
  const next = slot && !isNational(slot) ? nextUserFixture(st) : undefined;
  const other = next && (next.home === st.player.clubId ? next.away : next.home);
  if (other) {
    if (f && f.clubId === other && f.faced !== st.season.year) { f.faced = st.season.year; raise('amigo-enfrente', f.name, { other: clubOf(st, other).identity.name }); return; }
    const exit = m.exits.find((e) => e.clubId === other);
    if (exit && exit.back !== st.season.year && (exit.fans >= M.exit.loved || exit.fans < M.exit.hated)) {
      exit.back = st.season.year;
      raise(exit.fans >= M.exit.loved ? 'regreso-querido' : 'regreso-traidor', '', { other: clubOf(st, other).identity.name });
      return;
    }
  }
  const at = m.queue.findIndex((e) => e.due <= m.turn);
  if (at < 0) return;
  const [e] = m.queue.splice(at, 1);
  // Lo del vestuario se queda en su vestuario.
  if (e!.clubId !== st.player.clubId && !['madre-grada', 'madre-silencio', 'marca-insiste', 'foto-fiesta', 'filtrador-vuelve'].includes(e!.eventId)) return;
  // Tu amigo pudo retirarse o llegar a tu club antes de llamarte.
  if (e!.eventId === 'amigo-ficha' && (f?.name !== e!.who || f.clubId === st.player.clubId)) return;
  raise(e!.eventId, e!.who, { ago: ago(st.date.year - e!.year), ...(f ? { other: clubOf(st, f.clubId).identity.name } : {}) });
}

/** Al cambiar de club: cómo te vas y a quién dejas. */
export function leaveClub(st: CareerState, from: string, to: string): void {
  const m = memoryOf(st);
  const { fans } = st.player.relationships;
  const rival = BALANCE_CONFIG.story.derbies.some(([x, y]) => (x === from && y === to) || (x === to && y === from));
  m.exits = m.exits.filter((e) => e.clubId !== from && e.clubId !== to);
  m.exits.push({ clubId: from, fans: rival ? 0 : fans, year: st.date.year, back: 0 });
  note(st, `Dejas el ${clubOf(st, from).identity.name} ${rival ? 'por el eterno rival: no te lo perdonan' : fans >= M.exit.loved ? 'entre aplausos' : fans < M.exit.hated ? 'entre pitos' : 'sin ruido'}.`);
  if (m.friend && m.friend.clubId === from && m.friend.bond >= M.friend.follows) m.queue.push({ eventId: 'amigo-ficha', who: m.friend.name, due: m.turn + 4, year: st.date.year, clubId: to });
}

function youngster(st: CareerState, club: Club, q: SquadPlayer, rng: Rng): SquadPlayer {
  const words = club.squad.filter((x) => x !== q).map((x) => x.name.split(' '));
  return makeSquadPlayer(`${club.id}-${q.jersey}-${st.date.year}f`, q.position, club.baseOvr - 2, 19, st.date.year, q.jersey, { firstNames: words.map((w) => w[0]!), lastNames: words.map((w) => w.at(-1)!) }, rng);
}
/** Tu amigo ficha por tu club y ocupa el sitio del más flojo de su puesto. */
export function recruit(st: CareerState): boolean {
  const f = memoryOf(st).friend;
  const from = f && st.clubs.find((c) => isTeam(c) && c.squad.some((q) => q.id === f.id));
  const to = clubOf(st, st.player.clubId);
  if (!f || !from || from === to) return false;
  const i = from.squad.findIndex((q) => q.id === f.id);
  const q = from.squad[i]!;
  const same = to.squad.filter((x) => x.position === q.position && x.id !== 'nemesis');
  if (!same.length) return false;
  const out = same.reduce((a, b) => (b.ovr < a.ovr ? b : a));
  from.squad[i] = youngster(st, from, q, dice(st, 3));
  to.squad[to.squad.indexOf(out)] = { ...q, jersey: out.jersey };
  f.clubId = to.id;
  note(st, `${f.name} ficha por el ${to.identity.name} gracias a ti.`);
  return true;
}

/** En verano: el DT que creyó en ti puede cambiar de banquillo. */
export function moveMentor(st: CareerState, coachTrust: number, clubId: string): void {
  const m = memoryOf(st);
  if (!m.mentor && coachTrust >= M.mentor.trust) {
    m.mentor = { name: clubOf(st, clubId).coachName, clubId };
    note(st, `${m.mentor.name} se convierte en tu mentor.`);
  }
  if (!m.mentor) return;
  const rng = dice(st, 5);
  if (rng() > M.mentor.moveChance) return;
  const from = clubOf(st, m.mentor.clubId);
  const level = userOvr(st);
  const options = st.clubs.filter((c) => isTeam(c) && c.tier !== 5 && !isMinor(c) && c.id !== from.id && c.id !== st.player.clubId && Math.abs(c.ovr - level) <= M.mentor.gap);
  const to = options[Math.floor(rng() * options.length)];
  if (!to) return;
  [from.coachName, to.coachName] = [to.coachName, m.mentor.name];
  m.mentor.clubId = to.id;
  note(st, `${m.mentor.name} pasa a dirigir al ${to.identity.name}.`);
}
/** Club de tu mentor, si puede llamarte. */
export function mentorClub(st: CareerState): Club | null {
  const mentor = memoryOf(st).mentor;
  const c = mentor && clubOf(st, mentor.clubId);
  return c && c.id !== st.player.clubId && c.tier !== 5 && c.ovr <= userOvr(st) + M.mentor.gap ? c : null;
}
