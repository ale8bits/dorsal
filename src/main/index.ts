import { watchCrashes } from './crash.ts';
import { Game } from '../app/game.ts';
import { creationOptions } from '../app/setup.ts';
import { START_DRAFT, startSetup, startView } from '../app/origin.ts';
import { Controls, downloadText, pickText, storage } from '../platform/browser.ts';
import { LAYOUTS, LEFT_HALF, RIGHT_HALF } from '../platform/keys.ts';
import { layout, useLayout } from '../ui/keys.ts';
import { leaveWide } from './touch.ts';
import { heirDraft } from '../app/museum.ts';
import { Music } from '../platform/music.ts';
import { Sound } from '../platform/sound.ts';
import { voice } from './voice.ts';
import { create, type Draft } from '../ui/create.ts';
import { turnLook } from '../ui/looks.ts';
import { goodbye } from '../ui/journey.ts';
import { dealRoom } from '../ui/deal.ts';
import { dealTalk, tableView } from '../app/bargain.ts';
import { LiveDeal } from './deal.ts';
import { OfficeStage } from '../render/office.ts';
import type { MoveRequest, PracticeSetup, ClausePolicy, Difficulty, Position, PostKind, TalkKind, KeyLayout } from '../types/index.ts';
import { galaColors, galaScript } from '../app/gala.ts';
import { titleScript } from '../app/titles.ts';
import { GalaStage } from '../render/gala.ts';
import { TitleStage } from '../render/titles.ts';
import { momentView } from '../app/story.ts';
import { gala } from '../ui/gala.ts';
import * as activity from '../ui/activity.ts';
import * as flow from '../ui/flow.ts';
import { lifeTab } from '../ui/life.ts';
import { quick } from '../ui/quick.ts';
import { room as roomScreen } from '../ui/room.ts';
import { canLink } from '../platform/link.ts';
import { Room } from './net.ts';
import type { OriginId, SceneLevel, StartWhen, SwitchMode } from '../types/index.ts';
import type { QuickSetup } from '../app/quick.ts';
import { socialTab } from '../ui/social.ts';
import { looking } from '../ui/character.ts';
import { Till } from './spend.ts';
import { skillsTab } from '../ui/skills.ts';
import * as story from '../ui/story.ts';
import * as screens from '../ui/screens.ts';
import { careers } from '../ui/slots.ts';
import { DtDesk } from './dt.ts';
import { Director } from '../app/director.ts';
import { LiveScene } from './scene.ts';
import { ui as deals } from '../ui/dt-trade.ts';
import { cinema } from '../ui/scene.ts';
import { LiveGala } from './gala.ts';
import { LiveMatch } from './live.ts';
import { Folds } from './folds.ts';
import { week, WEEK_START, type Plan, type WeekLook } from '../ui/week.ts';
import { MenuMotion } from './menu.ts';
import { Breathing } from './rest.ts';
import { LiveShootout } from './shootout.ts';
import { LiveDrill } from './training.ts';
import { LivePractice } from './practice.ts';
import { floatingExit, pressExit } from '../ui/exit.ts';
import { LivePark } from './park.ts';
import { challengeOf, parkView } from '../app/park.ts';
import { parkScreen } from '../ui/park.ts';
import { LiveHall } from './hall.ts';
import { practiceStart } from '../app/practice.ts';
import { quickWorld } from '../app/quick.ts';

const root = document.getElementById('app')!;
const game = new Game(storage);
const director = new Director(game);
const controls = new Controls();
const rival = new Controls(RIGHT_HALF);
const friendly: QuickSetup = { home: 'rmadrid', away: 'barca', players: 1, street: false };
const seed = () => Math.floor(Math.random() * 2 ** 31);
const sound = new Sound();
const music = new Music(sound);
const motion = new MenuMotion();
const options = creationOptions();
let screen: 'title' | 'careers' | 'modo' | 'dt' | 'create' | 'career' | 'rapido' | 'sala' = 'title';
let tab = 'semana';
/** Celular: las pestañas de «Más», desplegadas. */
let more = false;
const folds = new Folds();
const weekLook: WeekLook = { ...WEEK_START };
type Live = LiveMatch | LiveDrill | LiveShootout | LivePractice | LiveHall | LivePark;
let live: Live | null = null;
/** Lo último que elegiste practicar. */
let practice: PracticeSetup | null = null;
let resting = false;
/** Estás en El Parque. */
let parking = false;
let breathing: Breathing | null = null;
let show: { stop(): void } | null = null;
const draft: Draft = {
  name: '', nationId: 'es', position: 'DC', roll: seed(), clubId: '', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, start: { ...START_DRAFT },
};
try {
  const saved = JSON.parse(storage.read('ballszn_fc_ajustes') ?? '{}') as { half?: number; muted?: boolean; music?: boolean; voice?: boolean; speaker?: string; offside?: boolean; difficulty?: Difficulty; switching?: SwitchMode; keys?: KeyLayout; scenes?: SceneLevel };
  if (saved.half) game.halfSeconds = saved.half;
  sound.muted = saved.muted === true;
  music.off = saved.music === false; voice.off = saved.voice === false; voice.want = saved.speaker ?? '';
  game.offside = saved.offside !== false;
  if (saved.switching) game.switching = saved.switching;
  if (saved.keys && LAYOUTS[saved.keys]) useLayout(saved.keys);
  if (saved.difficulty) game.difficulty = saved.difficulty;
  if (saved.scenes) director.level = saved.scenes;
} catch { /* ajustes ilegibles: valen los de serie */ }
const till = new Till(sound);
const saveSettings = () => storage.write('ballszn_fc_ajustes', JSON.stringify({ half: game.halfSeconds, muted: sound.muted, music: !music.off, voice: !voice.off, speaker: voice.want, offside: game.offside, difficulty: game.difficulty, switching: game.switching, keys: layout(), scenes: director.level }));

const settings = () => screens.settings(game.halfSeconds, sound.muted, game.offside, game.difficulty, !music.off, director.level, { on: !voice.off, name: voice.name, choices: voice.choices });
function careerScreen(): string {
  const st = game.state!;
  if (director.now) return cinema();
  if (st.manager) { deals.tables = director.level !== 'no'; return desk.screen(st, tab); }
  if (st.phase === 'retirado') return flow.retirement(st);
  if (st.phase === 'despedida') return goodbye(st);
  if (momentView(st)) return galaScript(st) ?? titleScript(st) ? gala() : story.moment(st);
  if (game.talk) return activity.talk(st, game.talk);
  if (resting) return activity.rest();
  if (st.run) return (st.phase === 'informe' ? flow.report(st) : '') + flow.run(st);
  if (st.pendingDecision) return (st.phase === 'informe' ? flow.report(st) : '') + (director.full && st.phase === 'informe' ? '' : flow.decision(st));
  if (st.phase === 'informe') return flow.report(st);
  if (st.phase === 'fin-temporada') return flow.review(st);
  if (st.phase === 'mercado' && st.table) return dealRoom();
  if (st.phase === 'mercado') return flow.market(st);
  if (parking && st.phase === 'semana') return parkScreen(parkView(st));
  const body = { semana: (s: typeof st) => week(s, weekLook), tabla: screens.table, equipo: screens.squad, vida: lifeTab, jugadas: skillsTab, redes: socialTab, contrato: screens.contract, historial: screens.history }[tab];
  return screens.shell(st, tab, body ? body(st) : settings());
}

/** Cinemáticas con diálogo: la gala y la celebración de cada título. */
function play(st: NonNullable<typeof game.state>): { stop(): void } | null {
  const canvas = document.getElementById('gala-stage') as HTMLCanvasElement;
  const hooks = { cheer: (big: boolean) => { if (big) sound.roar(); else sound.net(); }, effects: (e: Parameters<typeof game.react>[0]) => game.react(e), done: () => { game.dismissMoment(); render(); } };
  const awards = galaScript(st);
  if (awards) { const [stage, colors] = [new GalaStage(canvas), galaColors(st)]; return new LiveGala(awards, (b, t, time) => stage.draw({ ...b, colors }, t, time), hooks); }
  const title = titleScript(st);
  if (!title) return null;
  const stage = new TitleStage(canvas);
  return new LiveGala(title, (b, t, time) => stage.draw(b, t, time), hooks);
}

/** Recién llegado a la mesa: se ve la entrada. */
let arriving = false;
function negotiate(): LiveDeal {
  const stage = new OfficeStage(document.getElementById('deal-stage') as HTMLCanvasElement);
  const told = (act: () => void): string => { act(); const text = game.message; game.message = ''; return text; };
  const first = arriving;
  arriving = false;
  return new LiveDeal(first, (f, t, time) => stage.draw(f, t, time), {
    view: () => (game.state?.table ? tableView(game.state) : null), talk: (from) => dealTalk(game.state!, from),
    demand: (ask) => told(() => game.demand(ask)), counter: (yes, late) => told(() => game.counter(yes, late)), sign: () => told(() => game.signDeal()), leave: () => game.leaveDeal(),
    heart: (k) => sound.heart(k), door: () => sound.door(), ring: () => sound.ring(), slam: () => sound.door(true), done: () => { window.scrollTo(0, 0); render(); },
  });
}

/** La escena que toca. Al acabar, la siguiente o la pantalla de siempre. */
function film(): LiveScene {
  const heard = { aplauso: () => sound.applause(), ovacion: () => sound.roar(0.8), puerta: () => sound.door(), telefono: () => sound.ring(), silbato: () => sound.whistle(), pitos: () => sound.groan(0.8), flash: () => sound.applause(0.4) };
  return new LiveScene(director.now!, { sound: (id) => heard[id](), done: () => { director.finish(); window.scrollTo(0, 0); render(); }, run: (cmd) => { director.drop(); commands[cmd]!(''); render(); } });
}

function render(): void {
  if (live) return;
  if (screen === 'career' && !game.state) screen = 'title';
  if (screen === 'career') director.wake();
  folds.hold(root);
  root.innerHTML = screen === 'title' ? screens.title(game) : screen === 'careers' ? careers(game.slots) : screen === 'modo' ? desk.mode() : screen === 'dt' ? desk.create() : screen === 'create' ? create(draft, options.nations, startView(draft)) : screen === 'rapido' ? quick(game.openQuick(seed()), friendly, game.switching, canLink()) : screen === 'sala' ? roomScreen(game.openQuick(seed()), room.view) : careerScreen();
  root.classList.add('menus');
  folds.release(root);
  if (weekLook.fresh === 'info') root.querySelector('.sheet-open')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  weekLook.fresh = '';
  if (screen === 'career') floatingExit(root);
  const st = game.state;
  const scene = st && !st.manager ? (momentView(st)?.type ?? (game.talk ? `charla${game.talk.step}` : resting ? 'descanso' : '')) : '';
  motion.refresh(root, screen === 'career' && st ? `${st.phase}${st.manager?.phase ?? ''}${tab}${st.pendingDecision?.eventId ?? ''}${scene}` : screen);
  root.querySelector('.top nav')?.classList.toggle('open', more);
  if (screen === 'career') folds.apply(root, tab);
  breathing?.stop();
  show?.stop();
  show = document.getElementById('cine-stage') ? film() : st && document.getElementById('gala-stage') ? play(st) : document.getElementById('deal-stage') ? negotiate() : null;
  breathing = resting && !scene?.startsWith('charla') && document.getElementById('breathe') ? new Breathing((quality) => { resting = false; game.rest(quality); render(); }) : null;
  if (game.message) {
    const note = document.createElement('div');
    note.className = 'snack';
    note.setAttribute('role', 'status');
    note.textContent = game.message;
    root.append(note);
    game.message = '';
  }
  if (screen === 'career') till.check(game.state, director.now !== null);
}
function leaveMatch(): void { live?.unmount(); live = null; leaveWide(); }
/** En un amistoso de dos, cada uno usa su mitad del teclado. */
const guest = (): Controls | null => { const two = game.quick !== null && friendly.players === 2 && screen !== 'sala'; controls.scheme = two ? LEFT_HALF : LAYOUTS[layout()]; return two ? rival : null; };
function enter(next: Live): void { show?.stop(); show = null; if (!(next instanceof LiveShootout)) guest(); motion.stop(); music.stop(); root.classList.remove('menus'); live = next; live.mount(root); }
/** La sala de dos celulares. Si la otra persona cambia algo o se va, se ve al momento. */
const room = new Room({
  change: () => { if (screen === 'sala') render(); },
  start: (deal) => { leaveMatch(); game.playLinked(deal); sound.start(); enter(new LiveMatch(game, controls, sound, null, room)); },
  lost: (why) => { if (screen !== 'sala') return; leaveMatch(); game.closeQuick(); game.message = why; render(); },
  known: (club) => game.openQuick(seed()).some((l) => l.clubs.some((c) => c.id === club)),
});
const go = (to: typeof screen) => { if (to !== 'career') director.clear(); screen = to; tab = 'semana'; game.talk = null; resting = parking = false; window.scrollTo(0, 0); };

const desk = new DtDesk({ game, full: () => director.full, seed, go, settings, nations: options.nations, look: draft.look, mount: (m) => enter(m), live: () => live });
const commands: Record<string, (arg: string) => void> = {
  ...desk.commands, ...desk.team, ...desk.trade.commands,
  'dt-watch': () => { if (game.play(true)) desk.enter(new LiveMatch(game, controls, sound), true); },
  title: () => { game.closeQuick(); go('title'); },
  careers: () => go('careers'),
  slot: (n) => { if (game.openSlot(Number(n))) go('career'); },
  'slot-drop': (n) => {
    const who = game.slots.list()[Number(n)]?.card?.name;
    if (confirm(`¿Borrar la carrera${who ? ` de ${who}` : ''}? No se puede recuperar.`)) game.dropSlot(Number(n));
  },
  create: () => {
    if (game.slots.free() < 0) { go('careers'); game.message = 'Los cinco espacios están ocupados: borra una carrera.'; return; }
    go('modo');
  },
  mode: (m) => { if (m === 'manager') { desk.open(); return; } draft.heir = undefined; draft.roll = seed(); draft.clubId = ''; go('create'); },
  heir: (c) => {
    const { surname, skin, hair, hairColor, child, parent, legacy, ...rest } = heirDraft(game.state!, c === 'hija' ? 'hija' : 'hijo');
    Object.assign(draft, rest, { name: `${child === 'hija' ? 'Alma' : 'Leo'} ${surname}`.slice(0, 22), look: { skin, hair, hairColor, boots: 0 }, heir: { child, parent, legacy }, start: { ...START_DRAFT } });
    go('create'); window.scrollTo(0, 0);
  },
  resume: () => { if (game.resume()) go('career'); },
  import: () => pickText((text) => { if (game.bring(text)) go('career'); render(); }),
  export: () => downloadText(`dorsal-${game.state?.player.name || 'carrera'}.json`, game.exportText()),
  position: (p) => { draft.position = p as Position; },
  club: (id) => { draft.clubId = id; },
  origin: (id) => { draft.start.origin = id as OriginId; draft.clubId = ''; },
  when: (id) => { draft.start.when = id as StartWhen; },
  age: (n) => { draft.start.age = Number(n); draft.clubId = ''; },
  level: (n) => { draft.start.ovr = Number(n); draft.clubId = ''; },
  aim: (i) => game.aim(Number(i)),
  ask: (kind) => game.askMove(kind as MoveRequest),
  number: () => game.askNumber(Number((document.getElementById('f-number') as HTMLInputElement).value)),
  sit: (arg) => { const [mode, id] = arg.split('|') as ['agente' | 'tu', string]; game.sit(id || null, mode); arriving = !!game.state?.table; window.scrollTo(0, 0); },
  claim: (how) => game.claim(how as 'dinero' | 'salida'),
  'goodbye-play': () => { if (game.playFarewell()) enter(new LiveMatch(game, controls, sound)); },
  'goodbye-skip': () => game.skipFarewell(),
  skin: (i) => { draft.look.skin = Number(i); },
  look: (arg) => turnLook(draft.look, arg, Math.random),
  haircolor: (i) => { draft.look.hairColor = Number(i); },
  start: () => {
    const { heir } = draft;
    const setup = startSetup(draft, seed());
    if (heir) { if (game.startHeir(setup, heir.child)) { draft.heir = undefined; go('career'); } return; }
    if (game.startNew(setup)) go('career');
  },
  tab: (t) => { if (t !== tab) window.scrollTo(0, 0); tab = t; },
  more: () => { more = !more; },
  plan: (p) => { weekLook.plan = p as Plan; weekLook.fresh = 'plan'; },
  info: (i) => { const open = root.querySelector('.tile.on')?.getAttribute('data-arg'); weekLook.info = open === i ? '' : i; weekLook.fresh = 'info'; },
  act: (a) => {
    window.scrollTo(0, 0);
    if (a === 'descansar') resting = (game.state?.season.actionsLeft ?? 0) > 0;
    else if (a === 'vestuario' || a === 'prensa' || a === 'familia' || a === 'hablar-dt' || a === 'plaza') game.beginTalk(a satisfies TalkKind);
    else if ((a === 'fisico' || a === 'tecnica' || a === 'tactica' || a === 'balon-parado') && game.beginDrill(a)) enter(new LiveDrill(game, controls, sound));
  },
  week: () => { resting = false; },
  answer: (i) => game.answer(Number(i)),
  'talk-next': () => game.nextTalk(),
  'talk-quit': () => { game.talk = null; },
  tutorial: () => { if (momentView(game.state!)?.tutorial) game.dismissMoment(); game.tutorial(); enter(new LiveDrill(game, controls, sound)); },
  practice: () => { const st = game.state && !game.state.manager ? game.state : quickWorld(seed()); enter(new LivePractice(st, practiceStart(st, practice), seed(), controls, sound)); },
  park: () => { parking = true; window.scrollTo(0, 0); },
  'park-leave': () => { parking = false; window.scrollTo(0, 0); },
  'park-play': (id) => { const c = challengeOf(id); if (c && game.state && !parkView(game.state).blocked) enter(new LivePark(game.state, c, seed(), controls, sound, () => game.keep())); },
  'park-quit': () => { if (live instanceof LivePark) live.quit(); },
  'park-end': () => leaveMatch(),
  hall: () => { if (game.state) enter(new LiveHall(game.state, () => { leaveMatch(); render(); })); },
  'p-set': (option) => { if (live instanceof LivePractice) practice = live.set(option); },
  'p-go': () => { if (live instanceof LivePractice) live.panel(false); },
  'p-panel': () => { if (live instanceof LivePractice) live.panel(true); },
  'p-again': () => { if (live instanceof LivePractice) live.again(); },
  'p-slow': () => { if (live instanceof LivePractice) live.slowly(); },
  'p-exit': () => leaveMatch(),
  'drill-end': () => { leaveMatch(); game.finishDrill(); },
  moment: () => { game.dismissMoment(); window.scrollTo(0, 0); },
  play: () => { if (game.dt.on) { if (game.play()) desk.enter(new LiveMatch(game, controls, sound), false); } else if (game.play()) enter(new LiveMatch(game, controls, sound, guest())); },
  quick: () => go('rapido'),
  room: () => { room.name ||= storage.read('ballszn_fc_nombre') ?? game.state?.player.name ?? ''; go('sala'); },
  'room-create': () => room.create(),
  'room-search': () => room.search(),
  'room-join': (address) => room.join(address),
  'room-hand': () => { const el = document.getElementById('r-address') as HTMLInputElement | null; if (el?.value) room.join(el.value); },
  'room-field': (on) => room.field(on === '1'),
  'room-play': () => room.play({ seed: seed(), halfSeconds: game.halfSeconds, offside: game.offside, switching: game.switching }),
  'room-leave': () => { room.leave(); if (live) { leaveMatch(); game.closeQuick(); } },
  'quick-players': (n) => { friendly.players = n === '2' ? 2 : 1; },
  'quick-street': (on) => { friendly.street = on === '1'; },
  'quick-switch': (mode) => { game.switching = mode as SwitchMode; saveSettings(); },
  'quick-random': (key) => { const all = game.openQuick(seed()).flatMap((l) => l.clubs); friendly[key as 'home' | 'away'] = all[Math.floor(Math.random() * all.length)]!.id; },
  'quick-play': () => { game.playQuick(friendly, seed()); enter(new LiveMatch(game, controls, sound, guest())); },
  sim: () => game.simulate(),
  skip: () => game.skip(5),
  'run-ok': () => game.closeRun(),
  shop: (id) => { game.shop(id); },
  mate: (id) => { looking.id = looking.id === id ? '' : id; },
  celebrate: (id) => { game.celebrate(id); },
  skill: (id) => { game.skill(id); },
  post: (k) => { game.post(k as PostKind); },
  physio: () => { game.physio(); },
  early: () => { game.returnEarly(); },
  clause: (p) => { game.clause(p as ClausePolicy); },
  decide: (i) => game.decide(Number(i)),
  accept: (id) => { if (game.accept(id)) game.next(); },
  next: () => { game.next(); window.scrollTo(0, 0); },
  retire: () => { if (confirm('¿Colgar las botas? La carrera termina aquí.')) game.retire(); },
  half: (s) => { game.halfSeconds = Number(s); saveSettings(); },
  voice: () => { voice.off = !voice.off; saveSettings(); if (voice.off) voice.hush(); else voice.say('Probando. Se escucha bien.', 0.2); },
  narrator: () => { voice.off = false; voice.swap(); saveSettings(); },
  mute: () => { sound.muted = !sound.muted; saveSettings(); },
  walkout: () => { if (live instanceof LiveMatch) live.begin(true); },
  kickoff: () => { if (live instanceof LiveMatch) live.begin(false); },
  captain: (id) => { if (live instanceof LiveMatch) live.captain(id); },
  'skip-film': () => { if (live instanceof LiveMatch) live.skipFilm(); },
  'half-talk': () => { if (live instanceof LiveMatch) live.half('talk'); },
  'half-bench': () => { if (live instanceof LiveMatch) live.half('bench'); },
  'half-go': () => { if (live instanceof LiveMatch) live.half('go'); },
  pause: () => { if (live instanceof LiveMatch) live.setPaused(true); },
  'resume-match': () => { if (live instanceof LiveMatch) live.setPaused(false); },
  attack: (m) => { if (live instanceof LiveMatch) { controls.command({ type: 'mentalidad', value: m === 'ofensiva' ? 'ofensiva' : 'defensiva' }); live.setPaused(false); } },
  finish: () => { if (live instanceof LiveMatch) live.finishNow(); },
  'match-exit': () => {
    if (screen === 'sala') { commands['room-leave']!(''); return; }
    if (!confirm('El partido no se guarda a medias: al volver lo empiezas desde el principio. ¿Salir?')) return;
    leaveMatch();
    if (game.quick) { game.closeQuick(); go('rapido'); } else game.abandon();
  },
  pens: () => { if (game.beginShootout()) { leaveMatch(); enter(new LiveShootout(game, controls, sound, guest(), screen === 'sala' ? room : null)); } },
  'pens-skip': () => { if (screen !== 'sala') game.skipShootout(); },
  keys: (k) => { useLayout(k as KeyLayout); saveSettings(); },
  music: () => { music.off = !music.off; if (music.off) music.stop(); saveSettings(); },
  scenes: (level) => { director.level = level as SceneLevel; saveSettings(); },
  difficulty: (d) => { game.difficulty = d as Difficulty; saveSettings(); },
  offside: () => { game.offside = !game.offside; saveSettings(); },
  'end-tab': (t) => { if (live instanceof LiveMatch) live.after?.tab(t); },
  shirt: () => { if (live instanceof LiveMatch) live.giveShirt(); },
  settle: () => { leaveMatch(); game.finishMatch(); },
};

root.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-cmd]');
  if (more && el?.dataset.cmd !== 'more') { more = false; root.querySelector('.top nav')?.classList.remove('open'); }
  if (!el && live instanceof LiveMatch && !(e.target as Element).closest('.touch')) live.tap();
  if (!el || (el as HTMLButtonElement).disabled) return;
  sound.start();
  const [cmd, arg] = [el.dataset.cmd!, el.dataset.arg ?? ''];
  till.note(game.state, cmd, director.now !== null);
  director.run(cmd, arg, () => commands[cmd]?.(arg));
  render();
  if (!live) music.play();
});
root.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  desk.input(el);
  if (el.id === 'f-name') { draft.name = el.value; root.querySelector('.stage h2')!.textContent = el.value || 'Tu jugador'; }
  else if (el.id === 'r-name') { room.name = el.value.trim(); storage.write('ballszn_fc_nombre', room.name); }
  else if (el.id === 'f-alias') draft.aliases = el.checked;
});
root.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id === 'f-nation') { draft.nationId = el.value; draft.clubId = ''; }
  else if (el.id === 'f-club') { draft.clubId = el.value; draft.start.real = ''; }
  else if (el.id === 'f-real') draft.start.real = el.value;
  else if (el.id === 'f-legend') { draft.start.legend = el.value; draft.clubId = ''; }
  else if (el.id === 'f-dream') game.dream(el.value);
  else if (el.id === 'q-home' || el.id === 'q-away') friendly[el.id === 'q-home' ? 'home' : 'away'] = el.value;
  else if (el.id === 'r-club') room.pick(el.value);
  else if (!desk.change(el)) return;
  render();
});
window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !e.repeat && !live) pressExit(root); });
document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); if (document.hidden) music.stop(); else if (!live) music.play(); });
// Para pruebas desde la consola; no la usa el juego.
Object.assign(window, { ballszn: { music, sound, game, director, controls, render, live: () => live, room, drill: () => game.drill, start: () => { leaveMatch(); commands.play!(''); return live; } } });
watchCrashes(() => `${screen}${screen === 'career' ? ` / ${tab}` : ''}${live ? ` / ${live.constructor.name}` : ''}${game.state?.manager ? ' (mánager)' : ''}`);
render();
