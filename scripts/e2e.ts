/** Recorre el juego empaquetado en un Edge o Chrome sin ventana y guarda capturas. Uso: node scripts/e2e.ts <carpeta> [rina | paises | cantera | campos | gestos | visual | semana | extra | nuevo | gasto | coste | igual | sala | celular | portada | copas | saques | escenas | teclas] */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const outDir = resolve(process.argv[2] ?? 'capturas');
mkdirSync(outDir, { recursive: true });
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => existsSync(p));
if (!exe) throw new Error('No encuentro Edge ni Chrome');
const profile = mkdtempSync(join(tmpdir(), 'ballszn-'));
const browser = spawn(exe, ['--headless=new', ...(process.env.GRAFICA ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : []), '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const portFile = join(profile, 'DevToolsActivePort');
for (let i = 0; i < 100 && !existsSync(portFile); i++) await wait(100);
await wait(200);
const port = readFileSync(portFile, 'utf8').split('\n')[0];
const page = ((await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]).find((t) => t.type === 'page')!;
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
const errors: string[] = [];
const waiting = new Map<number, (v: any) => void>();
let id = 0;
ws.addEventListener('message', (e) => {
  const m = JSON.parse(String(e.data));
  if (m.id) waiting.get(m.id)?.(m.result ?? m.error);
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  if (m.method === 'Page.javascriptDialogOpening') void send('Page.handleJavaScriptDialog', { accept: true });
});
const send = (method: string, params: object = {}): Promise<any> => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression: string): Promise<any> => {
  const r = await send('Runtime.evaluate', { expression: `(async()=>{${expression}})()`, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const shot = async (name: string) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); writeFileSync(join(outDir, `${name}.jpg`), Buffer.from(r.data, 'base64')); };
/** Los apartados del mánager que cuelgan de otra pestaña. */
const UNDER: Record<string, string> = { tactica: 'plantilla', ayudantes: 'plantilla', club: 'finanzas', tabla: 'finanzas', banquillos: 'finanzas', mensajes: 'semana' };
const press = (cmd: string, arg?: string) => js(`${cmd === 'tab' && arg && UNDER[arg] ? `if(!document.querySelector('[data-cmd=tab][data-arg="${arg}"]')) document.querySelector('.dt-top [data-cmd=tab][data-arg="${UNDER[arg]}"]')?.click();` : ''}const b=document.querySelector('[data-cmd="${cmd}"]${arg ? `[data-arg="${arg}"]` : ''}'); if(!b||b.disabled) throw new Error('Falta el botón ${cmd} ${arg ?? ''}'); b.click();`);
/** «Nueva carrera» pregunta antes si juegas o diriges: aquí, salvo que se diga, se juega. */
const click = async (cmd: string, arg?: string) => { if (cmd === 'create' && !await js(`return !!document.querySelector('[data-cmd=create]')`)) await press('careers'); const r = await press(cmd, arg); if (cmd === 'create') await press('mode', 'jugador'); return r; };
/** De las alineaciones, directo al saque. */
const kick = () => js(`document.querySelector('[data-cmd="kickoff"]')?.click(); for (let i = 0; i < 4; i++) document.getElementById('skip-film')?.click(); return 1`);
const key = (type: 'keyDown' | 'keyUp', code: string, k: string) => send('Input.dispatchKeyEvent', { type, code, key: k });
/** Avanza pulsando solo botones visibles, como un usuario. */
const advance = (until: string) => js(`const g=ballszn.game; for(let i=0;i<6000;i++){ if(${until}) return i; const q=(c)=>document.querySelector('[data-cmd="'+c+'"]:not(:disabled)');
  const b=q('goodbye-skip')||q('run-ok')||q('moment')||q('decide')||(g.state.phase==='semana'?q('skip')||q('sim'):null)||(g.state.mustSign?q('accept'):null)||q('next')||q('accept'); if(!b) throw new Error('Pantalla sin salida: '+g.state.phase+' '+g.state.season.year); b.click(); } throw new Error('No llega');`);

try {
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  // Las escenas tienen su prueba (`vida`); las demás van directas a lo suyo, también tras recargar.
  if (!/^(vida|mesa|historias)/.test(process.argv[3] ?? '')) await send('Page.addScriptToEvaluateOnNewDocument', { source: `let it; Object.defineProperty(window,'ballszn',{configurable:true,get:()=>it,set:(v)=>{it=v; if(v.director) v.director.level='no';}});` });
  await send('Page.navigate', { url: pathToFileURL(resolve(process.env.JUEGO ?? 'jugable/index.html')).href });
  for (let i = 0; i < 40 && !await js(`return !!window.ballszn`); i++) await wait(100);
  await wait(500); await shot('01-titulo');
  if (process.argv[3] === 'igual') {
    // Los mismos instantes con el reloj parado: con JUEGO=<otra versión> se comparan los dibujos píxel a píxel.
    await js(`performance.now=()=>12345; Math.random=()=>0.5; window.requestAnimationFrame=()=>0; return 1`); let n = 0;
    for (const [club, light, weather] of [['rmadrid', 'noche', 'seco'], ['liverpool', 'tarde', 'lluvia'], ['malaga', 'dia', 'seco'], ['barrio-norte', 'tarde', 'seco']] as const) {
      await js(`const g=ballszn.game; ballszn.live()?.unmount(); g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'${club}',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.player.squadStatus='estrella'; const L=ballszn.start(); L.visuals.light='${light}'; L.visuals.weather='${weather}'; for(let i=0;i<400;i++) L.step(); return 1`);
      for (const [x, y, cheer] of [[0, 0, 0], [44, -20, 0.01], [-44, 24, 0.4], [30, -26, 1]] as const) {
        const url = await js(`const L=ballszn.live(), m=ballszn.game.match, s=L.scene; s.crowd=s.cheer=${cheer}; s.clockTime=3; s.time=3; s.fade=0; s.particles=[]; s.camera.shake=0; s.camera.focus={x:${x},y:${y},view:60}; s.draw(m,L.visuals,0,9); s.crowd=${cheer}; s.clockTime=3; s.draw(m,L.visuals,0,0); return document.getElementById('pitch').toDataURL('image/png')`);
        writeFileSync(join(outDir, `i${String(n++).padStart(2, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'));
      }
    }
    console.log(JSON.stringify({ imagenes: n, errores: errors })); throw null;
  }
  if (process.argv[3] === 'estirada') {
    // Cuatro tiros parados, cada uno en ocho instantes: raso y alto, a cada lado.
    await js(`performance.now=()=>12345; window.requestAnimationFrame=()=>0; return 1`);
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'rmadrid',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.player.squadStatus='estrella'; const L=ballszn.start(); for(let i=0;i<300;i++) L.step(); return 1`);
    for (const [name, vy, vz] of [['a-raso-abajo', 3.6, 0.6], ['b-raso-arriba', -3.6, 0.6], ['c-alto-abajo', 3.4, 5.6], ['d-alto-arriba', -3.4, 5.6]] as const) {
      const seen = await js(`const m=ballszn.game.match; const k=m.players.find(p=>p.position==='POR'&&p.side==='visitante'), u=m.players.find(p=>p.side==='local'&&p.position==='DC'); for(const p of m.players) if(p!==k&&p!==u) p.pos={x:-20,y:p.pos.y};
        const L=m.pitch.length/2; m.phase='en-juego'; Object.assign(k,{pos:{x:L-1,y:0},vel:{x:0,y:0},action:'libre',actionLock:0,touchLock:0,hands:false,dive:null}); k.skill.goalkeeping=99; u.pos={x:L-19,y:0}; m.ballOwnerId=null; m.pass=null; m.ownerImmune=0; Object.assign(m.ball,{x:L-18,y:0,z:0.2,vx:23,vy:${vy},vz:${vz},curl:0}); m.shot={shooterId:u.id,side:'local',xg:0.2,keeperActed:false,reaction:0,tricky:-9}; m.lastTouchId=u.id;
        const s=ballszn.live().scene, out=[]; for(let i=0;i<130;i++){ ballszn.live().step(); if(i%5===0||i<60){ if([26,32,38,44,50,60,85,115].includes(i)){ s.fade=0; s.camera.focus={x:L-5,y:0,view:15}; s.draw(m,ballszn.live().visuals,0,9); out.push(document.getElementById('pitch').toDataURL('image/jpeg',0.8)); } } } return {out, hands:k.hands, ev:m.events.at(-1)?.type}`);
      seen.out.forEach((u: string, i: number) => writeFileSync(join(outDir, `${name}-${i}.jpg`), Buffer.from(u.split(',')[1]!, 'base64'))); console.log(name, seen.hands, seen.ev);
    }
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'coste') {
    // Milisegundos por dibujo con planos fijos: la mejor de cinco series, y por separado cada parte.
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'rmadrid',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.player.squadStatus='estrella'; const L=ballszn.start(); L.visuals.light='noche'; const d=L.scene.draw.bind(L.scene); window.veces=0; L.scene.draw=(...a)=>{ window.veces++; d(...a); }; return 1`);
    const times = async () => { await wait(300); return js(`const a=window.veces, t=performance.now(); await new Promise(r=>setTimeout(r,2000)); return Math.round((window.veces-a)/(performance.now()-t)*1000)`); };
    const drawn = { alineaciones: await times(), partido: 0, pausa: 0, sigue: 0 }; await kick(); drawn.partido = await times(); await js(`ballszn.live().setPaused(true); return 1`); drawn.pausa = await times(); await js(`ballszn.live().setPaused(false); return 1`); drawn.sigue = await times(); console.log('dibujos por segundo', JSON.stringify(drawn));
    await js(`const L=ballszn.live(); for(let i=0;i<400;i++) L.step(); window.requestAnimationFrame=()=>0; return 1`);
    await send('Emulation.setDeviceMetricsOverride', { width: 892, height: 412, deviceScaleFactor: 2.625, mobile: true }); await wait(300);
    const out: Record<string, string> = {};
    for (const [name, x, y, cheer] of [['centro', 0, 0, 0], ['area', 40, 0, 0.35], ['banda del fondo', 30, -26, 0], ['gol', 44, 0, 1]] as const) out[name] = await js(`const L=ballszn.live(), m=ballszn.game.match, s=L.scene, c=document.getElementById('pitch').getContext('2d'); s.camera.focus={x:${x},y:${y},view:60}; s.draw(m,L.visuals,0,9); const best=(f)=>{ let b=1e9; for(let k=0;k<5;k++){ c.getImageData(0,0,1,1); const t=performance.now(); for(let i=0;i<25;i++) f(); c.getImageData(0,0,1,1); b=Math.min(b,(performance.now()-t)/25); } return b.toFixed(2); }; return 'todo '+best(()=>{ s.cheer=s.crowd=${cheer}; s.draw(m,L.visuals,0,0); })+' · grada '+best(()=>s.stadium.draw(c,s.camera,m,L.visuals,{cheer:${cheer},time:3}))+' · sin jugadores '+best(()=>s.draw({...m,players:[]},L.visuals,0,0))+' · jugadores en pantalla '+m.players.filter(p=>{const q=s.camera.project(p.pos.x,p.pos.y); return q.x>0&&q.x<s.camera.width&&q.y>0&&q.y<s.camera.height;}).length`);
    console.log(JSON.stringify(out, null, 1)); throw null;
  }
  if (process.argv[3] === 'gasto') {
    // Procesador que gasta el navegador entero (incluida la gráfica, que aquí va por programa) en cada situación, en % de un núcleo.
    const top = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json() as { webSocketDebuggerUrl: string }).webSocketDebuggerUrl);
    await new Promise((r) => top.addEventListener('open', r));
    const used = () => new Promise<Record<string, number>>((r) => { top.addEventListener('message', (e) => { const sum: Record<string, number> = {}; for (const p of JSON.parse(String(e.data)).result.processInfo) sum[p.type] = (sum[p.type] ?? 0) + p.cpuTime; r(sum); }, { once: true }); top.send(JSON.stringify({ id: 1, method: 'SystemInfo.getProcessInfo' })); });
    const out: Record<string, string> = {};
    const measure = async (name: string, seconds = 5) => { await wait(1200); await shot(`g-${name}`); await wait(300); const busy = async () => { await send('Performance.enable'); return ((await send('Performance.getMetrics')) as { metrics: { name: string; value: number }[] }).metrics.find((m) => m.name === 'TaskDuration')!.value; }; const b0 = await busy(); const [a, t] = [await used(), performance.now()]; await wait(seconds * 1000); const b = await used(); const s = (performance.now() - t) / 1000; console.log(`${name}: trabajo de la página ${((await busy() - b0) / s * 100).toFixed(1)} %`); const of = (k: string) => (((b[k] ?? 0) - (a[k] ?? 0)) / s * 100).toFixed(0); out[name] = `página ${of('renderer')}  gráfica ${of('GPU')}`; };
    await send('Emulation.setDeviceMetricsOverride', { width: 892, height: 412, deviceScaleFactor: 2.625, mobile: true }); await wait(300);
    await measure('portada');
    // Una escena parada, con el lienzo dibujando sin parar (solo si esta versión las tiene).
    if (!process.env.SIN_ESCENA && await js(`return Boolean(ballszn.director)`)) { await js(`ballszn.director.level='todas'; const b=(c)=>document.querySelector(c).click(); b('[data-cmd=create]'); b('[data-cmd=mode][data-arg=manager]'); b('[data-cmd=dt-start]'); return 1`); await measure('escena'); await js(`ballszn.director.level='no'; ballszn.director.clear(); localStorage.clear(); return 1`); await send('Page.reload'); await wait(1200); }
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'rmadrid',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; for(const k in g.state.player.attributes) g.state.player.attributes[k]=90; g.state.player.squadStatus='estrella'; g.persist(); ballszn.render(); return 1`); await click('resume'); await measure('semana');
    await js(`const v=ballszn.start().visuals; v.light='noche'; ${process.env.APOYO ? "v.support={banners:['LEO','LEO ES DE AQUÍ'],mosaic:'LEO 9',flares:true};" : ''} return 1`); await measure('alineaciones'); await kick(); await wait(1500); await send('Profiler.enable'); await send('Profiler.start'); await measure('partido', 9); const { profile: cpu } = await send('Profiler.stop'); const self = new Map<string, number>(); const ms = cpu.timeDeltas as number[]; const byId = new Map(cpu.nodes.map((n: any) => [n.id, n.callFrame.functionName || '(sin nombre)'])); (cpu.samples as number[]).forEach((id, i) => { const n = byId.get(id) as string; self.set(n, (self.get(n) ?? 0) + ms[i]! / 1000); }); const total = cpu.endTime / 1000 - cpu.startTime / 1000; out.perfil = [...self].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([n, t]) => `${n} ${(t / total * 100).toFixed(1)}`).join(', ');
    await js(`ballszn.live().setPaused(true); return 1`); await measure('pausa');
    const extras = async () => { await js(`location.reload(); return 1`).catch(() => 0); await wait(1200); await click('resume'); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await click('park'); await click('park-play', 'tono'); await measure('parque'); await js(`ballszn.live().quit(); return 1`); await click('park-end'); await click('park-leave'); await click('tab', 'historial'); await click('hall'); await measure('museo quieto'); };
    const cost = await js(`const L=ballszn.live(),m=ballszn.game.match,c=document.getElementById('pitch').getContext('2d'); const run=(f,n=40)=>{ f(); c.getImageData(0,0,1,1); const t=performance.now(); for(let i=0;i<n;i++) f(); c.getImageData(0,0,1,1); return +((performance.now()-t)/n).toFixed(2); }; const s=L.scene; const js=()=>{ const t=performance.now(); for(let i=0;i<200;i++) s.draw(m,L.visuals,0,0); return +((performance.now()-t)/200).toFixed(2); }; return {fotograma:run(()=>s.draw(m,L.visuals,0,0)),grada:run(()=>s.stadium.draw(c,s.camera,m,L.visuals,{cheer:.3,time:1})),soloCodigo:js(),lienzo:s.canvas.width+'x'+s.canvas.height}`);
    if (process.env.APOYO) await extras();
    console.log(JSON.stringify({ gasto: out, ms: cost, errores: errors }, null, 1)); throw null;
  }
  if (process.argv[3] === 'visual') {
    // Atajo: figura en un club grande, para ver estadios, luces y climas sin jugar una carrera.
    const views = [['rmadrid', 'noche', 'seco'], ['liverpool', 'tarde', 'seco'], ['bvb', 'dia', 'nieve'], ['malaga', 'dia', 'seco'], ['barrio-norte', 'tarde', 'seco']] as const;
    for (const [i, [club, light, weather]] of views.entries()) {
      await js(`const g=ballszn.game; ballszn.live()?.unmount(); location.hash='x'; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:${i + 5},clubId:'${club}',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}});
        for(const k in g.state.player.attributes) g.state.player.attributes[k]=90; g.state.player.squadStatus='estrella';`);
      await js(`const L=ballszn.start(); if(!L) throw new Error('sin partido'); L.visuals.light='${light}'; L.visuals.weather='${weather}';`);
      await wait(i === 0 ? 3000 : 1800); await shot(`v${i}-${club}`);
      if (i < 2) { await js(`const m=ballszn.game.match; for(let k=0;k<20000&&!(m.phase==='gol'&&m.events.findLast(e=>e.type==='gol').side==='local')&&m.phase!=='final';k++) { m.phase==='gol'&&(m.phaseTimer=0); ballszn.live().step(); }`); await wait(500); await shot(`v${i}-gol`); await wait(1500); await shot(`v${i}-fiesta`); }
    }
    const cost = await js(`const L=ballszn.live(),m=ballszn.game.match;const t=performance.now();for(let i=0;i<60;i++)L.scene.draw(m,L.visuals,0.016,0);document.getElementById('pitch').getContext('2d').getImageData(0,0,1,1);return (performance.now()-t)/60`);
    console.log(JSON.stringify({ msPorFotograma: cost.toFixed(1), errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'origenes') {
    // Pantalla de nueva carrera: cada historia y cada momento, y que se pueda empezar.
    for (const size of ['pc', 'cel']) {
      if (size === 'cel') { await send('Emulation.setDeviceMetricsOverride', { width: 915, height: 412, deviceScaleFactor: 1, mobile: true }); await send('Page.reload'); await wait(1200); }
      const back = async () => { await js(`localStorage.clear(); return 1`); await send('Page.reload'); await wait(200); for (let i = 0; i < 40 && !await js(`return !!window.ballszn&&!!document.querySelector('[data-cmd=create]')`).catch(() => false); i++) await wait(60); };
      await back(); await click('create'); await wait(200);
      const list = await js(`return [...document.querySelectorAll('[data-cmd=origin]')].map(b=>b.dataset.arg)`) as string[];
      const whens = await js(`return [...document.querySelectorAll('[data-cmd=when]')].map(b=>b.dataset.arg)`) as string[];
      console.log(size, list.join(), whens.join());
      for (const o of list) for (const w of whens) {
        await back(); await click('create'); await click('origin', o);
        if (!await js(`const b=document.querySelector('[data-cmd=when][data-arg="${w}"]'); if(!b||b.disabled) return false; b.click(); return true`)) continue;
        await wait(120); await shot(`${size}-${o}-${w}`);
        const wide = await js(`return document.documentElement.scrollWidth-innerWidth`); if (wide > 1) errors.push(`${size} ${o}: se sale ${wide} px`);
        await click('start'); await wait(150); const st = await js(`const s=ballszn.game.state; return s&&[s.player.name,s.player.position,s.phase,s.season.cursor].join(' · ')`);
        console.log(' ', o, w, st); if (!st) errors.push(`${o} ${w}: no empieza`);
        await shot(`${size}-${o}-${w}-inicio`);
      }
    }
    console.log(JSON.stringify({ errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'puestos') {
    // La carrera de cada puesto: semana, sus cuatro entrenamientos, atributos, práctica, partido e informe.
    const only = process.argv[4] === 'cel' ? ['cel'] : process.argv[4] === 'pc' ? ['pc'] : ['pc', 'cel'];
    for (const size of only) {
      if (size === 'cel') { await send('Emulation.setDeviceMetricsOverride', { width: 915, height: 412, deviceScaleFactor: 1, mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true }); await send('Emulation.setEmitTouchEventsForMouse', { enabled: true }); await send('Page.reload'); await wait(1200); }
      for (const [pos, arch, club] of ([['POR', 'POR', 'rmadrid'], ['DFC', 'DFC', 'liverpool'], ['LD', 'DFC', 'betis'], ['MCD', 'MCD', 'liverpool'], ['MC', 'MC', 'betis'], ['MCO', 'MC', 'rmadrid'], ['EI', 'EXT', 'betis'], ['DC', 'DC', 'rmadrid']] as const).filter(([p]) => !process.argv[5] || process.argv[5].split(',').includes(p))) {
        await js(`localStorage.clear(); return 1`); await send('Page.reload'); await wait(900); await click('create'); await click('position', pos); await click('start');
        await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'${arch}',position:'${pos}',jersey:9,seed:21,clubId:'${club}',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); const p=g.state.player; for(const k in p.attributes) p.attributes[k]=82; p.squadStatus='estrella'; g.state.story.moments=[]; ballszn.render(); return 1`);
        await wait(250); await shot(`${size}-${pos}-1semana`);
        const names = await js(`return [...document.querySelectorAll('.deeds.entrena .deed span')].map(x=>x.textContent).join(' | ')+' // '+document.querySelector('.plot .mission')?.textContent+' // '+document.querySelector('.goalcard, .goal')?.textContent`);
        console.log(size, pos, names);
        await click('info', 'tu'); await wait(200); await shot(`${size}-${pos}-2atributos`); await click('info', 'metas'); await wait(150); await shot(`${size}-${pos}-3metas`);
        for (const type of ['fisico', 'tecnica', 'tactica', 'balon-parado']) {
          await js(`const g=ballszn.game; g.state.season.actionsLeft=2; g.state.player.energy=95; g.state.season.cursor+=0; ballszn.render(); return 1`);
          await click('act', type); await wait(500); await js(`for(let i=0;i<100;i++) ballszn.live().step(); return 1`); await wait(200); await shot(`${size}-${pos}-4${type}`);
          await js(`for(let i=0;i<30000&&ballszn.drill().stage!=='fin';i++) ballszn.live().step(); return 1`); await wait(150);
          if (await js(`return ballszn.drill().stage`) !== 'fin') errors.push(`${pos} ${type}: no termina`);
          await click('drill-end'); if (await js(`return ballszn.game.state.season.actionsLeft`) !== 1) errors.push(`${pos} ${type}: no gasta hueco`);
        }
        await click('plan', 'juega'); await click('practice'); await wait(500); await shot(`${size}-${pos}-5practica`);
        if (pos === 'POR') for (const mode of ['penales', 'salidas', 'aereos', 'saque']) { await click('p-set', `mode=${mode}`); await click('p-go'); await wait(400); await js(`for(let i=0;i<90;i++) ballszn.live().step(); return 1`); await wait(150); await shot(`${size}-${pos}-5${mode}`); await js(`for(let i=0;i<3000;i++) ballszn.live().step(); return 1`); if (mode !== 'saque' && !await js(`return ballszn.live().practice.tries`)) errors.push(`${mode}: no cuenta intentos`); await click('p-panel'); }
        await click('p-exit');
        await js(`for(let i=0;i<8;i++) document.querySelector('[data-cmd=moment]')?.click(); return 1`);
        await js(`const L=ballszn.start(); if(!L) throw new Error('sin partido'); return 1`); await wait(300); await kick(); await wait(500);
        await js(`for(let i=0;i<4000&&ballszn.game.match.phase!=='descanso';i++) ballszn.live().step(); return 1`); await wait(400); await shot(`${size}-${pos}-6partido`);
        await js(`const g=ballszn.game; document.querySelector('#overlay')&&(document.querySelector('#overlay').innerHTML=''); g.fastForward(); return 1`); await wait(300); await js(`document.querySelector('[data-cmd=settle]')?.click(); return 1`);
        if (await js(`return !!ballszn.live()`)) { await js(`for(let i=0;i<400;i++) ballszn.live()?.step?.(); return 1`); await wait(600); await shot(`${size}-${pos}-7final`); }
        await js(`ballszn.live()?.unmount(); const g=ballszn.game; if(g.match) g.finishMatch(); ballszn.render(); return 1`); await wait(200); await shot(`${size}-${pos}-8informe`);
      }
    }
    console.log(JSON.stringify({ errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'semana') {
    // Recorre bienvenida, tutorial y las nueve actividades de la semana.
    const act = () => js(`ballszn.game.state.season.actionsLeft=2; ballszn.game.state.player.energy=95; ballszn.render(); return 1`);
    await click('create'); await click('position', 'DC'); await click('start'); await shot('s01-bienvenida');
    await click('tutorial'); await wait(900); await key('keyDown', 'KeyD', 'd'); await wait(500); await shot('s02-tutorial'); await key('keyUp', 'KeyD', 'd'); await click('drill-end');
    await shot('s03-semana');
    // La carrera es al azar: si el primer rival es el del némesis, su escena sale antes que la semana.
    for (let i = 0; i < 4 && await js(`return !!document.querySelector('[data-cmd=moment]')`); i++) await click('moment');
    // De juvenil no hay prensa; en su sitio está la plaza, y el campo es de los pequeños.
    if (await js(`return !!document.querySelector('[data-cmd=act][data-arg=prensa]') || !document.querySelector('[data-arg=plaza]')`)) errors.push('prensa siendo juvenil');
    for (const type of ['fisico', 'tecnica', 'tactica', 'balon-parado']) {
      await act(); await click('act', type); await wait(1200);
      if (type === 'balon-parado') { await key('keyDown', 'KeyL', 'l'); await wait(450); await key('keyUp', 'KeyL', 'l'); await wait(350); }
      await shot(`s04-${type}`);
      const before = await js(`return JSON.stringify(ballszn.game.state.player.attributes)`);
      if (type === 'tactica') { await js(`const {stage}=ballszn.drill(); for(let i=0;i<20000&&ballszn.drill().stage!=='fin';i++) ballszn.live().step(); return stage`); await wait(300); await shot('s05-fin-ejercicio'); }
      await click('drill-end');
      if (await js(`return ballszn.game.state.season.actionsLeft`) !== 1 || await js(`return JSON.stringify(ballszn.game.state.player.attributes)`) === before) errors.push(`${type}: no entrena o no gasta hueco`);
    }
    for (const type of ['hablar-dt', 'vestuario', 'plaza', 'familia']) {
      await act(); await click('act', type); await wait(450); await shot(`s06-${type}`); await click('answer'); await wait(450); await shot(`s07-${type}-respuesta`);
      for (let i = 0; i < 6 && await js(`return !!ballszn.game.talk`); i++) { await click('talk-next'); if (await js(`return !!ballszn.game.talk`)) await click('answer'); }
      if (await js(`return ballszn.game.state.season.actionsLeft`) !== 1) errors.push(`${type}: no gasta un hueco`);
    }
    await act(); await js(`ballszn.game.state.player.energy=40; return 1`); await click('act', 'descansar');
    for (const t of [1720, 2150, 1650]) { await wait(t); await key('keyDown', 'Space', ' '); await key('keyUp', 'Space', ' '); if (t === 1720) await shot('s08-descanso'); }
    await wait(1400);
    if (await js(`return ballszn.game.state.player.energy`) <= 45) errors.push('Descansar no recupera');
    // Escenas grandes con datos de la partida.
    const scene = (m: string) => js(`const g=ballszn.game; g.state.story.moments=[${m}]; ballszn.render(); return 1`);
    for (const [name, m] of [['nemesis', `{type:'nemesis',clubId:'barrio-norte',otherId:g.state.story.nemesis.clubId,year:2026}`], ['fichaje', `{type:'presentacion',clubId:'barca',year:2030}`], ['final', `{type:'final',clubId:'liverpool',otherId:'rmadrid',competitionId:'europa',year:2031}`],
      ['campeon', `{type:'campeon',clubId:'liverpool',competitionId:'europa',year:2031}`], ['gala', `{type:'gala',clubId:'liverpool',year:2031,podium:[{name:'Tercero Uno',clubId:'barca',me:false},{name:'Segundo Dos',clubId:'rmadrid',me:false},{name:'Leo Prueba',clubId:'liverpool',me:true}]}`]]) { await scene(m!); await wait(1000); await shot(`s09-${name}`); }
    console.log(JSON.stringify({ errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'grada') {
    // Telas con tu nombre, mosaico y bengalas en un derbi, y la pancarta casera de juvenil.
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'rmadrid',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; const p=g.state.player; p.squadStatus='capitan'; p.career.appearances=60; p.relationships.fans=90; const f=g.state.season.fixtures.find(f=>!f.score&&(f.home==='rmadrid'||f.away==='rmadrid')); f.home='rmadrid'; f.away='barca'; if(!ballszn.start()) throw new Error('sin partido'); return 1`);
    const look = (y: number, view: number, x = 0) => js(`const L=ballszn.live(); L.scene.camera.follow=function(){ this.zoom=this.width/${view}; this.x=${x}; this.y=${y}; }; return 1`);
    await kick(); await look(-44, 90); await wait(300); await js(`document.getElementById('overlay').style.display='none'; return 1`); await shot('gr-mosaico'); await look(-40, 60, 20); await wait(100); await js(`document.getElementById('overlay').style.display='none'; return 1`); await shot('gr-mosaico-2'); await js(`ballszn.game.match.clock=8.3; return 1`); await wait(100); await js(`document.getElementById('overlay').style.display='none'; return 1`); await shot('gr-mosaico-baja');
    await js(`ballszn.game.match.clock=30; const L=ballszn.live(); L.step=()=>{}; return 1`); await look(-44, 90); await wait(400); await js(`document.getElementById('overlay').style.display='none'; return 1`); await shot('gr-telas'); await look(-42, 45, -20); await js(`const s=ballszn.live().scene; Object.defineProperty(s,'cheer',{get:()=>1,set(){}}); return 1`); await wait(1800); await js(`document.getElementById('overlay').style.display='none'; return 1`); await shot('gr-bengalas');
    if (!await js(`return ballszn.live().visuals.support.mosaic`)) errors.push('derbi sin mosaico');
    await js(`const g=ballszn.game; ballszn.live().unmount(); g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'barrio-norte',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; g.state.player.career.appearances=6; const f=g.state.season.fixtures.find(f=>!f.score&&(f.home==='barrio-norte'||f.away==='barrio-norte')); if(f.home!=='barrio-norte'){ f.away=f.home; f.home='barrio-norte'; } ballszn.start(); return 1`); await kick(); await look(-16, 40); await wait(400); await js(`document.getElementById('overlay').style.display='none'; return 1`); await shot('gr-juvenil');
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'gente') {
    // Caras en las alineaciones, sorteo, árbitro, riña, socio y juvenil; en PC y en el celular.
    for (const [size, w, h, mobile] of [['pc', 1280, 720, false], ['cel', 892, 412, true]] as const) {
      if (process.argv[4] && process.argv[4] !== size) continue;
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); await send('Emulation.setTouchEmulationEnabled', { enabled: mobile }); await js(`location.reload(); return 1`); await wait(1200);
      const fits = async (name: string) => { if (await js(`const o=document.querySelector('#overlay .panel'); return !!o && (o.getBoundingClientRect().bottom>innerHeight+1||o.getBoundingClientRect().top<-1)`)) errors.push(`${size} ${name}: no cabe`); };
      await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'rmadrid',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; const p=g.state.player; p.squadStatus='capitan'; p.career.appearances=60; p.relationships.dressingRoom=80; const q=g.state.clubs.find(c=>c.id==='rmadrid').squad.filter(x=>x.position==='MC'||x.position==='EI').sort((a,b)=>b.ovr-a.ovr)[0]; ballszn.pal=q.id; g.state.memory??={turn:0,queue:[],pledge:null,friend:null,mentor:null,exits:[],kept:0,broken:0,diary:[]}; g.state.memory.partners=[{id:q.id,name:q.name,games:40,links:9}]; if(!ballszn.start()) throw new Error('sin partido'); return 1`);
      await wait(400); await shot(`${size}-g0-alineaciones`); await click('kickoff'); await wait(300); await shot(`${size}-g1-moneda`); await fits('moneda'); await click('captain', 'cara'); await wait(1100); await shot(`${size}-g2-sorteo`); await fits('sorteo');
      if (await js(`return !ballszn.game.match.captain.toss.pick`)) { await click('captain', 'campo'); await wait(200); await shot(`${size}-g3-campo`); }
      await click('captain', 'jugar'); await wait(1800);
      if (!await js(`return ballszn.game.match.phase==='en-juego'`)) errors.push(`${size}: no arranca tras el sorteo`);
      const side = `const m=ballszn.game.match, my=m.players.find(p=>p.id===m.userId).side, mate=m.players.find(p=>p.side===my&&p.id!==m.userId&&p.position==='DFC'), foe=m.players.find(p=>p.side!==my&&p.position==='DC');`;
      const stop = `Object.assign(m,{phase:'balon-parado',phaseTimer:3,staged:false,ballOwnerId:null,pass:null,shot:null,setPiece:{type:'falta',side:foe.side,at:{x:10,y:4}}});`;
      await js(`${side} ${stop} mate.yellow=true; m.events.push({minute:12,type:'amarilla',side:my,playerId:mate.id}); return 1`); await wait(350); await shot(`${size}-g4-arbitro`); await fits('árbitro'); await click('captain', 'respeto'); await wait(350); await shot(`${size}-g5-respuesta`); await wait(5500);
      await js(`${side} ${stop} m.events.push({minute:30,type:'rina',side:my,playerId:mate.id,against:foe.id,others:[]}); mate.sentOff=true; mate.rating-=1.5; m.events.push({minute:30,type:'roja',side:my,playerId:mate.id}); return 1`); await wait(350); await shot(`${size}-g6-rina`); for (let i = 0; i < 40 && !await js(`return !!document.querySelector('[data-cmd=captain][data-arg=calmar]')`); i++) await wait(250); await shot(`${size}-g6-rina`); await fits('riña'); await click('captain', 'calmar'); await wait(2600); await shot(`${size}-g7-pelicula`); await wait(6500);
      if (await js(`return !document.querySelector('#overlay').innerHTML===false`)) errors.push(`${size}: panel colgado`);
      await js(`${side} const me=m.players.find(p=>p.id===m.userId), pal=m.players.find(p=>p.side===my&&p.id!==m.userId&&p.position==='MC'); m.partner={id:pal.id,level:3}; const d=my==='local'?1:-1; me.pos={x:d*52,y:4}; pal.pos={x:d*49,y:1}; Object.assign(m,{phase:'gol',phaseTimer:5,ballOwnerId:null,pass:null,shot:null,setPiece:null}); Object.assign(m.ball,{x:d*(m.pitch.length/2+1),y:1,z:.3,vx:0,vy:0,vz:0}); m.teams[my].goals++; m.events.push({minute:40,type:'gol',side:my,playerId:me.id,assistId:pal.id}); return 1`); await wait(1200); await shot(`${size}-g8-socios`); await wait(1700); await shot(`${size}-g9-socios2`);
      await js(`const L=ballszn.live(); L.unmount(); const g=ballszn.game; g.match=null; g.state.protege={id:'juvenil-1',name:'Mateo Salas',look:{skin:3,hair:4,hairColor:0},position:'EI',age:16,ovr:64,potential:83,bond:61,growth:0,advice:2,nextAt:99,clubId:'rmadrid',state:'cantera',seen:[]}; return 1`);
      await js(`location.hash=''; const g=ballszn.game; const t=JSON.stringify(g.state); localStorage.setItem('ballszn_fc_save_v1',t); return 1`);
      await js(`const t=ballszn.game.exportText(); sessionStorage.setItem('t',t); location.reload(); return 1`); await wait(1000); await js(`ballszn.game.load(sessionStorage.getItem('t')); return 1`); await click('resume'); await wait(500); await js(`document.querySelectorAll('details').forEach(d=>d.open=true); document.querySelector('.people')?.scrollIntoView({block:'center'}); return 1`); await wait(300); await shot(`${size}-h0-tugente`);
      await js(`ballszn.game.state.pendingDecision={eventId:'juvenil-penalti',who:'Mateo Salas',vars:{age:'16',pos:'extremo',other:'x'}}; ballszn.render(); return 1`); await wait(400); await shot(`${size}-h1-consejo`);
    }
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'museo') {
    // El museo lleno y vacío, andando con teclas y botones; quieto no debe seguir pintando.
    for (const [size, w, h, mobile] of [['pc', 1280, 720, false], ['cel', 892, 412, true]] as const) {
      if (process.argv[4] && process.argv[4] !== size) continue;
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); await send('Emulation.setTouchEmulationEnabled', { enabled: mobile }); await js(`location.reload(); return 1`); await wait(1000);
      await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'rmadrid',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; ballszn.render(); return 1`);
      await click('resume'); await wait(300); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await click('tab', 'historial'); await wait(300); await shot(`${size}-m0-tab`); await click('hall'); await wait(500); await shot(`${size}-m1-vacio`); await js(`document.querySelector('[data-hall=salir]').click(); return 1`); await wait(200);
      await js(`const s=ballszn.game.state; const T=(type,competitionId,year,clubId='rmadrid')=>s.honours.push({type,competitionId,year,clubId}); T('liga','liga',2030); T('liga','liga',2032); T('copa','copa',2031); T('continental','europa',2032); T('continental','europa',2033); T('europa-league','uel',2029,'sevilla'); T('conference','uecl',2028,'sevilla'); T('mundial-clubes','clubes',2033); T('seleccion','mundial',2034,'nat-es'); T('balon-de-oro',undefined,2033); T('bota-de-oro',undefined,2033); s.history.push({year:2030,clubId:'sevilla',loan:false,ovrAtEnd:80,stats:{appearances:38,goals:22,assists:9,minutes:3000,averageRating:7.4,yellow:1,red:0,cleanSheets:0}}); s.player.career.goals=214; s.player.career.assists=88; s.player.career.appearances=402; s.life??={owned:[],using:{},staff:[]}; s.life.owned.push('botas-rayo','botas-martillo-pro'); s.legacy??={done:[],fame:{},broken:[]}; s.legacy.fame={rmadrid:4,sevilla:2}; return 1`);
      await click('hall'); await wait(400); await shot(`${size}-m2-puerta`);
      const L = 'ballszn.live()';
      for (let i = 0; i < 4; i++) { await js(`document.querySelector('[data-hall=despues]').click(); return 1`); await wait(900); }
      await shot(`${size}-m3-copas`);
      const total = await js(`return ${L}.hall.pieces.length`) as number;
      for (const [i, at] of [0.45, 0.62, 0.8, 1].entries()) { await js(`const L=${L}; L.goal=null; L.at=L.hall.pieces[Math.floor(${at}*(L.hall.pieces.length-1))].x; L.dirty=true; return 1`); await wait(250); await shot(`${size}-m${4 + i}`); }
      const before = await js(`return ${L}.at`) as number; await key('keyDown', 'ArrowLeft', 'ArrowLeft'); await wait(500); await key('keyUp', 'ArrowLeft', 'ArrowLeft'); const after = await js(`return ${L}.at`) as number; if (after >= before - 1) errors.push(`${size}: no camina`);
      await js(`const L=${L}; L.goal=null; L.at=1.1; L.dirty=true; const s=L.stage, d=s.draw.bind(s); window.painted=0; s.draw=(...a)=>{ painted++; d(...a); }; return 1`); await wait(1000); const still = await js(`return painted`) as number; if (still > 3) errors.push(`${size}: quieto pinta ${still} veces`);
      console.log(size, 'piezas', total, 'quieto', still); await js(`document.querySelector('[data-hall=salir]').click(); return 1`); await wait(200); if (!await js(`return !!document.querySelector('.enter-hall')`)) errors.push(`${size}: no vuelve`);
    }
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'historias') {
    // Las historias con dos decisiones, en las dos carreras: pregunta, camino y final con lo ganado.
    const size = process.argv[4] ?? 'pc';
    if (size === 'cel') { await send('Emulation.setDeviceMetricsOverride', { width: 892, height: 412, deviceScaleFactor: 2, mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true }); await send('Page.reload'); await wait(1200); }
    const tell = async (name: string) => {
      const ask = async (n: string) => { for (let i = 0; i < 12 && !await js(`return !!document.querySelector('.ready [data-say]')`); i++) { await js(`document.getElementById('cine-stage')?.click(); return 1`); await wait(90); } await wait(350); await shot(`${size}-${name}-${n}`); await js(`document.querySelector('[data-say="0"]')?.click(); return 1`); await wait(150); };
      await shot(`${size}-${name}-0`); await ask('1'); await ask('2');
      for (let i = 0; i < 10 && !await js(`return !!document.querySelector('.ready #cine-tags em')`); i++) { await js(`document.getElementById('cine-stage')?.click(); return 1`); await wait(90); }
      await wait(300); await shot(`${size}-${name}-3`); await js(`document.getElementById('cine-stage')?.click(); return 1`); await wait(250);
      if (await js(`return !!document.querySelector('.cine')`)) errors.push(`${name}: la historia no se cierra`);
    };
    const clear = async () => { for (let i = 0; i < 40 && await js(`return !!document.querySelector('.cine')`); i++) { await js(`(document.querySelector('.ready [data-say]')??document.getElementById('cine-skip'))?.click(); return 1`); await wait(60); } };
    for (const [pos, tale] of [['DC', 'sequia'], ['POR', 'pared-portero'], ['DFC', 'cerrojo'], ['DC', 'derbi']] as const) {
      await js(`window.confirm=()=>true; ballszn.director.level='no'; const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'${pos}',position:'${pos}',jersey:9,seed:5,clubId:'rmadrid',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; g.state.player.season.appearances=10; g.simulate(); g.state.story.moments=[]; g.state.pendingDecision=null; if('${pos}'==='DC') g.state.lastReport.rating=6.5; g.state.asked=['llave','banquillo','sequia','pozo','nube','nieve','vacio','pulso','pared-portero','barrera','cerrojo','ultima'].filter(x=>x!=='${tale}').map(x=>'t-'+x); g.state.phase='informe'; ballszn.director.level='todas'; ballszn.render(); return 1`);
      await wait(150); await js(`[...document.querySelectorAll('button')].find(b=>/Continuar carrera/.test(b.textContent))?.click(); return 1`);
      await wait(200); await js(`document.querySelector('[data-cmd="next"]')?.click(); return 1`); await wait(500);
      if (await js(`return !!document.querySelector('.cine')`)) await tell(`${pos}-${tale}`); else if (tale !== 'derbi') errors.push(`${tale}: no sale ${await js(`const s=ballszn.game.state; return JSON.stringify({f:s.phase,c:s.season.cursor,m:s.story.moments.length,d:s.pendingDecision,i:s.player.injury,t:s.tale,n:!!document.querySelector('[data-cmd=next]'),v:ballszn.director.level,txt:document.body.innerText.slice(0,120)})`)}`);
    }
    await clear();
    await js(`ballszn.director.level='no'; return 1`); await send('Page.reload'); await wait(1200); await press('careers'); await press('create'); await press('mode', 'manager'); await wait(200); await js(`ballszn.director.level='no'; return 1`); await press('dt-start'); await wait(300);
    await js(`const g=ballszn.game; g.dt.simulate(); g.state.manager.trade.bids=[]; g.state.asked=[]; ballszn.director.level='todas'; ballszn.render(); return 1`); await wait(200); await js(`document.querySelector('[data-cmd="dt-next"]')?.click(); return 1`); await wait(500);
    // Si llaman por un jugador, esa visita va antes: se deja pasar y se prueba en la fecha siguiente.
    for (let i = 0; i < 8 && await js(`return !/chapas|maleta|cinta|apuesta|lluvia|centro del campo/i.test(document.getElementById('cine-title')?.textContent ?? '')`); i++) { await js(`const g=ballszn.game; ballszn.director.clear(); ballszn.director.level='no'; for(let k=0;k<4&&!(g.state.manager.phase==='informe');k++) g.state.manager.phase==='despacho'?g.dt.simulate():g.dt.next(); g.state.manager.trade.bids=[]; ballszn.director.level='todas'; ballszn.render(); return 1`); await wait(150); await js(`document.querySelector('[data-cmd="dt-next"]')?.click(); return 1`); await wait(400); }
    if (await js(`return !!document.querySelector('.cine')`)) await tell('dt'); else errors.push('mánager: no sale');
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'v27') {
    // Lo nuevo de la v27: nombres y cámara en el campo, compras, carácter y selecciones.
    const size = process.argv[4] ?? 'pc';
    if (size === 'cel') { await send('Emulation.setDeviceMetricsOverride', { width: 892, height: 412, deviceScaleFactor: 2, mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true }); await send('Page.reload'); await wait(1200); }
    await js(`window.confirm=()=>true; const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'rmadrid',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.player.squadStatus='estrella'; g.state.player.bank=900000; if(g.state.skills) g.state.skills.points=3; if(g.state.story) g.state.story.moments=[]; ballszn.start(); return 1`); await kick(); await wait(900);
    for (const k of [1, 2]) { await js(`const L=ballszn.live(); for(let i=0;i<${k * 260};i++) L.step(); return 1`); await wait(500); await shot(`${size}-campo${k}`); }
    await js(`const m=ballszn.game.match,u=m.players.find(p=>p.id===m.controlledPlayerId); const d=u.side==='local'?1:-1; m.ballOwnerId=null; u.pos={x:-d*38,y:18}; Object.assign(m.ball,{x:d*40,y:-20,z:0,vx:0,vy:0,vz:0}); return 1`); await wait(1300); await shot(`${size}-lejos`);
    for (const k of [3, 4]) { await js(`const L=ballszn.live(),m=ballszn.game.match; for(let i=0;i<9000&&!(i>200&&m.phase==='en-juego'&&m.ballOwnerId&&m.ballOwnerId!==m.controlledPlayerId);i++) L.step(); return 1`); await wait(450); await shot(`${size}-campo${k}`); }
    await send('Page.reload'); await wait(1200); await press('careers'); await js(`document.querySelector('[data-cmd=slot]')?.click(); return 1`); await wait(300); await js(`ballszn.game.state.story.moments=[]; document.querySelector('[data-cmd=moment]')?.click(); return 1`); await wait(300); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await wait(500); await shot(`${size}-casa`);
    for (const tab of ['equipo', 'vida', 'jugadas']) { if (await js(`const b=document.querySelector('[data-cmd=tab][data-arg="${tab}"]'); b?.click(); return !!b`)) { await wait(350); await shot(`${size}-${tab}`);
      if (tab === 'vida') { await js(`document.querySelector('[data-cmd=shop]:not(:disabled)')?.click(); return 1`); for (const k of [1, 2, 3]) { await wait(k === 1 ? 250 : 600); await shot(`${size}-compra${k}`); } await wait(2600); }
      if (tab === 'jugadas') { await js(`[...document.querySelectorAll('main [data-cmd]:not(:disabled)')].find(b=>/skill|learn|sk/.test(b.dataset.cmd))?.click(); return 1`); await wait(900); await shot(`${size}-skill`); await wait(2600); }
      if (tab === 'equipo') { await js(`document.querySelectorAll('button.who')[2]?.click(); return 1`); await wait(300); await shot(`${size}-caracter`); } } }
    console.log(size, await js(`return [...document.querySelectorAll('[data-cmd]')].map(b=>b.dataset.cmd+':'+(b.dataset.arg??'')).join(' ').slice(0,900)`));
    await send('Page.reload'); await wait(1200); await press('careers'); await press('create'); await press('mode', 'manager'); await wait(200);
    await js(`const s=document.getElementById('dt-league'); s.value='seleccion'; s.dispatchEvent(new Event('change',{bubbles:true})); return 1`); await wait(300); await press('dt-club', 'nat-ve'); await wait(200); await js(`document.querySelector('[data-cmd=dt-club].on')?.scrollIntoView({block:'center'}); return 1`); await shot(`${size}-sel-crear`); await press('dt-start'); await wait(500); await shot(`${size}-sel-despacho`);
    for (const tab of ['plantilla', 'finanzas', 'banquillos']) { await js(`document.querySelector('.dt-top [data-arg="${tab}"],.subnav [data-arg="${tab}"]')?.click(); return 1`); await wait(300); await shot(`${size}-sel-${tab}`); }
    await js(`const g=ballszn.game,m=g.state.manager; for(let i=0;i<60&&m.phase!=='cierre';i++){ m.board=80; if(m.phase==='despacho') g.dt.simulate(); else g.dt.next(); } ballszn.render(); return 1`); await wait(400); await shot(`${size}-sel-cierre`);
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'paron') {
    // En el descanso y en una falta nadie corre en el sitio; y la línea del fuera de juego cae en el borde de los dos.
    const z = process.argv[4] === 'cel' ? { width: 892, height: 412, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false };
    await send('Emulation.setDeviceMetricsOverride', z); const size = process.argv[4] ?? 'pc';
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'rmadrid',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.player.squadStatus='estrella'; ballszn.start(); return 1`); await kick(); await wait(600);
    const legs = () => js(`return JSON.stringify([...ballszn.live().scene.gait.steps].map(([id,g])=>[+g.stride.toFixed(3),+g.run.toFixed(2)]))`);
    const still = async (name: string) => { await wait(1100); const a = await legs(); await shot(`${size}-${name}-1`); await wait(250); const b = await legs(); await shot(`${size}-${name}-2`); if (a !== b || JSON.parse(b).some((g: number[]) => g[1]! > 0)) errors.push(`${size} ${name}: siguen moviéndose ${b.slice(0, 120)}`); };
    await js(`const L=ballszn.live(),m=ballszn.game.match; for(let i=0;i<400;i++) L.step(); m.halfSeconds=m.clock+.05; for(let i=0;i<2000&&m.phase!=='descanso';i++) L.step(); m.phaseTimer=99; if(m.phase!=='descanso') throw new Error('sin descanso'); return 1`); await still('descanso');
    await js(`const m=ballszn.game.match; m.phase='balon-parado'; m.staged=true; m.phaseTimer=1.2; m.setPiece??={type:'falta',side:'local',at:{x:0,y:0}}; return 1`); await wait(300); await shot(`${size}-falta`);
    // Tres pases adelantados, por poco y por mucho, con todos corriendo.
    for (const [n, by] of [0.5, 1.2, 3].entries()) {
      await js(`const L=ballszn.live(),m=ballszn.game.match,c=ballszn.controls; L.news=[]; L.frames=[]; L.talk=null; document.getElementById('overlay').innerHTML=''; m.halfSeconds=300; m.half=1; m.clock=60; m.added=null; m.phase='en-juego'; m.staged=false; m.setPiece=m.pass=m.shot=null; m.offside=true; m.restart=false; m.still=null;
        const mine=m.players.find(p=>p.id==='user').side,d=mine==='local'?1:-1; const A=m.players.filter(p=>p.side===mine&&p.position!=='POR'),B=m.players.filter(p=>p.side!==mine&&p.position!=='POR'); const u=A.find(p=>p.id==='user'),x=A.find(p=>p!==u); m.players.forEach(p=>{p.action='libre';p.actionLock=0;p.mood=null;});
        B.forEach((p,i)=>{p.pos={x:d*(24-i*2),y:i===4||i===5?-26:-14+i*4};p.vel={x:d*4,y:0};}); A.forEach((p,i)=>{p.pos={x:-d*(4+i*2),y:-20+i*4};}); u.pos={x:d*8,y:8}; u.facing=d>0?0:Math.PI; x.pos={x:d*(24+${by}),y:3}; x.vel={x:d*6,y:0}; x.facing=u.facing; m.ballOwnerId='user'; m.controlledPlayerId='user'; m.ownerImmune=3; Object.assign(m.ball,{x:d*8.4,y:8,z:0,vx:0,vy:0,vz:0}); const k=m.events.length; c.touchMove={x:d*.95,y:-.3}; for(let i=0;i<6;i++) L.step(); c.command({type:'pase',kind:'raso',power:.55}); for(let i=0;i<240&&!m.events.slice(k).some(e=>e.type==='fuera-de-juego');i++) L.step(); c.touchMove={x:0,y:0}; return 1`);
      let on = false; for (let i = 0; i < 40 && !on; i++) { await wait(100); on = await js(`return !!ballszn.live().scene.offsideCall`); }
      if (!on) { errors.push(`${size}: fuera de juego ${by} sin escena`); continue; }
      await wait(1300); await shot(`${size}-fj${n}`);
      if (n === 1) for (const [k, ms] of [1900, 1900, 1600].entries()) { await wait(ms); await shot(`${size}-fj${n}-${k}`); } console.log(size, by, await js(`const s=ballszn.live().scene; return JSON.stringify([ballszn.game.match.events.findLast(e=>e.type==='fuera-de-juego').offside.by,...s.edges.at])`)); await js(`ballszn.live().skipFilm(); return 1`); await wait(500);
    }
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'salir') {
    // Desde cualquier pantalla hay salida a la vista y pulsable, y el botón C está siempre.
    for (const [size, w, h, mobile] of [['pc', 1280, 720, false], ['cel', 892, 412, true]] as const) {
      if (process.argv[4] && process.argv[4] !== size) continue;
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); await send('Emulation.setTouchEmulationEnabled', { enabled: mobile }); await js(`location.reload(); return 1`); await wait(1000); await shot(`${size}-x0-portada`);
      await js(`window.confirm=()=>true; const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'rmadrid',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); ballszn.render(); return 1`); await click('resume'); await wait(700);
      const exit = async (name: string) => { await wait(350); await shot(`${size}-x-${name}`); const bad = await js(`const b=document.querySelector('.exit .btn'); if(!b) return 'no hay'; const r=b.getBoundingClientRect(); if(r.height<36) return 'pequeño '+r.height; const at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); if(at!==b&&!b.contains(at)) return 'tapado'; const hit=[...document.querySelectorAll('#app button,#app h1,#app h2')].filter(x=>x!==b&&!b.contains(x)&&getComputedStyle(x).visibility!=='hidden').find(x=>{ const range=document.createRange(); range.selectNodeContents(x); const q=x.tagName==='BUTTON'?x.getBoundingClientRect():range.getBoundingClientRect(); return q.width&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top; }); return hit?'pisa '+hit.textContent.slice(0,30):''`); if (bad) errors.push(`${size} ${name}: ${bad}`); };
      await exit('bienvenida'); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await exit('semana');
      await click('tab', 'vida'); await exit('vida'); await js(`window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true})); return 1`); await wait(100);
      if (!await js(`return !!document.querySelector('.next')`)) errors.push(`${size}: volver no lleva a la semana`);
      await js(`ballszn.game.state.season.actionsLeft=2; ballszn.render(); return 1`); await click('act', 'familia'); await exit('charla'); await click('title'); await wait(200);
      if (!await js(`return !!document.querySelector('.title')`)) errors.push(`${size}: salir no lleva a la portada`);
      await click('resume'); await js(`ballszn.game.state.story.moments=[]; ballszn.game.state.season.actionsLeft=2; ballszn.render(); return 1`); await click('act', 'descansar'); await exit('descanso'); await click('week');
      await js(`ballszn.game.state.player.squadStatus='estrella'; ballszn.game.state.player.energy=95; ballszn.game.persist(); return 1`); const before = await js(`return ballszn.game.state.season.cursor`); await click('play'); await wait(400); await shot(`${size}-x-alineaciones`);
      if (await js(`return !document.querySelector('[data-cmd=match-exit]')`)) errors.push(`${size}: alineaciones sin salida`);
      await kick(); await wait(500);
      await js(`const L=ballszn.live(),m=ballszn.game.match; const me=()=>m.players.find(p=>p.id==='user').side; for(let i=0;i<9000;i++){ const o=m.players.find(p=>p.id===m.ballOwnerId); if(m.phase==='en-juego'&&o&&o.side!==me()&&m.clock>4) break; L.step(); } return 1`); await wait(150); await shot(`${size}-x-rival`);
      if (mobile) { const c = await js(`const b=document.getElementById('pad-cross'); return [b.hidden, b.getBoundingClientRect().width, document.getElementById('cap-cross').textContent]`); console.log(size, JSON.stringify(c)); if (c[0] || !c[1]) errors.push('falta el botón C'); }
      await js(`ballszn.controls.press('switch',true); ballszn.live().step(); ballszn.controls.press('switch',false); return 1`); if (!await js(`return !!ballszn.game.match.help`)) errors.push(`${size}: C no pide ayuda`);
      await click('pause'); await wait(250); await shot(`${size}-x-pausa`); await click('match-exit'); await wait(300); await shot(`${size}-x-fuera`);
      if (await js(`return !!ballszn.live() || ballszn.game.state.phase!=='semana' || ballszn.game.state.season.cursor!==${before}`)) errors.push(`${size}: salir del partido deja la carrera a medias`);
      await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await click('sim'); await wait(500); await js(`ballszn.game.state.pendingDecision=null; ballszn.render(); return 1`); await exit('informe');
      await click('title'); await wait(150); await click('quick'); await wait(300); await shot(`${size}-x-rapido`); await click('quick-play'); await wait(500); await click('match-exit'); await wait(300); if (!await js(`return !!document.querySelector('.quick')`)) errors.push(`${size}: el amistoso no vuelve`); await click('title'); await wait(200); if (!await js(`return !!document.querySelector('.title')`)) errors.push(`${size}: rápido sin vuelta`);
    }
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'mesa') {
    // Negociar en la mesa: comprar (club y jugador), pedir una cesión, y que vengan a por uno de los tuyos.
    const cel = process.argv[4] === 'cel';
    await send('Emulation.setDeviceMetricsOverride', { width: cel ? 892 : 1280, height: cel ? 412 : 720, deviceScaleFactor: cel ? 2 : 1, mobile: cel }); await send('Emulation.setTouchEmulationEnabled', { enabled: cel });
    const ready = async () => { for (let i = 0; i < 4; i++) { await js(`document.querySelector('.cine')?.click(); return 1`); await wait(60); } };
    const say = async (id: string) => { await js(`const b=document.querySelector('[data-say="${id}"]'); if(!b) throw new Error('falta '+'${id}'+' en '+document.querySelector('.cine')?.innerText); b.click(); return 1`); await wait(120); };
    const tune = async (id: string) => { await js(`const b=document.querySelector('[data-tune="${id}"]'); if(!b) throw new Error('falta casilla ${id}'); b.click(); return 1`); await wait(60); };
    const until = async (sel: string) => { for (let i = 0; i < 40; i++) { if (await js(`return !!document.querySelector('${sel}')`)) return true; await js(`document.querySelector('.cine')?.click(); return 1`); await wait(50); } return false; };
    const fits = async (name: string) => { const o = await js(`const p=document.querySelector('.dealpaper')?.getBoundingClientRect(), s=document.querySelector('.speech').getBoundingClientRect(); return p ? [Math.round(p.bottom), Math.round(s.top), Math.round(p.width), innerHeight, Math.round(s.bottom)] : null`); console.log(name, JSON.stringify(o)); if (o && (o[0] > o[1] + 1 || o[4] > o[3] + 1)) errors.push(`${name}: el papel tapa lo que se dice`); };
    await press('create'); await press('mode', 'manager'); await press('dt-start'); await wait(400);
    await js(`ballszn.director.clear(); ballszn.game.state.manager.money.transfers+=2e8; ballszn.game.state.manager.money.room+=2e6; ballszn.render(); return 1`); await press('tab', 'fichajes'); await wait(200); await shot('m0-fichajes');
    for (let i = 0; i < 10; i++) { await js(`document.querySelectorAll('[data-cmd=tr-row]')[${i}].click(); return 1`); if (await js(`return !!document.querySelector('[data-cmd=tr-buy]:not(:disabled)')`)) break; } await wait(150); await shot('m1-ficha');
    await click('tr-buy'); await wait(700); await shot('m2-sala'); await until('[data-say=q0]'); await wait(900); await ready(); await shot('m3-pregunta'); await say('q0'); await until('.dealpaper'); await wait(900); await ready(); await shot('m4-papel'); await fits('papel');
    await tune('form:opcion'); await shot('m5-cesion'); await fits('cesión'); await tune('form:compra'); await tune('parts:2'); await tune('resale:10'); await say('preguntar'); await until('[data-say=gusto]'); await say('gusto'); await until('.dealpaper'); await say('apretar'); await until('.dealpaper'); await wait(900); await ready(); await shot('m6-aprieta'); await tune('fee:=');
    await say('oferta'); await wait(300); await until('[data-say=q0]'); await wait(700); await ready(); await shot('m7-agente'); await say('q0'); await until('.dealpaper'); await tune('years:4'); await wait(500); await ready(); await shot('m8-contrato'); await fits('contrato'); await tune('wage:='); await say('oferta'); await wait(500); await ready(); await shot('m9-firma');
    for (let i = 0; i < 30 && await js(`return !!document.querySelector('.cine')`); i++) { await js(`document.querySelector('.cine')?.click(); return 1`); await wait(60); }
    const came = await js(`const t=ballszn.game.state.manager.trade; return [t.coming?.length??0, t.bids.length]`); console.log('firmados', JSON.stringify(came)); if (came[0] !== 1) errors.push('el fichaje no quedó firmado');
    await click('tr-part', 'tratos'); await wait(200); await shot('m10-tratos');
    await js(`const m=ballszn.game.state.manager, st=ballszn.game.state; const c=st.clubs.find(c=>c.id===m.clubId), q=[...c.squad].sort((a,b)=>b.ovr-a.ovr)[3], to=st.clubs.find(c=>c.id!==m.clubId&&c.ovr>=80); m.trade.buyers.push({playerId:q.id,clubId:to.id,kind:'compra',fee:40000000,left:2}); ballszn.render(); return 1`);
    await click('tr-meet'); await wait(200); await until('[data-say=q0]'); await say('q0'); await until('.dealpaper'); await wait(800); await ready(); await shot('m11-venta'); await fits('venta'); await tune('fee:10'); await tune('fee:10'); await tune('fee:10'); await say('oferta'); await wait(200); await until('.dealpaper'); await wait(800); await ready(); await shot('m12-responde'); await say('aceptar'); await wait(700); await ready(); await shot('m13-vendido');
    for (let i = 0; i < 30 && await js(`return !!document.querySelector('.cine')`); i++) { await js(`document.querySelector('.cine')?.click(); return 1`); await wait(60); }
    console.log(JSON.stringify({ vendido: await js(`return ballszn.game.state.manager.trade.sold`), errores: errors })); throw null;
  }
  if (process.argv[3] === 'parque') {
    // El Parque: la escalera, un reto ganado, su premio, otro perdido por reloj y las botas en la tienda.
    for (const [size, w, h, mobile] of [['pc', 1280, 720, false], ['cel', 892, 412, true]] as const) {
      if (process.argv[4] && process.argv[4] !== size) continue;
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); await send('Emulation.setTouchEmulationEnabled', { enabled: mobile }); await js(`location.reload(); return 1`); await wait(1000);
      await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:5,clubId:'rmadrid',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; ballszn.render(); return 1`);
      await click('resume'); await wait(300); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); document.querySelector('[data-cmd=plan][data-arg=juega]').click(); document.querySelector('.deeds.juega').scrollIntoView({block:'center'}); return 1`); await wait(200); await shot(`${size}-k0-semana`); await click('park'); await wait(300); await shot(`${size}-k1-parque`);
      if (await js(`return document.documentElement.scrollWidth > innerWidth + 1`)) errors.push(`${size}: se sale a lo ancho`);
      const P = 'ballszn.live().park';
      for (const [i, id] of ['tono', 'rocha', 'chispa', 'puerto', 'reina'].entries()) {
        await js(`const s=ballszn.game.state; s.park={beaten:['tono','rocha','chispa','muro','puerto','fina','zurdo'].slice(0,['tono','rocha','chispa','muro','puerto','fina','zurdo','reina'].indexOf('${id}')),wins:0,losses:0,played:''}; s.player.energy=90; ballszn.render(); return 1`); await wait(120);
        await click('park-play', id); await wait(i === 0 ? 700 : 2600); await shot(`${size}-k2-${id}`);
        const n = await js(`return ${P}.match.players.length`); console.log(size, id, 'jugadores', n);
        if (id === 'chispa') { await js(`${P}.time=89.5; return 1`); await wait(2600); await shot(`${size}-k3-perdido`); if (!await js(`return ${P}.state==='perdido'`)) errors.push(`${size}: el reloj no acaba el reto`); }
        else { await js(`const p=${P}, m=p.match; m.teams.local.goals=p.rule.goals-1; const L=m.pitch.length/2; m.ballOwnerId=null; m.phase='en-juego'; m.shot=m.pass=null; const k=m.players.find(x=>x.side==='visitante'&&x.position==='POR'); k.pos={x:10,y:10}; Object.assign(m.ball,{x:L-2,y:0,z:.2,vx:18,vy:0,vz:0,curl:0}); return 1`); await wait(700); if (id === 'tono' || id === 'reina') await shot(`${size}-k4-gol-${id}`); await wait(2400); await shot(`${size}-k5-premio-${id}`); if (!await js(`return ${P}.state==='ganado'`)) errors.push(`${size}: no se gana ${id}`); }
        await click('park-end'); await wait(250); if (i === 0) await shot(`${size}-k6-despues`);
      }
      if (!await js(`return ballszn.game.state.life.owned.includes('botas-corona')`)) errors.push(`${size}: faltan las botas`);
      await click('park-leave'); await wait(150); await click('tab', 'vida'); await wait(300); await js(`[...document.querySelectorAll('*')].find(e=>e.children.length===0&&/Asfalto/.test(e.textContent))?.scrollIntoView({block:'center'}); return 1`); await wait(200); await shot(`${size}-k7-vida`);
    }
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'practica') {
    // Campo de práctica: panel, cada ejercicio colocado y un intento de verdad.
    for (const [size, w, h, mobile] of [['pc', 1280, 720, false], ['cel', 892, 412, true]] as const) {
      if (process.argv[4] && process.argv[4] !== size) continue;
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); await send('Emulation.setTouchEmulationEnabled', { enabled: mobile }); await js(`location.reload(); return 1`); await wait(1200);
      await shot(`${size}-00-portada`); await click('practice'); await wait(500); await shot(`${size}-01-panel`);
      const P = 'ballszn.live().practice';
      for (const mode of ['libre', 'centros', 'faltas', 'penaltis', 'corners', 'mano', 'porteria']) {
        await click('p-set', `mode=${mode}`); await wait(150); if (mode !== 'libre') await shot(`${size}-02-${mode}-panel`);
        if (mode !== 'penaltis' && mode !== 'porteria') await click('p-set', mode === 'faltas' ? 'rivals=4' : 'rivals=2'); if (mode === 'libre' || mode === 'corners') await click('p-set', 'mates=3'); if (mode === 'centros') await click('p-set', 'height=alto');
        await click('p-go'); await wait(700); await shot(`${size}-03-${mode}`);
        if (await js(`return ${P}.setup.mode`) !== mode) errors.push(`no cambia a ${mode}`);
        await js(`const L=ballszn.live(), r=ballszn.controls.read.bind(ballszn.controls); window.R=r; ballszn.controls.read=(...a)=>{ const i=r(...a), p=${P}, m=p.match, me=m.players.find(x=>x.id==='user'); i.command=null; if(p.stage==='resultado') return i; if('${mode}'==='centros'){ if(!m.ballOwnerId) { i.command={type:'cabezazo',power:.7}; i.move={x:-.6,y:0}; } } else if(m.cornerAim) i.command={type:'elevado',power:.5}; else if(m.ballOwnerId==='user'){ i.move={x:1,y:-me.pos.y/40}; if('${mode}'==='penaltis'){ i.move={x:0,y:1}; if((m.penalty?.timer??0)>.5) i.command={type:'tiro',power:.6,curl:0}; } else if(me.pos.x>44||'${mode}'==='faltas') i.command={type:'tiro',power:.6,curl:0}; } return i; }; return 1`);
        if (mode === 'centros') { let i = 0; for (; i < 90 && !await js(`return ${P}.match.players.find(p=>p.id==='user').action==='chilena'`); i++) await wait(30); if (i > 89) errors.push('sin chilena'); await wait(120); await shot(`${size}-04-chilena`); }
        let n = 0; for (; n < 160 && !(await js(`return ${P}.tries`)); n++) await wait(100); if (n > 159) errors.push(`${mode}: el intento no acaba`); await wait(150); await shot(`${size}-05-${mode}-fin`);
        await js(`ballszn.controls.read=window.R; return 1`); await wait(1500); await click('p-slow'); await click('p-slow'); await click('p-again'); await click('p-panel'); await wait(100);
      }
      await click('p-exit'); await wait(300); if (await js(`return ballszn.live()!==null || !document.querySelector('[data-cmd=practice]')`)) errors.push('no se sale de la práctica');
    }
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'jornada') {
    // Segunda camiseta y árbitro, volea, chilena, rabia, ventaja, vestuario, mejor del partido, mapa y camiseta regalada; en PC y en celular.
    const career = (club: string, seed = 5) => js(`const g=ballszn.game; ballszn.live()?.unmount(); g.closeQuick(); g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:${seed},clubId:'${club}',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; for(const k in g.state.player.attributes) g.state.player.attributes[k]=88; g.state.player.squadStatus='estrella'; g.state.player.energy=100; const L=ballszn.start(); if(!L) throw new Error('sin partido'); return 1`);
    for (const [size, w, h, mobile] of [['pc', 1280, 720, false], ['cel', 892, 412, true]] as const) {
      if (process.argv[4] && process.argv[4] !== size) continue; // `jornada pc` y `jornada cel` se pueden lanzar a la vez
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); await wait(200);
      await js(`ballszn.live()?.unmount(); return 1`); await click('title').catch(() => 0);
      await js(`const g=ballszn.game; ballszn.live()?.unmount(); g.playQuick({home:'athletic',away:'sporting',players:1,street:false},7); return 1`);
      await career('rmadrid'); await wait(500);
      await js(`const L=ballszn.live(), m=ballszn.game.match; m.teams.visitante.clubId='sevilla'; m.teams.local.clubId='rmadrid'; L.wait(true); return 1`); await wait(300); await shot(`${size}-01-alineaciones`);
      await kick(); await wait(1500);
      const me = `m.players.find(p=>p.id===m.controlledPlayerId)`;
      // Remates en el aire: el balón cae sobre tu jugador y se congela en varios momentos.
      for (const [name, stick] of [['volea', 0.4], ['chilena', -1]] as const) {
        await js(`const L=ballszn.live(), m=ballszn.game.match, p=${me}; window.G=m.pitch.length/2; const d=p.side==='local'?1:-1; m.phase='en-juego'; m.ballOwnerId=null; m.takerId=null; m.setPiece=null; m.shot=null; m.offside=false; m.advantage=null; for(const o of m.players){ if(o!==p&&o.position!=='POR'){ o.pos={x:-d*10+o.slot.x*20,y:o.slot.y*30}; } o.actionLock=0; }
          p.pos={x:d*(G-11),y:0}; p.vel={x:0,y:0}; p.heading={left:1.8,power:.6,aim:{x:${stick}*d,y:0}}; const t=1.3, from={x:d*(G-13),y:-22}; Object.assign(m.ball,{...from,z:.3,vx:(p.pos.x+d*.3-from.x)/t*1.15,vy:22/t*1.15,vz:9.81*t/2+.7,curl:0}); m.pass={fromId:m.players.find(o=>o.side===p.side&&o!==p).id,toId:p.id,side:p.side,age:0,offside:[]}; m.lastTouchId=m.pass.fromId; L.raf&&cancelAnimationFrame(L.raf); return 1`);
        const seen = await js(`const L=ballszn.live(), m=ballszn.game.match, p=${me}; const d=p.side==='local'?1:-1; const none=()=>({move:{x:${stick}*d,y:0},sprint:false,shield:false,command:null}); window.S2=(n)=>{ for(let i=0;i<n;i++) ballszn.game.tick(none()); L.scene.camera.focus={x:p.pos.x,y:p.pos.y-1,view:13}; L.scene.draw(m,L.visuals,.016,9); }; let k=0; while(k<200&&p.action!=='${name}') { ballszn.game.tick(none()); k++; } S2(1); return p.action`);
        if (seen !== name) errors.push(`${name}: sale ${seen}`);
        for (let i = 0; i < 6; i++) { await shot(`${size}-02-${name}-${i}`); await js(`S2(${name === 'volea' ? 5 : 11}); return 1`); }
        await js(`const L=ballszn.live(); L.last=performance.now(); L.raf=requestAnimationFrame(t=>L.frame(t)); return 1`);
      }
      // Ventaja: aviso sin silbato. Y el botón dice cómo vas a rematar.
      await js(`const L=ballszn.live(), m=ballszn.game.match, p=${me}; m.phase='en-juego'; m.events.push({minute:12,type:'ventaja',side:p.side,playerId:p.id}); return 1`); await wait(350); await shot(`${size}-02-ventaja`);
      // Fallar una clara: tres maneras.
      for (let i = 0; i < 3; i++) {
        await js(`const L=ballszn.live(), m=ballszn.game.match, p=${me}; const d=p.side==='local'?1:-1; const G=m.pitch.length/2; L.replay=-1; L.dark=0; m.phase='en-juego'; m.setPiece=null; m.staged=false; m.rueId=null; m.ballOwnerId=null; m.takerId=null; m.events.length=0; while(m.events.length<${i}) m.events.push({minute:1,type:'tiro',side:p.side,playerId:p.id}); L.seen=${i}; p.jersey=9; p.pos={x:d*(G-7),y:3}; p.actionLock=0; m.lastTouchId=p.id; m.pass=null; m.shot={shooterId:p.id,side:p.side,xg:.6,keeperActed:true,reaction:0}; Object.assign(m.ball,{x:d*(G-1),y:8,z:.5,vx:d*20,vy:4,vz:0,curl:0}); return 1`);
        await wait(700); await shot(`${size}-03-rabia-${i}`); await wait(600); await shot(`${size}-03-rabia-${i}b`);
      }
      // El vestuario, según cómo va.
      for (const [name, a, b, note] of [['ganando', 2, 0, 7.4], ['perdiendo', 0, 1, 5.2]] as const) {
        await career('rmadrid', 6); await kick(); await wait(300);
        await js(`const m=ballszn.game.match, p=${me}; const o=p.side==='local'?'visitante':'local'; m.teams[p.side].goals=${a}; m.teams[o].goals=${b}; p.rating=${note}; m.phase='descanso'; m.phaseTimer=1; return 1`);
        await wait(2600); await shot(`${size}-04-${name}-1`);
        const tap = () => js(`const e=document.querySelector('.locker'); if(!e) throw new Error('no hay vestuario'); e.click(); return 1`);
        await tap(); await tap(); await wait(2300); await shot(`${size}-04-${name}-2`); await tap(); await tap(); await wait(200); await tap(); await wait(400); await shot(`${size}-04-${name}-3`);
        const got = await js(`const b=document.querySelector('[data-talk="1"]'); if(!b) throw new Error('sin respuestas'); b.click(); return JSON.stringify(ballszn.game.match.said)`); if (!got) errors.push('la respuesta no llega');
        await wait(900); await shot(`${size}-04-${name}-4`); await tap(); await tap(); await wait(900); await shot(`${size}-04-${name}-5`); await tap(); await tap(); await wait(700); await shot(`${size}-04-${name}-6`); await js(`for(let i=0;i<2;i++) document.querySelector('.locker')?.click(); return 1`); await wait(1600);
        if (await js(`return ballszn.game.match.phase==='descanso'||!!document.querySelector('.locker')`)) errors.push('el segundo tiempo no arranca');
      }
      // El final: juega tu jugador solo, acaba, y el panel.
      await js(`const g=ballszn.game, m=g.match, id=m.controlledPlayerId, p=${me}; for(let i=0;i<30000&&m.phase!=='final';i++){ const d=p.side==='local'?1:-1; const own=m.ballOwnerId===id; g.tick({move:own?{x:d,y:p.pos.y>0?-.3:.3}:{x:0,y:0},sprint:own,shield:false,press:!own,command:own&&i%20===0?(m.pitch.length/2-p.pos.x*d<24?{type:'tiro',power:.7,curl:0}:i%80===0?{type:'pase',kind:'raso',power:.4}:null):null}); if(!m.controlledPlayerId) break; } if(m.phase!=='final') g.fastForward(); p.rating=9.6; m.track.shots=[['gol',14,3],['parada',22,-9],['poste',12,-4],['fuera',26,12]].map(([result,b,y],i)=>({x:(p.side==='local'?1:-1)*(m.pitch.length/2-b),y:p.side==='local'?y:-y,minute:20+i,result})); ballszn.live().seen=m.events.length; return 1`);
      await wait(3200); await shot(`${size}-05-mejor`);
      await click('end-tab', 'mio'); await wait(300); await shot(`${size}-06-mapa`);
      if (await js(`return !!document.querySelector('[data-cmd=shirt]')`)) { await click('shirt'); for (const [i, t] of [1300, 1100, 700, 900].entries()) { await wait(t); await shot(`${size}-07-camiseta-${i}`); } } else errors.push('sin camiseta que regalar');
      await click(await js(`return document.querySelector('[data-cmd=settle]')?'settle':'pens'`)); await wait(400); await shot(`${size}-08-informe`);
      const notes = await js(`return ballszn.game.state.lastReport?.notes.join(' | ')??''`); if (!/mejor del partido/.test(notes) || !/camiseta/.test(notes)) errors.push(`informe sin premio: ${notes}`);
    }
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'marcador') {
    // Todo lo que se ve encima del campo: marcador, avisos, rótulos, pausa y final.
    const cel = process.argv[4] === 'cel';
    await send('Emulation.setDeviceMetricsOverride', cel ? { width: 892, height: 412, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }); await send('Emulation.setTouchEmulationEnabled', { enabled: cel }); await js(`location.reload(); return 1`); await wait(1200);
    await js(`ballszn.render(); return 1`); await click('quick'); await wait(300); await click('quick-play'); await wait(500); await shot('h1-alineaciones'); await click('walkout'); await wait(300); await js(`document.querySelector('[data-cmd=skip-film]').click(); return 1`); await wait(2600); await shot('h2-juego');
    const inside = async (name: string, sel: string) => { const bad = await js(`return [...document.querySelectorAll('${sel}')].map(e=>[e.textContent.slice(0,20),e.getBoundingClientRect()]).filter(([,r])=>r.width&&(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)).map(([t])=>t).join('|')`); if (bad) errors.push(`${name}: se sale ${bad}`); };
    await inside('juego', '.board>*,.me,#h-goal,#h-hint,.pausebtn');
    const over = await js(`const r=s=>document.querySelector(s)?.getBoundingClientRect(); const a=r('.board'), b=r('.me'); return a&&b&&b.width&&a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom`); if (over) errors.push('el marcador pisa a tu jugador');
    await js(`const L=ballszn.live(); L.banner('¡Gol!','Leo Prueba · 23'); const t=document.getElementById('toast'); t.textContent='Amarilla para Ramos'; t.className='on amarilla'; return 1`); await wait(700); await shot('h3-gol');
    await js(`const L=ballszn.live(); L.banner('Descanso',''); const t=document.getElementById('toast'); t.textContent='+3 minutos'; t.className='on added'; document.getElementById('h-added').textContent='+3'; document.querySelector('.board').classList.add('tense'); return 1`); await wait(700); await shot('h4-descanso');
    await click('pause'); await wait(400); await shot('h5-pausa'); await inside('pausa', '.stopmenu .btn,.scoreline,.stats');
    await js(`document.querySelector('.keysbox').open=true; return 1`); await wait(200); await shot('h6-controles'); await js(`document.querySelector('.keysbox').open=false; return 1`);
    await click('finish'); await wait(cel ? 3500 : 3500); await shot('h7-final');
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'dia') {
    // El sorteo, el día a día y los planes con el grupo; y el comentarista en los ajustes.
    const cel = process.argv[4] === 'cel';
    await send('Emulation.setDeviceMetricsOverride', cel ? { width: 892, height: 412, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }); await send('Emulation.setTouchEmulationEnabled', { enabled: cel }); await js(`location.reload(); return 1`); await wait(1200);
    const until = async (test: string) => { for (let i = 0; i < 60; i++) { if (await js(`return !!(${test})`)) return; await js(`document.querySelector('.speech')?.click(); return 1`); await wait(180); } errors.push(`no llega: ${test}`); };
    await js(`const B=ballszn; B.director.level='no'; B.game.startManager({ name:'Vera Montes', nationId:'es', style:'tiki', start:'elite', seed:3, aliases:false, look:{skin:1,hair:1,hairColor:1,boots:0}, league:'laliga', clubId:'rmadrid', jobless:false }); B.render(); return 1`); await click('resume'); await wait(400);
    await js(`const B=ballszn; B.director.level='todas'; const G=B.game; B.director.run('dt-start','',()=>{}); B.director.finish(); B.render(); return 1`);
    // La gala, con las bolas saliendo.
    await wait(1500); await shot('i1-gala'); await until(`document.querySelector('.balls')`); await wait(900); await shot('i2-bolas'); await wait(5200); await shot('i3-bolas');
    await until(`document.querySelector('[data-say]')`); await wait(700); await shot('i4-micro'); await js(`document.querySelector('[data-say=ambicion]').click(); return 1`); await wait(1500); await shot('i5-respuesta');
    await js(`ballszn.director.clear(); ballszn.render(); return 1`); await click('tab', 'tactica'); await wait(400); await js(`document.querySelector('.plans-group')?.scrollIntoView({block:'center'}); return 1`); await wait(300); await shot('i6-planes');
    await click('dt-group', 'asado'); await wait(1800); await shot('i7-asado'); await js(`ballszn.director.clear(); ballszn.render(); return 1`);
    await js(`const B=ballszn; B.director.run('dt-next','',()=>{ B.game.state.manager.clock=4; B.game.state.manager.trade.buyers=[]; B.game.state.asked=['dt-once','dt-tormenta','dt-promesa','dt-apuesta','dt-archivo','dt-final'].map(x=>'t-'+x); }); B.render(); return 1`); await wait(1500); await until(`document.querySelector('[data-say]')`); await wait(700); await shot('i8-dia'); await js(`document.querySelector('[data-say="0"]').click(); return 1`); await until(`document.querySelector('#cine-tags em')`); await wait(500); await shot('i9-final');
    await js(`ballszn.director.clear(); ballszn.render(); return 1`); await click('tab', 'ajustes'); await wait(400); await js(`document.querySelector('[data-cmd=voice]')?.scrollIntoView({block:'center'}); return 1`); await wait(200); await shot('i10-voz');
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'escenas') {
    // Alineaciones, salida al campo, tarjetas, cambios, fuera de juego, barrida, agarre y cabezazo.
    await js(`ballszn.render(); return 1`); await click('quick'); await wait(300); await click('quick-play'); await wait(500); await shot('s-alineaciones');
    await click('walkout');
    const film = async (t: number, name: string) => { await js(`const c=ballszn.live().cinema; if(!c.on) throw new Error('Sin escena: ${name}'); c.t=${t}; c.fresh=true; return 1`); await wait(70); await shot(name); };
    const len = () => js(`return ballszn.live().cinema.queue[0]?.seconds ?? 0`);
    const total = await len();
    for (const [i, t] of [1.2, 4, total - 6.5, total - 4, total - 1.5].entries()) await film(t, `s-salida-${i}`);
    await click('skip-film'); await wait(600);
    if (await js(`return ballszn.live().cinema.on || ballszn.game.match.phase === 'final'`)) errors.push('la salida no se salta');
    for (const [name, more] of [['amarilla', `type:'amarilla'`], ['roja', `type:'roja'`], ['doble', `type:'roja',second:true`]] as const) {
      await js(`const m=ballszn.game.match; const p=m.players.find(p=>p.side==='visitante'&&p.position==='DFC'); ballszn.live().show([{minute:12,side:'visitante',playerId:p.id,${more}}]); return 1`);
      await film(1.6, `s-${name}`); if (name === 'doble') await film(2.8, 's-doble-2'); await click('skip-film'); await wait(120);
    }
    for (let i = 0; i < 5; i++) {
      await js(`const m=ballszn.game.match, l=ballszn.live(); l.turn=${i}; const out=m.players.filter(p=>p.side==='local'&&p.position!=='POR'), b=m.teams.local.bench; l.show([0${i === 4 ? ',1,2' : ''}].map(k=>({minute:60,type:'cambio',side:'local',playerId:b[k+1].id,outId:out[k+${i}].id${i === 3 ? ',hurt:true' : ''}}))); return 1`);
      if (i === 0) await film(0.8, 's-cambio-tabla');
      const n = await len(); await film(n - 3.4, `s-cambio-${i}a`); await film(n - 2.2, `s-cambio-${i}b`); await click('skip-film'); await wait(120);
    }
    // Fuera de juego de verdad: pase a un compañero adelantado.
    await js(`const m=ballszn.game.match; m.phase='en-juego'; m.setPiece=null; m.takerId=null; m.forcedKick=null; m.restart=false; const me=m.players.find(p=>p.side==='local'&&p.position==='MC'), nine=m.players.find(p=>p.side==='local'&&p.position==='DC'); for(const p of m.players){ if(p.side==='local'&&p!==me&&p!==nine) p.pos={x:-40+p.slot.x*10,y:p.slot.y*30}; if(p.side==='visitante'&&p.position!=='POR') p.pos={x:27+p.slot.x*-6,y:p.slot.y*30}; } me.pos={x:14,y:15}; nine.pos={x:36,y:16}; me.facing=0; m.ballOwnerId=me.id; m.controlledPlayerId=me.id; m.ownerImmune=9; Object.assign(m.ball,{x:14.5,y:15,z:0}); return 1`);
    await wait(500);
    await js(`const m=ballszn.game.match; const me=m.players.find(p=>p.id===m.ballOwnerId), nine=m.players.find(p=>p.side==='local'&&p.position==='DC'); const line=Math.max(...m.players.filter(p=>p.side==='visitante'&&p.position!=='POR').map(p=>p.pos.x)); nine.pos={x:line+1.35,y:16}; if(me) me.facing=Math.atan2(16-me.pos.y,nine.pos.x-me.pos.x); const l=ballszn.live(); ballszn.controls.command({type:'pase',kind:'raso',power:.1}); for(let i=0;i<5&&!m.pass;i++) l.step(); if(m.pass) m.pass.toId=nine.id; return JSON.stringify([m.phase,m.offside,m.pass,m.ballOwnerId,nine.id,line])`);
    await js(`const m=ballszn.game.match, l=ballszn.live(); const nine=m.players.find(p=>p.side==='local'&&p.position==='DC'); for(let i=0;i<50&&m.phase==='en-juego';i++) l.step(); for(let i=0;i<60&&m.phase==='en-juego';i++){ nine.pos={x:m.ball.x+.3,y:m.ball.y}; l.step(); } return m.phase`);
    let left = 60; while (left-- && !(await js(`return ballszn.live().cinema.on`))) await wait(100);
    if (left < 0) errors.push('sin repetición del fuera de juego'); else { const n = await len(); await film(n - 3.35, 's-fuera-1'); await film(n - 1.4, 's-fuera-2'); await click('skip-film'); }
    // Penalti en contra: el portero espera, eliges tocando y se lanza al golpeo.
    await js(`const m=ballszn.game.match, l=ballszn.live(); l.dark=0; Object.assign(m,{phase:'balon-parado',phaseTimer:0.6,staged:false,ballOwnerId:null,pass:null,shot:null,setPiece:{type:'penalti',side:'visitante',at:{x:-(m.pitch.length/2-11),y:0}}}); return 1`);
    for (let i = 0; i < 40 && !await js(`return ballszn.game.match.phase==='en-juego' && !!ballszn.game.match.penalty`); i++) await wait(100);
    const goalie = () => js(`const m=ballszn.game.match; return JSON.stringify(m.players.find(p=>p.id===m.penalty.keeperId).pos)`);
    const stood = await goalie(); await key('keyDown', 'KeyW', 'w'); await wait(300);
    // Posición y etapa del mismo instante: la captura tarda y la máquina puede tirar mientras.
    const early = await js(`const m=ballszn.game.match, k=m.penalty; return JSON.stringify([k?.stage, k&&m.players.find(p=>p.id===k.keeperId).pos, k?.timer, m.phase])`); await shot('s-penalti-elige');
    if (/apunta|carrera/.test(early) ? !early.includes(stood) : true) errors.push(`El portero se mueve antes del penalti: ${early} ${stood}`);
    if (await js(`return ballszn.game.match.penalty.dive`) !== -1) errors.push('El portero no elige con la palanca'); await key('keyUp', 'KeyW', 'w');
    for (let i = 0; i < 60 && await js(`return ballszn.game.match.penalty?.stage!=='tirado'`); i++) await wait(50);
    await wait(250); await shot('s-penalti-vuela'); await wait(500); await shot('s-penalti-fin'); await wait(1500);
    // El botón de tiro con el balón suelto: sube la barra, no se barre y remata.
    await wait(200);
    await js(`const m=ballszn.game.match, l=ballszn.live(); l.dark=0; const nine=m.players.find(p=>p.side==='local'&&p.position==='DC'); m.phase='en-juego'; m.setPiece=null; m.takerId=null; m.barredId=null; m.goalKick=null; m.pass=m.shot=null; m.ballOwnerId=null; for(const p of m.players) if(p!==nine&&p.position!=='POR') p.pos={x:-30+p.slot.x*9,y:p.slot.y*30}; nine.pos={x:36,y:4}; m.controlledPlayerId=nine.id; m.switched={local:{left:9,since:0,glide:0,behind:0,about:''}}; Object.assign(m.ball,{x:46,y:1,z:0,vx:2,vy:0,vz:0}); window.seen=[]; const st=l.step.bind(l); l.step=()=>{ st(); window.seen.push(nine.action+(m.shot?.shooterId===nine.id?'!':'')); }; return 1`);
    await key('keyDown', 'KeyL', 'l'); await wait(350); const bar = await js(`return ballszn.controls.power?.k ?? 0`); await shot('s-barra'); await wait(200); await key('keyUp', 'KeyL', 'l'); await wait(1500);
    const did = await js(`return [...new Set(window.seen)].join()`);
    if (!(bar > 0.1) || did.includes('barrida') || !did.includes('!')) errors.push(`remate de balón suelto: barra ${bar}, ${did} ${await js(`const m=ballszn.game.match, l=ballszn.live(); return JSON.stringify([m.phase,m.tick,m.controlledPlayerId,m.ballOwnerId,m.lastTouchId,m.ball,m.events.slice(-3),window.seen.length,l.cinema.on,l.paused])`)}`);
    // Barrida y suelo, cabezazo y agarre: se congela el partido en cada postura.
    const still = (code: string) => js(`const m=ballszn.game.match, l=ballszn.live(); l.setPaused(false); m.phase='en-juego'; m.setPiece=null; m.takerId=null; m.goalKick=null; ${code}; l.step=()=>{}; document.getElementById('overlay').innerHTML=''; l.scene.camera.follow=function(){ this.zoom=this.width/16; this.x=0; this.y=-2; }; return 1`);
    await still(`l.dark=0; const ps=m.players.filter(p=>p.position!=='POR').slice(0,9); m.players.forEach((p,i)=>{p.pos={x:200+i,y:0};p.vel={x:0,y:0};}); const put=(p,x,y,o)=>Object.assign(p,{pos:{x,y},vel:{x:0,y:0},facing:0,touchLock:0,mood:null,hurt:false,hands:false,action:'libre',actionLock:0},o); put(ps[0],-5,-3.5,{action:'barrida',actionLock:.8}); put(ps[1],-2.4,-3.5,{action:'barrida',actionLock:.3}); put(ps[2],0,-3,{action:'barrida',actionLock:.1}); put(ps[3],3.5,-3,{action:'suelo',actionLock:2,hurt:true}); put(ps[4],-5,1.2,{action:'cabezazo',actionLock:.32}); put(ps[5],-2.6,1.2,{action:'cabezazo',actionLock:.15}); put(ps[6],-1,0.5,{action:'estirada',actionLock:1,hands:true,save:'raso'}); put(ps[7],2.5,0.5,{action:'estirada',actionLock:.6,hands:true,save:'raso'}); m.controlledPlayerId=null; m.ballOwnerId=null`);
    await wait(300); await shot('s-posturas-1');
    await still(`l.dark=0; const ps=m.players.filter(p=>p.position!=='POR').slice(0,9); const put=(p,x,y,o)=>Object.assign(p,{pos:{x,y},vel:{x:0,y:0},facing:0,mood:null,hurt:false,hands:false,action:'libre',actionLock:0},o); put(ps[0],-6,-3,{hands:true}); put(ps[1],-3.5,-3,{hands:true,facing:Math.PI}); put(ps[2],-1,-3,{hands:true,facing:1.5}); put(ps[3],1.5,-3,{hands:true,action:'estirada',actionLock:.35,save:'punos'}); put(ps[4],4,-3,{hands:true,action:'estirada',actionLock:.35,save:'bloca'}); put(ps[5],-6,0.5,{action:'estirada',actionLock:.2,hands:true,save:'raso'}); put(ps[6],-3.5,0.5,{action:'pase',actionLock:.33,save:'mano'}); put(ps[7],-1,0.5,{action:'pase',actionLock:.12,save:'mano'}); put(ps[8],2,0.5,{})`);
    await wait(300); await shot('s-posturas-2');
    await js(`ballszn.live().unmount(); location.reload(); return 1`); await wait(1200);
    await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
    await send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await click('quick'); await wait(200); await click('quick-play'); await wait(500); await shot('s-cel-alineaciones'); await click('walkout'); await wait(3500); await shot('s-cel-salida'); await kick(); await wait(500); await js(`const m=ballszn.game.match, l=ballszn.live(); Object.assign(m,{phase:'balon-parado',phaseTimer:0.6,staged:false,ballOwnerId:null,pass:null,shot:null,setPiece:{type:'penalti',side:'local',at:{x:m.pitch.length/2-11,y:0}}}); return 1`); await wait(1300); await shot('s-cel-penalti'); await wait(1200); await shot('s-cel-penalti2'); await js(`const m=ballszn.game.match; m.teams.local.goals=m.teams.visitante.goals=1; m.phase='final'; m.penalty=null; return 1`); await wait(400); await click('pens'); await wait(600); await shot('s-cel-tanda'); await wait(1500); await shot('s-cel-tanda2');
    console.log(JSON.stringify({ errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'teclas') {
    // Con cada reparto, las teclas de verdad: mover y correr a la vez, y cada acción con su tecla.
    const plans = { wasd: { move: ['KeyD', 'd'], pass: ['KeyK', 'k'], shoot: ['KeyL', 'l'], cross: ['KeyJ', 'j'], skill: ['KeyU', 'u'], through: ['KeyI', 'i'] }, flechas: { move: ['ArrowRight', 'ArrowRight'], pass: ['KeyS', 's'], shoot: ['KeyD', 'd'], cross: ['KeyA', 'a'], skill: ['KeyE', 'e'], through: ['KeyW', 'w'] }, clasico: { move: ['KeyD', 'd'], pass: ['Space', ' '], shoot: ['KeyK', 'k'], cross: ['KeyI', 'i'], skill: ['KeyJ', 'j'], through: ['KeyL', 'l'] } } as const;
    const want = { pass: 'pase raso', shoot: 'tiro', cross: 'elevado', skill: 'regate', through: 'pase filtrado' } as const;
    for (const [id, plan] of Object.entries(plans)) {
      await js(`localStorage.setItem('ballszn_fc_ajustes', JSON.stringify({ keys: '${id}', muted: true })); location.reload(); return 1`); await wait(1200);
      await click('quick'); await wait(200); await click('quick-play'); await kick(); for (let i = 0; i < 80 && await js(`return ballszn.game.match.phase!=='en-juego'`); i++) await wait(100);
      await js(`const c=ballszn.controls, r=c.read.bind(c); window.log=[]; c.read=(dt)=>{ const i=r(dt,true,false); window.log.push(i); return i; }; return 1`);
      const run = id === 'clasico' ? ['ShiftLeft', 'Shift'] as const : ['Space', ' '] as const;
      await key('keyDown', plan.move[0], plan.move[1]); await key('keyDown', run[0], run[1]); await wait(200);
      if (!(await js(`const i=window.log.at(-1); return i.move.x>0.9&&i.sprint`))) errors.push(`${id}: no corre`);
      for (const [b, name] of Object.entries(want)) {
        const [code, k] = plan[b as keyof typeof want];
        await js(`window.log=[]; return 1`); await key('keyDown', code, k); await wait(150); await key('keyUp', code, k); await wait(150);
        const got = await js(`return window.log.filter(i=>i.command).map(i=>[i.command.type,i.command.kind].filter(Boolean).join(' ')).join()`);
        const ran = await js(`return window.log.every(i=>i.sprint&&i.move.x>0.9)`);
        if (got !== name || !ran) errors.push(`${id} ${b}: ${got}, corriendo ${ran}`);
      }
      for (const b of ['pass', 'shoot', 'cross', 'through'] as const) { const [code, k] = plan[b]; await js(`const m=ballszn.game.match, p=m.players.find(q=>q.id===m.controlledPlayerId); for(const q of m.players) if(p&&q.side!==p.side) { q.pos.x=-40; q.pos.y=20; } if(p){ p.pos.x=0; m.ballOwnerId=p.id; p.settle=0; p.actionLock=0; Object.assign(m.ball,{x:p.pos.x,y:p.pos.y,z:0,vx:0,vy:0,vz:0}); } return 1`); await wait(60); await key('keyDown', code, k); await wait(250); let bar = 0; for (let i = 0; i < 25 && bar <= 0.2; i++) { await wait(50); bar = await js(`return ballszn.controls.power?.k ?? 0`); } if (b === 'through' && id === 'wasd') await shot('k-barra-espacio'); await key('keyUp', code, k); await wait(100); if (!(bar > 0.2)) errors.push(`${id} ${b}: sin barra ` + await js(`const m=ballszn.game.match,l=ballszn.live(); return JSON.stringify([m.phase,m.phaseTimer,window.log.length,l.waiting,l.cinema.on,window.log.slice(-25).map(i=>+i.shotCharge.toFixed(2)).join()])`)); }
      await key('keyUp', plan.move[0], plan.move[1]); await key('keyUp', run[0], run[1]); await shot(`k-${id}`);
      await js(`ballszn.live().setPaused(true); return 1`); await wait(200); await shot(`k-pausa-${id}`);
    }
    console.log(JSON.stringify({ errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'rina') {
    // Una riña de principio a fin, con sus tarjetas, y la vuelta al partido.
    await click('quick'); await wait(300);
    await js(`for (const [id,v] of [['q-home','rmadrid'],['q-away','barca']]) { const e=document.getElementById(id); if(e){ e.value=v; e.dispatchEvent(new Event('change',{bubbles:true})); } } return 1`);
    await click('quick-play'); await kick(); await wait(1500);
    if (!await js(`return ballszn.game.match.spicy===true`)) errors.push('el clásico no es picante');
    await js(`const m=ballszn.game.match; const f=m.players.filter(p=>p.position!=='POR'); const by=f.find(p=>p.side==='visitante'), on=f.find(p=>p.side==='local'); const o=f.filter(p=>p!==by&&p!==on);
      const at={x:8,y:4}; Object.assign(m,{phase:'balon-parado',phaseTimer:2,staged:false,ballOwnerId:null,pass:null,shot:null,setPiece:{type:'falta',side:'local',at}}); Object.assign(m.ball,{...at,z:0,vx:0,vy:0,vz:0});
      by.yellow=true; m.events.push({minute:86,type:'rina',side:by.side,playerId:by.id,against:on.id,others:[...o.filter(p=>p.side==='local').slice(0,2),...o.filter(p=>p.side==='visitante').slice(0,2)].map(p=>p.id)},{minute:86,type:'roja',side:by.side,playerId:by.id,second:true},{minute:86,type:'amarilla',side:on.side,playerId:on.id}); return 1`);
    for (let i = 0; i < 9; i++) { await wait(1000); await shot(`r${i}`); }
    for (let i = 0; i < 40 && await js(`return document.querySelector('.match').classList.contains('filming')`); i++) await wait(300);
    await wait(2500); await shot('r9-sigue');
    console.log(JSON.stringify({ fase: await js(`return ballszn.game.match.phase`), errores: errors })); throw null;
  }
  /** La sala de negociación: pasa los diálogos hasta que toque elegir, y elige. */
  const hush = async (each?: (k: string) => Promise<void>) => {
    let seen = '';
    for (let i = 0; i < 90; i++) {
      const at = await js(`const r=document.querySelector('.dealroom'); return !r ? 'fuera' : r.classList.contains('choosing') ? 'elige' : r.dataset.who+'|'+document.getElementById('deal-text').textContent.length+'|'+r.classList.contains('ready')`);
      if (at === 'fuera' || at === 'elige') return at as string;
      const [who, , ready] = at.split('|'); const text = await js(`return document.getElementById('deal-text').textContent`);
      if (ready === 'true' && text !== seen) { seen = text; if (each) await each(who); await js(`document.querySelector('.dealroom')?.click(); return 1`); await wait(30); }
      else await wait(60);
    }
    throw new Error('La sala no avanza');
  };
  const deal = async (what: string) => js(`const q=()=>document.querySelector('[data-deal="${what}"]'); if(!q()) for(const g of [...document.querySelectorAll('[data-deal^="grupo|"]')].map(b=>b.dataset.deal)){ document.querySelector('[data-deal="'+g+'"]')?.click(); if(q()) break; document.querySelector('[data-deal="grupo|"]')?.click(); } const b=q(); if(!b||b.disabled) return false; b.click(); await new Promise(r=>setTimeout(r,80)); return true`);
  if (process.argv[3] === 'sala') {
    // La negociación entera por la interfaz, en PC y en el celular: entrada, no, contraoferta, reloj agotado, firma y agente.
    const phone = (on: boolean) => send('Emulation.setDeviceMetricsOverride', on ? { width: 800, height: 360, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    const fits = async (name: string) => { const bad = await js(`const s=document.querySelector('.dealroom .speech'); if(!s) return ''; const r=s.getBoundingClientRect(); const p=document.querySelector('.dealpaper')?.getBoundingClientRect(); return r.top<0||r.bottom>innerHeight+1?'diálogo fuera '+Math.round(r.top):p&&p.height&&p.bottom>r.top&&p.left<r.right?'contrato tapa el diálogo '+Math.round(p.bottom-r.top):[...s.querySelectorAll('.btn')].some(b=>b.getBoundingClientRect().height<43)?'botón pequeño':''`); if (bad) errors.push(`${name}: ${bad}`); };
    const both = async (name: string) => { await wait(120); await shot(name); await fits(name); await phone(true); const fold=()=>js(`const b=document.querySelector('[data-deal=papel]'); if(b&&document.querySelector('.dealroom.choosing')) b.click(); return 1`); await fold(); await wait(350); await shot(`${name}-cel`); await fits(`${name}-cel`); await fold(); await phone(false); await wait(120); };
    await js(`const g=ballszn.game; g.start({name:'Mateo Quispe',nationId:'pe',archetype:'DC',position:'DC',jersey:33,seed:12,clubId:'barca',aliases:false,look:{skin:3,hair:1,hairColor:0,boots:0}}); const s=g.state; s.story.moments=[]; s.player.squadStatus='titular'; for(const k in s.player.attributes)s.player.attributes[k]=86; s.player.birth.year-=6; s.contract={...s.contract,kind:'profesional',weeklyWage:9000,releaseClause:9e7,end:{year:s.date.year+4,week:26}}; g.persist(); ballszn.render(); return 1`); await click('resume');
    await advance(`g.state.phase==='mercado'&&g.state.offers.length>1`);
    await js(`const s=ballszn.game.state; s.story.moments=[]; s.mustSign=false; s.offers=s.offers.filter(o=>o.type!=='renovacion'); s.contract.end.year=s.date.year+3; s.lastReview ??= {year:s.season.year,honours:[],stats:{...s.player.season}}; s.lastReview.stats.averageRating=7.4; s.lastReview.stats.minutes=2500; window.base=JSON.stringify(s); ballszn.render(); return 1`);
    await click('sit', 'tu|'); await wait(1500); await shot('s0-pasillo'); await phone(true); await wait(400); await shot('s0-pasillo-cel'); await phone(false); await wait(1700); await shot('s0-puerta');
    let k = 0; await hush(async (who) => { if (k++ > 1) { await wait(1200); await both(`s1-${k}-${who}`); } }); await both('s2-elige');
    await js(`document.querySelector('[data-deal^="grupo|"]').click(); return 1`); await both('s2-grupo'); await js(`document.querySelector('[data-deal="grupo|"]').click(); return 1`);
    // Se buscan por azar un no y una contraoferta.
    const seekTo = (want: string) => js(`const g=ballszn.game, s=JSON.stringify(g.state); for(let i=0;i<300;i++){ const t=JSON.parse(s); t.rngSteps.market+=i; g.state=t; g.demand('sueldo'); const n=g.state.table; const ok=n&&(${want}); g.state=JSON.parse(s); if(ok){ g.state.rngSteps.market+=i; return true; } } return false`);
    if (!await seekTo(`n.lines.at(-1).key==='no'`)) errors.push('sin no'); await deal('pedir|sueldo'); k = 0; await hush(async (who) => { await both(`s3-${k++}-${who}`); }); await both('s3-tension');
    if (!await seekTo(`n.counter`)) errors.push('sin contra'); await deal('pedir|sueldo'); await hush(); await wait(1500); await both('s4-contra');
    const before = await js(`return ballszn.game.state.table.patience`); await wait(20500); if (await js(`const t=ballszn.game.state.table; return t.counter||t.patience!==${before - 1}||!t.lines.some(l=>l.key==='callado')`)) errors.push('el reloj no cuenta'); await hush(); await both('s5-callado');
    if (!await seekTo(`n.lines.at(-1).key==='si'`)) errors.push('sin sí'); await deal('pedir|sueldo'); k = 0; await hush(async (who) => { await both(`s6-${k++}-${who}`); });
    await deal('firmar'); k = 0; await hush(async (who) => { await wait(1300); await both(`s7-${k++}-${who}`); }); await wait(300); if (await js(`return !!ballszn.game.state.table || !!document.querySelector('.dealroom')`)) errors.push('no firma');
    // Un club de fuera que se levanta.
    await js(`const g=ballszn.game; g.state=JSON.parse(window.base); ballszn.render(); return 1`); const id = await js(`return document.querySelector('[data-arg^="tu|"]:not([data-arg="tu|"])')?.dataset.arg`);
    if (!id) errors.push('sin oferta de fuera'); else { await click('sit', id); await wait(300); await js(`document.getElementById('deal-skip').click(); return 1`); await hush(); await js(`ballszn.game.state.table.patience=1; return 1`); if (!await seekTo(`false`) && !await js(`const g=ballszn.game, s=JSON.stringify(g.state); for(let i=0;i<400;i++){ const t=JSON.parse(s); t.rngSteps.market+=i; g.state=t; g.demand('sueldo'); const gone=!g.state.table; g.state=JSON.parse(s); if(gone){ g.state.rngSteps.market+=i; return true; } } return false`)) errors.push('nadie se levanta'); await deal('pedir|sueldo'); k = 0; await hush(async (who) => { await wait(900); await both(`s8-${k++}-${who}`); }); await wait(300); if (await js(`return !!document.querySelector('.dealroom')`)) errors.push('no sale'); }
    await js(`const g=ballszn.game; g.state=JSON.parse(window.base); ballszn.render(); return 1`); await click('sit', 'agente|'); k = 0; await hush(async (who) => { await both(`s9-${k++}-${who}`); }); await both('s9-elige'); await deal('irse'); await hush(); await wait(200); if (await js(`return !!document.querySelector('.dealroom')`)) errors.push('agente no sale');
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'video-mesa') {
    // Graba una negociación: un jugador de Universitario al que llama su club soñado, el Barcelona. Los fotogramas y sus tiempos quedan en la carpeta.
    await js(`const g=ballszn.game; g.start({name:'Mateo Quispe',nationId:'pe',archetype:'EXT',position:'EI',jersey:11,seed:21,clubId:'pe-universitario-de-deportes',aliases:false,look:{skin:3,hair:1,hairColor:0,boots:0}}); const s=g.state, p=s.player, uni=s.clubs.find(c=>/^Universitario/.test(c.identity.name)); p.jersey=11; p.squadStatus='estrella'; p.birth.year-=5; p.potential=94; for(const k in p.attributes)p.attributes[k]=88; s.contract={...s.contract,kind:'profesional',ownerClubId:uni.id,playingClubId:uni.id,weeklyWage:6000,bonuses:{goal:900,cleanSheet:600},promisedStatus:'estrella',releaseClause:6e7,end:{year:s.date.year+3,week:26}}; s.story.moments=[]; g.persist(); ballszn.render(); return uni.id`);
    await click('resume');
    await advance(`g.state.phase==='fin-temporada'`).catch(async (e) => { await shot('atasco'); console.log(await js(`const s=ballszn.game.state; return JSON.stringify([s.phase,s.season.cursor,s.pendingDecision,s.story.moments,s.table,document.body.innerText.slice(0,300),[...document.querySelectorAll('[data-cmd]')].map(b=>b.dataset.cmd+(b.disabled?'!':'')).join()])`)); throw e; });
    // Se busca una negociación variada: algún sí, un no y una contraoferta aceptada.
    const plan = ['sueldo', 'papel', 'dorsal', 'prima', 'titulo', 'sueldo'];
    const found = await js(`const g=ballszn.game, s=g.state; s.story.moments=[]; s.player.reputation=Math.max(s.player.reputation,64); s.journey.dream='barca'; const saved=JSON.stringify(s), step=s.rngSteps.market;
      for(let k=0;k<400;k++){ const t=JSON.parse(saved); t.rngSteps.market=step+k; g.state=t; g.next(); const o=g.state.offers.find(o=>o.fromClubId==='barca'); if(g.state.phase!=='mercado'||!o) continue; g.sit(o.id,'tu'); let si=0,no=0,con=0;
        for(const a of ${JSON.stringify(plan)}){ const tb=g.state.table; if(!tb||tb.last) break; const n=tb.lines.length; g.demand(a); const now=g.state.table; if(!now) break; if(now.counter){ con++; g.counter(true); } else { const l=now.lines.slice(n).find(l=>l.who==='club'); if(l?.key==='si') si++; else if(l?.key==='no') no++; } }
        if(g.state.table&&!g.state.table.last&&si>=2&&no===1&&con===2){ const b=JSON.parse(saved); b.rngSteps.market=step+k; g.state=b; ballszn.render(); return k; } } g.state=JSON.parse(saved); return -1`);
    if (found < 0) {
      console.log(await js(`const g=ballszn.game,s=g.state,saved=JSON.stringify(s); const c={}; const step=s.rngSteps.market; for(let k=0;k<60;k++){const t=JSON.parse(saved);t.rngSteps.market=step+k;g.state=t;g.next();const st=g.state;const o=st.offers.find(o=>o.fromClubId==='barca');let key=st.phase+(o?' barca '+o.type+' '+o.proposed.promisedStatus:' sin barca '+st.offers.length);if(o){g.sit(o.id,'tu');for(const a of ${JSON.stringify(plan)}){if(!g.state.table||g.state.table.last)break;g.demand(a);if(g.state.table?.counter)g.counter(true);}key+=' '+(g.state.table?.lines.filter(l=>l.who==='club').map(l=>l.key).join('.')??'rota')+' p'+g.state.table?.power;}c[key]=(c[key]??0)+1;} const p=JSON.parse(saved).player; return JSON.stringify([c,p.squadStatus,p.reputation,p.attributes,p.clubId],null,1)`));
      throw new Error('Sin negociación variada');
    }
    const times: number[] = []; let n = 0;
    ws.addEventListener('message', (e) => { const m = JSON.parse(String(e.data)); if (m.method !== 'Page.screencastFrame') return; writeFileSync(join(outDir, `f${String(n++).padStart(5, '0')}.jpg`), Buffer.from(m.params.data, 'base64')); times.push(m.params.metadata.timestamp); void send('Page.screencastFrameAck', { sessionId: m.params.sessionId }); });
    await js(`const c=document.createElement('div'); c.id='v-cur'; c.style.cssText='position:fixed;z-index:99999;left:640px;top:400px;width:26px;height:26px;margin:-13px;border-radius:50%;background:#ffffffcc;border:3px solid #111;transition:left .55s,top .55s,transform .12s;pointer-events:none'; const t=document.createElement('div'); t.id='v-cap'; t.style.cssText='position:fixed;z-index:99998;left:50%;bottom:16px;transform:translateX(-50%);background:#0b1210f2;color:#f6efd9;border:2px solid #c8f04a;border-radius:8px;padding:9px 18px;font:700 20px Bahnschrift,sans-serif;white-space:nowrap;pointer-events:none'; document.documentElement.append(c,t); return 1`);
    const say = (text: string) => js(`document.getElementById('v-cap').textContent=${JSON.stringify(text)}; document.getElementById('v-cap').style.display=${JSON.stringify(text)}?'':'none'; return 1`);
    const press = async (cmd: string, arg?: string) => {
      const q = JSON.stringify(`[data-cmd="${cmd}"]${arg ? `[data-arg="${arg}"]` : ''}`);
      await js(`const b=document.querySelector(${q}); if(!b||b.disabled) throw new Error('Falta '+${q}); const r=b.getBoundingClientRect(); if(r.bottom>innerHeight-80||r.top<0){ b.scrollIntoView({behavior:'smooth',block:'center'}); } return 1`); await wait(650);
      await js(`const r=document.querySelector(${q}).getBoundingClientRect(), c=document.getElementById('v-cur'); c.style.left=r.left+r.width/2+'px'; c.style.top=r.top+r.height/2+'px'; return 1`); await wait(750);
      await js(`document.getElementById('v-cur').style.transform='scale(.7)'; return 1`); await wait(140); await click(cmd, arg); await js(`document.getElementById('v-cur').style.transform=''; return 1`);
    };
    await say('Mateo, de Universitario, acaba la temporada'); await send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 }); await wait(4200);
    await press('next'); await js(`window.scrollTo(0,0); return 1`); await say('Se abre el mercado y llama el Barcelona'); await wait(2500);
    const offer = await js(`return ballszn.game.state.offers.find(o=>o.fromClubId==='barca').id`);
    await js(`document.querySelector('[data-arg="tu|${offer}"]').scrollIntoView({behavior:'smooth',block:'center'}); return 1`); await wait(3300);
    await say(''); await press('sit', `tu|${offer}`);
    /** Lleva el cursor a un botón de la sala y lo pulsa. */
    const tapOn = async (what: string) => {
      const q = JSON.stringify(`[data-deal="${what}"]`);
      await js(`const r=document.querySelector(${q}).getBoundingClientRect(), c=document.getElementById('v-cur'); c.style.left=r.left+r.width/2+'px'; c.style.top=r.top+r.height/2+'px'; return 1`); await wait(750);
      await js(`document.getElementById('v-cur').style.transform='scale(.7)'; return 1`); await wait(140); await js(`document.querySelector(${q}).click(); document.getElementById('v-cur').style.transform=''; return 1`); await wait(120);
    };
    const listen = () => hush(async () => { await wait(1100); });
    await wait(1500); await listen();
    const story: string[] = [];
    for (const a of plan) {
      if (await js(`return ballszn.game.state.table.last===true`)) break;
      const group = await js(`for(const g of [...document.querySelectorAll('[data-deal^="grupo|"]')].map(b=>b.dataset.deal)){ document.querySelector('[data-deal="'+g+'"]').click(); const b=document.querySelector('[data-deal="pedir|${a}"]'); const ok=b&&!b.disabled; document.querySelector('[data-deal="grupo|"]').click(); if(ok) return g; } return ''`);
      if (!group) continue;
      const before = await js(`return ballszn.game.state.table.lines.length`);
      await wait(700); await tapOn(group); await wait(500); await tapOn(`pedir|${a}`); await listen();
      if (await js(`return !!ballszn.game.state.table.counter`)) { await wait(4200); await tapOn('contra|si'); story.push(`${a}: contraoferta`); await listen(); continue; }
      story.push(`${a}: ${await js(`return ballszn.game.state.table.lines.slice(${before}).find(l=>l.who==='club').key`)}`);
    }
    await wait(1500); await tapOn('firmar'); await hush(async () => { await wait(2300); }); await wait(3000);
    await send('Page.stopScreencast'); await wait(300);
    const end = times.at(-1)! + 0.5;
    writeFileSync(join(outDir, 'lista.txt'), times.map((t, i) => `file 'f${String(i).padStart(5, '0')}.jpg'\nduration ${((times[i + 1] ?? end) - t).toFixed(4)}`).join('\n') + `\nfile 'f${String(n - 1).padStart(5, '0')}.jpg'\n`);
    console.log(JSON.stringify({ story, fotogramas: n, segundos: (end - times[0]!).toFixed(1), club: await js(`const s=ballszn.game.state; return [s.player.clubId, s.contract.weeklyWage, s.player.jersey]`), errores: errors })); throw null;
  }
  if (process.argv[3] === 'camino') {
    // Lo nuevo de la carrera: inicio, metas, agente, dorsal, carácter, negociación, reto, capítulo y despedida; en PC y en el celular.
    const phone = (on: boolean) => send('Emulation.setDeviceMetricsOverride', on ? { width: 800, height: 360, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    const both = async (name: string) => { await js(`ballszn.render(); return 1`); await wait(450); await shot(name); await phone(true); await wait(450); if (name==='j0-crear') await js(`document.querySelector('.where').scrollIntoView(); return 1`); await shot(`${name}-cel`); if (await js(`return document.documentElement.scrollWidth > innerWidth + 1`)) errors.push(`${name}: se sale a lo ancho`); await phone(false); await wait(150); };
    await click('create'); await click('position', 'MCO'); await both('j0-crear'); await click('position', 'POR'); await click('position', 'EI');
    await js(`document.querySelectorAll('[data-cmd=club]')[1].click(); return 1`); const chosen = await js(`const e=document.querySelector('[data-cmd=club].on'); return [e.dataset.arg, e.querySelector('em').textContent]`);
    await click('start'); const got = await js(`const p=ballszn.game.state.player; return [p.clubId, 'Te dan el '+p.jersey, p.position, p.archetype]`); if (got[0] !== chosen[0] || got[1] !== chosen[1] || got[2] !== 'EI' || got[3] !== 'EXT') errors.push(`Inicio: ${chosen} / ${got}`);
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:33,seed:12,clubId:'betis',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); const s=g.state; s.story.moments=[]; s.player.squadStatus='titular'; for(const k in s.player.attributes)s.player.attributes[k]=84; s.player.birth.year-=6; s.contract={...s.contract,kind:'profesional',weeklyWage:9000,releaseClause:9e7,end:{year:s.date.year+4,week:26}}; ballszn.render(); return 1`);
    await click('aim', '0'); await click('aim', '2'); await both('j1-metas'); await click('aim', '3'); if (await js(`return ballszn.game.state.journey.aims.chosen.length`) !== 3) errors.push('metas');
    for (const t of ['equipo', 'contrato']) { await click('tab', t); await wait(200); await both(`j2-${t}`); }
    await js(`const e=document.getElementById('f-dream'); e.value='rmadrid'; e.dispatchEvent(new Event('change',{bubbles:true})); return 1`); await click('ask', 'traspaso'); await both('j3-agente');
    await click('tab', 'semana'); await js(`const g=ballszn.game; g.state.season.teamMatches=1; g.state.player.season.appearances=1; return 1`); await both('j4-semana');
    await js(`const s=ballszn.game.state; s.journey.chapter=2; s.story.moments=[{type:'capitulo',chapter:3,clubId:'betis'}]; return 1`); await both('j5-capitulo'); await click('moment');
    // Reto en pleno partido.
    await click('play'); await kick(); await js(`const g=ballszn.game; g.dare=null; g.dareAt=1; for(let i=0;i<4000&&!g.dare;i++) ballszn.live().step(); return 1`); await wait(700); await shot('j6-reto'); if (!await js(`return ballszn.game.dare?.state`)) errors.push('sin reto');
    await phone(true); await wait(500); await shot('j6-reto-cel'); await phone(false);
    await click('pause').catch(() => 0); await js('ballszn.live().finishNow()'); await click('settle'); await both('j7-informe'); if (!await js(`return ballszn.game.state.lastReport.notes.some(n=>/[Rr]eto/.test(n))`)) errors.push('reto sin nota');
    await js(`const s=ballszn.game.state; s.story.moments=[]; s.pendingDecision=null; return 1`);
    await advance(`g.state.phase==='mercado'&&g.state.offers.length>1`); await js(`const s=ballszn.game.state; s.story.moments=[]; s.mustSign=false; s.offers=s.offers.filter(o=>o.type!=='renovacion'); s.contract.end.year=s.date.year+3; s.contract.broken=true; s.lastReview ??= {year:s.season.year,honours:[],stats:{...s.player.season}}; s.lastReview.stats.averageRating=7.4; s.lastReview.stats.minutes=2500; return 1`); await both('j8-mercado');
    await click('sit', 'tu|'); await both('j8-mesa'); for (const a of ['sueldo','papel','anos','prima','titulo','sueldo']) { await js(`const g=ballszn.game; if(!g.state.table||g.state.table.last) return 1; if(g.state.table.counter) g.counter(true); if(g.state.table) g.demand('${a}'); return 1`); if (await js(`return !!ballszn.game.state.table?.counter`)) await both('j8-contra'); }
    await js(`const g=ballszn.game; if(g.state.table?.counter) g.counter(true); ballszn.render(); return 1`); await hush(); await both('j8-mesa2'); await hush(); await deal('firmar'); await hush(); if (await js(`return !!ballszn.game.state.table`)) errors.push('no firma');
    await js(`const s=ballszn.game.state; s.player.birth.year=s.date.year-36; ballszn.game.retire(); return s.phase`); await both('j9-despedida'); await click('goodbye-play'); await kick(); await wait(600);
    await js(`const g=ballszn.game, m=g.match; m.half=2; m.clock=m.halfSeconds*35.2/45; for(let i=0;i<9000&&!m.events.some(e=>e.type==='cambio'&&e.why==='despedida')&&m.phase!=='final';i++) ballszn.live().step(); return 1`); await wait(400); await key('keyDown','KeyK','k'); await wait(120); await key('keyUp','KeyK','k'); for (let i = 0; i < 4; i++) { await wait(700); await shot(`j10-adios${i}`); }
    await js('ballszn.live().finishNow()'); await wait(500); await shot('j11-final'); await click('settle'); await wait(500); await shot('j12-retiro'); if (await js(`return ballszn.game.state.phase`) !== 'retirado') errors.push('no retira');
    console.log(JSON.stringify({ despedida: await js(`return ballszn.game.state.journey.farewell`), errores: errors })); throw null;
  }
  if (process.argv[3] === 'paises') {
    // Crear en otro país, su liga, simular cinco, la ficha y la primera oferta.
    await click('create'); await wait(200);
    await js(`const e=document.getElementById('f-nation'); e.value='pe'; e.dispatchEvent(new Event('change',{bubbles:true})); return 1`); await wait(300); await shot('p0-crear');
    await click('start'); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await wait(400); await shot('p1-semana');
    await click('tab', 'tabla'); await wait(300); await shot('p2-tabla'); await click('tab', 'semana');
    for (let i = 0; i < 12 && !await js(`return (ballszn.game.state.run?.length ?? 0) > 2`); i++) await js(`const g=ballszn.game, s=g.state; delete s.run; s.pendingDecision=null; s.story.moments=[]; if(s.phase==='informe') g.next(); s.story.moments=[]; s.pendingDecision=null; g.skip(5); ballszn.render(); return 1`);
    await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await wait(400); await shot('p3-resultados');
    await js(`document.querySelector('.run details').open=true; return 1`); await wait(200); await shot('p4-ficha'); await click('run-ok'); await js(`ballszn.game.state.pendingDecision=null; ballszn.render(); return 1`); await wait(800); await shot('p5-informe');
    await send('Emulation.setDeviceMetricsOverride', { width: 800, height: 360, deviceScaleFactor: 2, mobile: true });
    await js(`const s=ballszn.game.state; s.run=[1,2,3,4,5].map(()=>JSON.parse(JSON.stringify(s.lastReport))); ballszn.render(); return 1`); await wait(400); await shot('p6-celular'); await click('run-ok'); await wait(300); await shot('p7-celular-informe');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await advance(`g.state.phase==='mercado'&&g.state.offers.length>0`); await js(`ballszn.game.state.story.moments=[]; delete ballszn.game.state.run; ballszn.render(); return 1`); await wait(400); await shot('p8-ofertas');
    console.log(JSON.stringify({ ofertas: await js(`const g=ballszn.game.state; return g.offers.map(o=>g.clubs.find(c=>c.id===o.fromClubId).identity.name)`), errores: errors })); throw null;
  }
  if (process.argv[3] === 'cantera') {
    // Oferta de cantera, la semana en el filial, su tabla, el ascenso de invierno y lo mismo en el celular.
    const calm = async (name: string) => { await js(`const s=ballszn.game.state; s.story.moments=[]; s.pendingDecision=null; delete s.run; ballszn.render(); return 1`); await wait(500); await shot(name); };
    const phone = (on: boolean) => send('Emulation.setDeviceMetricsOverride', on ? { width: 800, height: 360, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:91,clubId:'barrio-norte',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; ballszn.render(); return 1`);
    await click('resume'); await wait(200);
    await advance(`g.state.phase==='mercado'&&g.state.offers.some(o=>o.type==='cantera')`); await calm('n0-ofertas'); await phone(true); await calm('n1-ofertas-cel'); await phone(false);
    await click('accept', await js(`return ballszn.game.state.offers.find(o=>o.type==='cantera').id`)); await wait(600); await shot('n2-bienvenida');
    await advance(`g.state.phase==='semana'`); await calm('n3-semana'); await phone(true); await calm('n4-semana-cel'); await phone(false);
    await click('tab', 'tabla'); await wait(300); await shot('n5-tabla'); await click('tab', 'semana');
    await js(`const s=ballszn.game.state; for (const k in s.player.attributes) if (k!=='goalkeeping') s.player.attributes[k]=70; return 1`);
    await advance(`g.state.phase==='mercado'&&g.state.offers.some(o=>o.type==='ascenso')`); await calm('n6-ascenso');
    await click('accept', await js(`return ballszn.game.state.offers.find(o=>o.type==='ascenso').id`)); await wait(600); await shot('n7-sube');
    const club = await js(`const s=ballszn.game.state; const c=s.clubs.find(c=>c.id===s.player.clubId); return c.parentId ? 'sigue en el filial' : c.identity.name`);
    if (String(club).includes('filial')) errors.push('no sube');
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'br',archetype:'DC',position:'DC',jersey:9,seed:91,clubId:'barrio-norte',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; ballszn.render(); return 1`);
    await advance(`g.state.phase==='mercado'&&g.state.offers.some(o=>o.type==='cantera')`); await calm('n8-brasil-ofertas'); await click('accept', await js(`return ballszn.game.state.offers.find(o=>o.type==='cantera').id`));
    await advance(`g.state.phase==='semana'`); await calm('n9-brasil-semana'); await click('tab', 'tabla'); await wait(300); await shot('na-brasil-tabla');
    // El título del filial, de principio a fin, a tamaño de celular.
    await send('Emulation.setDeviceMetricsOverride', { width: 800, height: 360, deviceScaleFactor: 1, mobile: true });
    await js(`const st=ballszn.game.state, id=st.player.clubId; st.pendingDecision=null; st.story.moments=[{type:'campeon',clubId:id,competitionId:st.clubs.find(c=>c.id===id).competitionId,year:st.season.year+1}]; ballszn.render(); return 1`);
    for (let i = 0; i < 14 && await js(`return !!document.querySelector('.gala')`); i++) {
      await js(`document.getElementById('gala-stage').click(); return 1`); await wait(700); await shot(`nb-titulo-${i}`);
      if (!await js(`const r=document.querySelector('[data-reply]'); if(r&&r.offsetParent) r.click(); return !!r`)) await js(`document.getElementById('gala-stage').click(); return 1`);
    }
    console.log(JSON.stringify({ club, errores: errors })); throw null;
  }
  if (process.argv[3] === 'campos') {
    // Los campos pequeños en partido: los cuatro de 5 contra 5 y los cuatro de once.
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:6,clubId:'barrio-norte',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; return 1`);
    for (const [i, ground] of ['calle', 'colegio', 'parque', 'solar', 'parque', 'solar', 'poli', 'colegio'].entries()) {
      if (i === 0 || i === 4) { await js(`ballszn.live()?.unmount(); const st=ballszn.game.state; st.phase='semana'; st.story.moments=[]; if(${i}) st.player.birth.year=st.season.year-17; ballszn.start(); return 1`); await kick(); if (!await js(`return !!ballszn.live().visuals.ground`)) errors.push(`${i}: sin campo pequeño`); }
      await js(`const v=ballszn.live().visuals; v.ground='${ground}'; v.light='${['dia', 'tarde', 'noche'][i % 3]}'; return 1`); await wait(700); await shot(`f${i}-${ground}`);
    }
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'gestos') {
    // Los gestos del campo, de cerca y parados en varios momentos: cabezazo, entrada, control, pedirla, barrera, banda y cansancio.
    await click('quick'); await click('quick-play'); await kick(); await wait(1200);
    await js(`const l=ballszn.live(); l.paused=true; l.replay=-1; l.frames=[]; l.dark=0; window.base=JSON.stringify(ballszn.game.match);
      window.pose=(list)=>{ const q=JSON.parse(window.base); q.phase='en-juego'; q.ballOwnerId=null; q.wall=[]; Object.assign(q.ball,{x:0,y:4.2,z:0,vx:0,vy:0,vz:0}); const team=q.players.filter(p=>p.side==='local'&&p.position!=='POR').slice(0,list.length);
        q.players.forEach(p=>{ if(!team.includes(p)) p.pos={x:45,y:30}; }); team.forEach((p,i)=>Object.assign(p,{pos:{x:(i-(list.length-1)/2)*2.5,y:3},vel:{x:0,y:0},facing:0.3,action:'libre',actionLock:0,mood:null,energy:90},list[i])); if(list.some(x=>x.mood?.kind==='banda')) q.ballOwnerId=team[list.findIndex(x=>x.mood?.kind==='banda')].id;
        const c=l.scene.camera; ballszn.game.loadMatch(JSON.stringify(q)); const fix=()=>{ c.focus={x:0,y:1.5,view:19}; Object.assign(c,{x:0,y:1.5,zoom:c.width/19}); l.dark=0; }; l.direct=fix; fix(); document.getElementById('banner').className=''; document.getElementById('toast').className=''; }; return 1`);
    const act = (action: string, ...locks: number[]) => locks.map((actionLock) => ({ action, actionLock }));
    const mood = (kind: string, ...lefts: number[]) => lefts.map((left) => ({ mood: { kind, left } }));
    const sets = { baja: [...mood('baja', 0.4, 0.3, 0.1), { gesture: 'encara' }, { gesture: 'empuja' }], cabezazo: act('cabezazo', 0.4, 0.3, 0.2, 0.12, 0.04), entrada: [...act('entrada', 0.2), ...mood('pecho', 0.4, 0.1), ...mood('pisa', 0.2), ...mood('pide', 0.5)], barrera: act('barrera', 5, 0.6, 0.45, 0.3, 0.05), banda: [...mood('banda', 9), ...mood('lanza', 0.36, 0.2, 0.02), { energy: 15 }] };
    for (const [name, list] of Object.entries(sets)) { await js(`pose(${JSON.stringify(list)}); return 1`); await wait(350); await shot(`g-${name}`); }
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'saques') {
    // Cada balón parado, a mitad del fundido, ya colocado y con la pelota en juego; y el cambio de jugador.
    await js(`ballszn.render(); return 1`); await click('quick'); await wait(300); await shot('q-menu'); await click('quick-play'); await kick(); await wait(2500);
    const who = () => js(`return ballszn.game.match.controlledPlayerId`);
    const spots: [string, string, string][] = [['corner', '1', '{x:67.7,y:44.7}'], ['penalti', '1', '{x:57,y:0}'], ['banda', '1', '{x:14,y:-44.8}'], ['falta', '1', '{x:46,y:7}'], ['puerta', '0', '{x:62.5,y:5}']];
    for (const [type, mine, at] of spots) {
      await js(`const m=ballszn.game.match; Object.assign(m,{phase:'balon-parado',phaseTimer:1.6,staged:false,ballOwnerId:null,pass:null,shot:null,wall:[],setPiece:{type:'${type}',side:${mine === '1'} ? m.humans[0] : (m.humans[0]==='local'?'visitante':'local'),at:${at}}}); Object.assign(m.ball,{...${at},z:0,vx:0,vy:0,vz:0}); return 1`);
      if (type === 'corner') { await wait(420); await shot('q-corner-fundido'); }
      await wait(1300); await shot(`q-${type}`);
      let left = 20;
      while (left-- && await js(`return ballszn.game.match.phase`) === 'balon-parado') await wait(150);
      if (left < 0) errors.push(`${type}: no se reanuda`);
      if (type === 'corner') {
        // La mira se mueve con la palanca y el balón va a donde apunta.
        const aim = () => js(`return JSON.stringify(ballszn.game.match.cornerAim ?? null)`);
        const a = await aim(); await wait(700); await key('keyDown', 'KeyW', 'w'); await wait(350); await key('keyUp', 'KeyW', 'w'); const b = await aim();
        if (a === 'null' || a === b) errors.push(`mira del córner: ${a} ${b}`);
        await wait(300); await shot('q-corner-mira');
        await key('keyDown', 'KeyJ', 'j'); await wait(350); await key('keyUp', 'KeyJ', 'j'); await wait(250); await shot('q-corner-centro');
        if (await aim() !== 'null') errors.push('el córner no sale');
      }
    }
    // Tras un gol: repetición, negro y el balón en primer plano en el centro.
    await js(`const m=ballszn.game.match; m.phase='en-juego'; m.setPiece=null; m.ballOwnerId=null; m.pass=null; const p=m.players.find(p=>p.id==='x')??m.players.find(p=>p.side==='local'&&p.position==='DC'); m.lastTouchId=p.id; m.shot={shooterId:p.id,side:'local',xg:.3,keeperActed:true,reaction:0}; Object.assign(m.ball,{x:m.pitch.length/2-1,y:0,z:.5,vx:20,vy:0,vz:0}); return 1`);
    let tries = 60; while (tries-- && await js(`return ballszn.game.match.phase`) !== 'gol') await wait(50);
    tries = 90; while (tries-- && await js(`return ballszn.game.match.phase`) === 'gol') await wait(100);
    await wait(500); await key('keyDown', 'KeyK', 'k'); await wait(60); await key('keyUp', 'KeyK', 'k'); await wait(520); await shot('q-saque-centro');
    await js(`const m=ballszn.game.match; const r=m.players.find(p=>p.side!==m.humans[0]&&p.position==='DFC'); m.phase='en-juego'; m.ballOwnerId=r.id; m.pass=m.shot=null; m.ownerImmune=9; r.think=9; return 1`);
    await wait(200); const seen = new Set([await who()]);
    for (let i = 0; i < 3; i++) { await key('keyDown', 'KeyQ', 'q'); await wait(80); await key('keyUp', 'KeyQ', 'q'); await wait(120); seen.add(await who()); }
    if (seen.size < 2) errors.push(`Q solo recorre ${seen.size}`);
    await shot('q-cambio');
    // En el celular, el botón solo sale sin balón y no tapa a los demás.
    await js(`document.querySelector('.match').classList.add('has-touch'); return 1`); await wait(100); await shot('q-celular');
    await js(`const m=ballszn.game.match; Object.assign(m,{phase:'balon-parado',phaseTimer:1.6,staged:false,ballOwnerId:null,pass:null,shot:null,wall:[],setPiece:{type:'corner',side:m.humans[0],at:{x:67.7,y:44.7}}}); return 1`);
    for (let i = 0; i < 40 && await js(`return ballszn.game.match.phase`) !== 'en-juego'; i++) await wait(100);
    await wait(900); await shot('q-corner-celular');
    const pads = JSON.parse(await js(`return JSON.stringify([...document.querySelectorAll('.pads button')].filter(x=>!x.hidden).map(x=>({id:x.id,x:x.offsetLeft+x.offsetWidth/2,y:x.offsetTop+x.offsetHeight/2,r:x.offsetWidth/2})))`)) as { id: string; x: number; y: number; r: number }[];
    if (pads.length !== 3) errors.push(`botones: ${pads.length}`);
    pads.forEach((p, i) => pads.slice(i + 1).forEach((q) => { if (Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r - 1) errors.push(`${p.id} pisa ${q.id}`); }));
    console.log(JSON.stringify({ jugadores: seen.size, errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'copas') {
    // Europa League y Mundial de Clubes: tabla, semana y partido jugado desde el menú.
    await click('create'); await click('start');
    const until = (cond: string) => js(`const g=ballszn.game; const st=g.state; for(let i=0;i<900;i++){ st.player.injury=null; st.player.discipline.suspended=0; st.pendingDecision=null; st.story.moments=[]; st.clubs.find(c=>c.id===st.player.clubId).ovr=97; if(st.phase==='semana'&&(${cond})) break; if(st.phase==='semana') g.simulate(); else if(st.phase==='mercado'&&st.mustSign) g.accept(st.offers.find(o=>!o.vetoed).id); else g.next(); } ballszn.render(); return st.phase`);
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:6,clubId:'sevilla',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); for(const k in g.state.player.attributes) g.state.player.attributes[k]=92; return 1`);
    for (const [kind, name] of [['E', 'europa'], ['W', 'mundial']] as const) {
      await until(`st.season.slots[st.season.cursor].kind==='${kind}'${kind === 'W' ? '&&st.season.slots[st.season.cursor].round===2' : ''}`);
      await wait(400); await shot(`c-${name}-semana`); await click('tab', 'tabla'); await wait(400); await shot(`c-${name}-tabla`);
      await click('tab', 'semana'); await click('play'); await kick(); await wait(2500); await shot(`c-${name}-partido`);
      const id = await js(`return ballszn.game.match?.competitionId`);
      if (!(kind === 'E' ? ['europa', 'uel', 'uecl'] : ['clubes']).includes(id)) errors.push(`${name}: partido de ${id}`);
      await js(`const m=ballszn.game.match; m.teams.local.goals=9; m.phase='final'; return 1`); await wait(500); await click('settle'); await wait(400); await shot(`c-${name}-informe`);
    }
    console.log(JSON.stringify({ copa: await js(`return ballszn.game.state.lastReport.competitionId`), errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'historia') {
    // De qué va el partido, lo que preparas y cómo se nota: semana, alineaciones, campo e informe, en PC y en el celular tumbado.
    for (const size of ['pc', 'cel'] as const) {
      if (size === 'cel') await send('Emulation.setDeviceMetricsOverride', { width: 800, height: 360, deviceScaleFactor: 2, mobile: true });
      await js(`const g=ballszn.game; ballszn.live()?.unmount(); g.match=null; g.start({name:'Leo Prueba',nationId:'es',archetype:'EXT',position:'ED',jersey:9,seed:5,clubId:'betis',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}});
        const s=g.state; s.story.moments=[]; s.pendingDecision=null; s.player.energy=95; for (const k in s.player.attributes) s.player.attributes[k]=86; s.player.squadStatus='titular'; g.keep(); ballszn.render(); return 1`);
      if (size === 'pc') await click('resume'); else await js(`ballszn.render(); return 1`);
      await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await wait(400); await shot(`${size}-1-semana`);
      const over = await js(`const p=[...document.querySelectorAll('.switch button')].flatMap(b=>{const e=b.querySelector('em'); if(!e) return []; const r=document.createRange(); r.selectNodeContents(b.firstChild); const t=r.getBoundingClientRect(), c=e.getBoundingClientRect(); return c.left<t.right-0.5||c.right>b.getBoundingClientRect().right?[b.textContent]:[]}); return p`);
      if (over.length) errors.push(`${size}: el aviso tapa ${over}`);
      for (const [plan, act] of [['entrena', 'fisico'], ['gente', 'vestuario']] as const) {
        await click('plan', plan); await js(`document.querySelector('.plans').scrollIntoView({block:'center'}); return 1`); await wait(300); await shot(`${size}-2-${plan}`);
        await js(`const g=ballszn.game; ${act === 'fisico' ? `g.weekAction({type:'entrenar',focus:'fisico'})` : `g.weekAction({type:'vestuario'})`}; ballszn.render(); return 1`);
      }
      await js(`document.querySelector('.plans').scrollIntoView({block:'center'}); return 1`); await wait(300); await shot(`${size}-3-preparado`);
      if (await js(`return ballszn.game.state.plot.prep.join()`) !== 'fisico,vestuario') errors.push(`${size}: la preparación no quedó apuntada`);
      await js(`scrollTo(0,0); return 1`); await click('play'); await wait(500); await shot(`${size}-4-alineaciones`); await kick(); await wait(900);
      await js(`const m=ballszn.game.match; m.plot.twist={id:'portero-tocado',minute:60,who:'Unai Simón'}; for(let i=0;i<60&&!document.querySelector('#banner.on');i++) await new Promise(r=>setTimeout(r,50)); return 1`); await wait(350); await shot(`${size}-5-giro`); await wait(2500);
      await js(`const m=ballszn.game.match; Object.assign(m.flow,{chain:['regate','pared'],left:7,total:m.flow.total+2,last:'pared'}); return 1`); await wait(350); await shot(`${size}-6-pared`);
      await js(`ballszn.live().finishNow(); return 1`); await wait(300);
      await click('settle'); await js(`ballszn.game.state.pendingDecision=null; ballszn.render(); return 1`); await wait(500); await shot(`${size}-7-informe`);
      if (!await js(`return !!ballszn.game.state.lastReport.plot`)) errors.push(`${size}: el informe no cuenta la historia`);
    }
    console.log(JSON.stringify({ errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'portada') {
    // La película de la portada, en sus momentos clave, y en un teléfono.
    // Se adelanta el reloj de la animación a cada momento, porque una captura tarda más que la escena.
    await send('Page.reload'); await wait(700); await shot('p-logo');
    await js(`window.__raf=requestAnimationFrame.bind(window); window.requestAnimationFrame=f=>__raf(()=>f(window.__t)); window.__t=0`);
    for (const [s, name] of [[2.6, 'barrio'], [4.35, 'tunel'], [6.4, 'regate'], [8.35, 'tiro'], [10.2, 'gol']] as const) { await js(`window.__t=${s * 1000 + 60}`); await wait(300); await shot(`p-${name}`); }
    await js('window.requestAnimationFrame=window.__raf');
    const ms = await js(`let n=0; const a=performance.now(); await new Promise(r=>{const f=()=>{n++; performance.now()-a<1500?requestAnimationFrame(f):r()}; f();}); return 1500/n`);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await wait(900); await shot('p-vertical');
    await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true }); await wait(600); await shot('p-apaisado');
    console.log(JSON.stringify({ msPorFotograma: Math.round(ms), errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'nuevo') {
    // Dificultad, estilos, gestos, música, memoria, récords, herencia y celular.
    await click('create'); await click('start'); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await wait(300); await shot('n01-semana');
    const volume = await js(`const c=ballszn.sound.context(); const a=c.createAnalyser(); ballszn.music.bus.connect(a); await new Promise(r=>setTimeout(r,2500)); const d=new Float32Array(2048); let top=0; for(let i=0;i<10;i++){a.getFloatTimeDomainData(d); for(const x of d) top=Math.max(top,Math.abs(x)); await new Promise(r=>setTimeout(r,90));} return top`);
    if (!(volume > 0.02 && volume < 0.95)) errors.push(`Música fuera de nivel: ${volume}`);
    await click('tab', 'jugadas'); await js(`document.querySelector('.dances').scrollIntoView({block:'center'}); return 1`); await click('celebrate', 'salto'); await wait(350); await shot('n02-festejos'); await wait(700); await shot('n03-festejos');
    await click('tab', 'ajustes'); await click('difficulty', 'leyenda'); await shot('n04-ajustes'); for (const k of ['flechas', 'wasd']) { await click('keys', k); await js(`document.querySelector('.keymap').scrollIntoView({block:'center'}); return 1`); await shot(`n05-${k}`); }
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:6,clubId:'betis',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); const st=g.state; st.story.moments=[]; for(const k in st.player.attributes) st.player.attributes[k]=90; st.player.squadStatus='estrella'; st.player.celebration='rodillas'; ballszn.start(); return 1`);
    await wait(1500);
    if (await js(`return !!ballszn.music.timer`)) errors.push('La música sigue en el partido');
    await kick();
    const until = (cond: string) => js(`const m=ballszn.game.match; for(let k=0;k<60000&&!(${cond})&&m.phase!=='final';k++){ ballszn.live().step(); } return m.phase`);
    for (const [name, cond] of [['parada', `m.events.at(-1)?.type==='parada'`], ['falta', `m.events.at(-1)?.type==='falta'`], ['gol', `m.phase==='gol'`]] as const) { await until(cond); await wait(name === 'gol' ? 900 : 160); await shot(`n05-${name}`); await js(`ballszn.game.match.events.push({type:'x',minute:0,side:'local',playerId:null}); return 1`).catch(() => 0); }
    await js(`ballszn.live().finishNow(); return 1`); await wait(300); await js(`document.querySelector('[data-cmd=pens],[data-cmd=settle]').click(); return 1`); if (await js(`return !!ballszn.game.shootout`)) { await click('pens-skip'); await wait(300); await click('settle'); }
    // Memoria: una promesa rota, el amigo y el mentor.
    await js(`const st=ballszn.game.state; st.story.moments=[]; st.phase='semana'; const q=st.clubs.find(c=>c.id==='betis').squad[4]; st.memory={...st.memory, pledge:{to:'prensa',who:'Radio Grada',kind:'goles',need:2,done:1,left:3,clubId:'betis'}, friend:{id:q.id,name:q.name,look:{skin:3,hair:2,hairColor:0},clubId:'betis',bond:60,faced:0}, mentor:{name:'Diego Simeone',clubId:'atletico'}}; st.pendingDecision={eventId:'promesa-rota-prensa',who:'Radio Grada',vars:{deed:'2 goles en 5 partidos'}}; ballszn.render(); return 1`); await wait(400); await shot('n06-eco'); await click('decide', '0'); await wait(300); await shot('n07-gente');
    // Museo con historia y retiro con herencia.
    await js(`const st=ballszn.game.state; const line=(g,a,n)=>({appearances:n,minutes:n*90,goals:g,assists:a,cleanSheets:2,yellowCards:1,redCards:0,averageRating:7.6}); st.history=[]; for(let y=2027;y<2037;y++) st.history.push({year:y,clubId:y<2030?'betis':'barca',loan:false,from:{year:y,week:32},to:{year:y+1,week:22},stats:line(34,9,29),ovrAtEnd:80+y-2027}); st.honours=[2031,2032,2034].map(year=>({type:'liga',competitionId:'laliga',clubId:'barca',year})).concat([{type:'balon-de-oro',competitionId:null,clubId:'barca',year:2034}]); st.player.career=line(340,90,290); st.date.year=2037; st.player.peakOvr=91; ballszn.game.honour(); st.story.moments=st.story.moments.filter(m=>m.type==='estatua'||m.type==='record'); ballszn.render(); return 1`); await wait(700); await shot('n08-escena'); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await click('tab', 'historial'); await wait(400); await shot('n09-museo'); await js(`window.scrollTo(0,900); return 1`); await wait(200); await shot('n10-museo'); await js(`window.scrollTo(0,9999); return 1`); await wait(200); await shot('n11-logros');
    await js(`const st=ballszn.game.state; st.player.birth.year=2001; st.phase='mercado'; ballszn.game.retire(); ballszn.game.skipFarewell(); ballszn.render(); return 1`); await js(`window.scrollTo(0,9999); return 1`); await wait(300); await shot('n12-retiro'); await click('heir', 'hija'); await wait(400); await shot('n13-heredera'); await click('start'); await wait(600); await shot('n14-bienvenida'); await click('moment'); await wait(400); await shot('n15-sombra');
    if (await js(`return ballszn.game.state.lineage.ancestors.length`) !== 1) errors.push('No hereda');
    console.log(JSON.stringify({ volumen: volume, errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'ritmo') {
    // Lo que tarda en dibujarse un fotograma con los 22 en el plano, en tamaño de celular.
    await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true }); await send('Page.reload'); await wait(1000); await click('quick'); await click('quick-play'); await kick(); await wait(1500);
    const ms = await js(`const l=ballszn.live(), s=l.scene, m=ballszn.game.match, c=document.querySelector('canvas'), x=c.getContext('2d'); cancelAnimationFrame(0); m.players.forEach((p,i)=>{p.pos={x:(i%11)*4-20,y:(i>10?6:-6)+(i%3)*3};p.vel={x:5,y:1}}); m.ball.x=0; m.ball.y=0; const out=[]; for(let r=0;r<7;r++){const t=performance.now(); for(let i=0;i<60;i++){s.draw(m,l.visuals,1/60);} x.getImageData(0,0,1,1); out.push((performance.now()-t)/60);} return out.sort((a,b)=>a-b)[3].toFixed(2)`);
    await wait(100); await shot('r-campo'); console.log('ms por fotograma', ms); throw null;
  }
  if (process.argv[3] === 'wifi') {
    // Dos teléfonos en una página: dos copias del juego unidas por una red de mentira con retraso.
    const { createServer } = await import('node:http');
    const server = createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(q.url === '/juego' ? readFileSync(resolve('jugable/index.html')) : '<body style="margin:0;background:#444"><iframe src="/juego" style="width:800px;height:360px;border:0;display:block;margin-bottom:8px"></iframe><iframe src="/juego" style="width:800px;height:360px;border:0;display:block"></iframe></body>'); }).listen(0, '127.0.0.1');
    await new Promise((r) => server.once('listening', r));
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (top !== self) { const other=()=>top.frames[0]===self?top.frames[1]:top.frames[0]; const tell=(w,k,t)=>{ if(top.fast&&performance.now()>(w.netAt||0)){ queueMicrotask(()=>w.ballsznNet&&w.ballsznNet(k,t)); return; } const at=w.netAt=Math.max((w.netAt||0)+0.01, performance.now()+12+Math.random()*30); setTimeout(()=>w.ballsznNet&&w.ballsznNet(k,t), at-performance.now()); };
      window.BallSZNApp={save(){},wide(){},netHost(n){window.hosting=n;tell(window,'direccion','192.168.1.37')},netSearch(){ if(other().hosting) tell(window,'partida','192.168.1.37|'+other().hosting)},netJoin(){tell(window,'unidos','');tell(other(),'unidos','')},netSend(t){tell(other(),'texto',t)},netClose(){ if(window.shut) return; tell(other(),'cortado','') }}; }` });
    await send('Emulation.setDeviceMetricsOverride', { width: 800, height: 728, deviceScaleFactor: 1, mobile: false }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Page.navigate', { url: `http://127.0.0.1:${(server.address() as { port: number }).port}/` }); await wait(2000);
    const tap = (i: number, cmd: string) => js(`const b=frames[${i}].document.querySelector('[data-cmd="${cmd}"]'); if(!b||b.disabled) throw new Error('Celular ${i}: falta ${cmd}'); b.click(); return 1`);
    await js(`for(const i of [0,1]) frames[i].ballszn.sound.muted=true; return 1`);
    for (const i of [0, 1]) { await tap(i, 'quick'); await tap(i, 'room'); await js(`frames[${i}].ballszn.room.name='${i ? 'Ana' : 'Leo'}'; frames[${i}].ballszn.game.halfSeconds=30; return 1`); }
    await wait(200); await shot('w-1-inicio'); await tap(0, 'room-create'); await wait(200); await tap(1, 'room-search'); await wait(300); await shot('w-2-buscar'); await tap(1, 'room-join'); await wait(500);
    await js(`const d=frames[1].document.getElementById('r-club'); d.value='barca'; d.dispatchEvent(new Event('change',{bubbles:true})); return 1`); await wait(250); await shot('w-3-sala');
    if (await js(`return !!frames[1].document.querySelector('[data-cmd="room-play"]')`)) errors.push('el invitado puede dar el saque');
    await tap(0, 'room-play'); await wait(500); await shot('w-4-alineaciones');
    await tap(0, 'kickoff'); await wait(1200); await shot('w-5-espera'); await tap(1, 'kickoff'); await wait(1500);
    const both = (e: string) => js(`return [0,1].map(i=>{const w=frames[i], b=w.ballszn, m=b.game.match; return ${e}})`);
    const press = (i: number, x: number, y: number) => js(`frames[${i}].ballszn.controls.touchMove={x:${x},y:${y}}; return 1`);
    // Que nadie se quede quieto: cada uno mueve a su jugador y tira a veces.
    for (let n = 0; n < 24; n++) {
      await press(0, 0.9, n % 3 - 1); await press(1, -0.9, 1 - n % 3);
      for (const i of [0, 1]) await js(`const c=frames[${i}].ballszn.controls; c.press('${n % 3 ? 'pass' : 'shoot'}',true); setTimeout(()=>c.press('${n % 3 ? 'pass' : 'shoot'}',false),220); return 1`);
      await wait(400); if (n === 4) await shot('w-6-partido');
    }
    const ritmo = await js(`const m=()=>frames[0].ballszn.game.match.tick; const t=performance.now(), a=m(); await new Promise(r=>setTimeout(r,2000)); return Math.round((m()-a)/(performance.now()-t)*1000)`);
    const state = await both(`({tick:m.tick,fase:m.phase,a:m.players.find(p=>p.id===m.controlledPlayerId)?.side,b:m.players.find(p=>p.id===m.secondPlayerId)?.side,sync:b.live().sync.repairs,quien:w.document.getElementById('h-who').textContent,m:[m.controlledPlayerId,m.secondPlayerId].map(id=>m.players.find(p=>p.id===id)?.name)})`);
    if (state[0].tick < 300) errors.push('casi no avanza: ' + state[0].tick); if (Math.abs(state[0].tick - state[1].tick) > 12) errors.push(`van desacompasados: ${state[0].tick} y ${state[1].tick}`); if (state[1].sync) errors.push('hubo que corregir ' + state[1].sync);
    // En pausa uno, espera el otro; al seguir, siguen los dos.
    // Si justo hay una repetición o una escena, se espera a que acabe: ahí no se puede pausar.
    for (let i = 0; i < 40; i++) { await tap(0, 'pause'); if (await js(`return !!frames[0].document.querySelector('[data-cmd="resume-match"]')`)) break; await wait(500); }
    await wait(1300); const p1 = await both('m.tick'); await shot('w-7-pausa'); await wait(500); const p2 = await both('m.tick'); if (p1[1] !== p2[1]) errors.push('el otro no espera en la pausa');
    await tap(0, 'resume-match'); await wait(700); if ((await both('m.tick'))[1] <= p2[1]) errors.push('no sigue tras la pausa');
    // Al final, tanda si hay empate, y otra vez a la sala.
    const rush = (end: string) => js(`top.fast=true; const t0=performance.now(); let n=0; while(performance.now()-t0<25000){ if([0,1].every(i=>frames[i].document.querySelector('${end}'))) break; n++;
      for(const i of [0,1]) { const b=frames[i].ballszn, l=b.live(); if(l.cinema?.on) l.skipFilm(); if(l.replay>=0) l.replay=9999; b.controls.press('shoot', n%60<30); for(let k=0;k<40&&l.sync.ready&&!l.ended&&(b.game.shootout||b.game.match.phase!=='final');k++) l.step(); }
      await new Promise(r=>setTimeout(r,0)); } top.fast=false; return n`);
    await rush('#overlay [data-cmd=settle],#overlay [data-cmd=pens]');
    const score = await both(`[m.teams.local.goals,m.teams.visitante.goals,m.phase].join()`); if (score[0] !== score[1]) errors.push('marcadores distintos: ' + score.join(' / ')); await shot('w-8-final');
    if (await js(`return !!frames[0].document.querySelector('#overlay [data-cmd=pens]')`)) {
      for (const i of [0, 1]) await tap(i, 'pens'); await wait(800); await shot('w-9-tanda');
      await rush('#overlay [data-cmd=settle]');
      const won = await js(`return [0,1].map(i=>frames[i].ballszn.game.shootout.winner)`); if (!won[0] || won[0] !== won[1]) errors.push('la tanda acaba distinta: ' + won);
    }
    for (const i of [0, 1]) await tap(i, 'settle'); await wait(300); await shot('w-10-otra');
    if (!await js(`return !!frames[0].document.querySelector('[data-cmd="room-play"]:not(:disabled)')`)) errors.push('no se puede jugar otra');
    await tap(0, 'room-play'); await wait(400); for (const i of [0, 1]) await tap(i, 'kickoff'); await wait(1500); if ((await both('m.tick')).some((t: number) => t < 5)) errors.push('la segunda no arranca');
    await tap(1, 'pause'); await tap(1, 'room-leave'); await wait(400); await shot('w-11-corte'); if (!await js(`return /cortó/.test(frames[0].document.body.textContent)&&!frames[0].ballszn.live()`)) errors.push('no avisa del corte');
    console.log(JSON.stringify({ pasosPorSegundo: ritmo, estado: state, marcador: score[0], errores: errors })); server.close(); throw null;
  }
  if (process.argv[3] === 'fotos') {
    // Ejemplos en horizontal: periódico con noticias de otros y promesa en espera por lesión.
    await send('Emulation.setDeviceMetricsOverride', { width: 800, height: 360, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Page.reload'); await wait(1200);
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:6,clubId:'betis',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; return 1`); await send('Page.reload'); await wait(1200); await click('resume');
    for (let i = 0; i < 12 && !await js(`const s=ballszn.game.state; return s.phase==='informe'&&!s.pendingDecision&&s.lastReport.press&&s.story.world?.length>=2`); i++) { await js(`const g=ballszn.game, s=g.state; s.story.moments=[]; s.pendingDecision=null; if(s.phase==='informe') g.next(); s.story.moments=[]; if(s.phase==='semana') g.simulate(); s.pendingDecision=null; s.story.moments=[]; ballszn.render(); return 1`); }
    await js(`const p=document.querySelector('.dealpaper'); if(!p.querySelector('.briefs section')) throw new Error('Sin noticias de otros'); p.scrollIntoView({block:'center'}); return 1`); await wait(2200); await shot('x-periodico');
    await js(`const s=ballszn.game.state; s.pendingDecision={eventId:'promesa-lesion-prensa',who:'Radio Grada',vars:{}}; ballszn.render(); return 1`); await wait(300); await js(`document.querySelector('[data-cmd=decide]').scrollIntoView({block:'end'}); return 1`); await wait(700); await shot('x-lesion');
    if (await js(`return document.scrollingElement.scrollWidth-innerWidth`) > 1) errors.push('se sale a lo ancho');
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'album') {
    // Cuatro fotos de cada cosa: jugadas de verdad, rebobinadas al momento que interesa.
    await send('Emulation.setDeviceMetricsOverride', { width: 800, height: 360, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Page.reload'); await wait(1200);
    await js(`window.film=(m)=>JSON.stringify(m); window.put=(t,dx,dy,view)=>{ const l=ballszn.live(); l.paused=true; l.replay=-1; l.frames=[]; l.dark=0; l.cinema.queue=[]; ballszn.game.loadMatch(t); const b=ballszn.game.match.ball, c=l.scene.camera; c.focus={x:b.x+dx,y:b.y+dy,view}; l.direct=()=>{ c.focus={x:b.x+dx,y:b.y+dy,view}; Object.assign(c,{x:b.x+dx,y:b.y+dy,zoom:c.width/view}); }; document.getElementById('banner').className=''; document.getElementById('toast').className=''; }; return 1`);
    const play = async (name: string, marks: number[], view: number) => { for (const [i, t] of marks.entries()) { await js(`put(window.tape[Math.max(0,Math.min(window.tape.length-1,${t}))],0,0,${view}); return 1`); await wait(260); await shot(`${name}-${i + 1}`); } };
    const begin = async (kind: string) => { await js(`localStorage.clear(); return 1`); await send('Page.reload'); await wait(1200); if (kind === 'quick') { await click('quick'); await click('quick-play'); } else { await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:6,clubId:'betis',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); g.state.story.moments=[]; g.state.player.squadStatus='titular'; return 1`); await send('Page.reload'); await wait(1200); await click('resume'); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await click('play'); } await kick(); await wait(500);
      await js(`window.put=(t,dx,dy,view)=>{ const l=ballszn.live(), c=l.scene.camera; l.paused=true; l.replay=-1; l.frames=[]; l.news=[]; l.call=null; l.dark=0; ballszn.game.loadMatch(t); setTimeout(()=>{l.scene.flash=0},60); const b=ballszn.game.match.ball; const fix=()=>{ c.focus={x:b.x,y:b.y,view}; Object.assign(c,{x:b.x,y:b.y,zoom:c.width/view}); l.dark=0; }; l.direct=fix; fix(); document.getElementById('banner').className=''; document.getElementById('toast').className=''; }; ballszn.live().paused=true; return 1`); };
    const idle = `{move:{x:0,y:0},sprint:false,shield:false,command:null}`;
    if (process.argv[4] !== 'menus') {
    // Robo de un defensa tuyo cerca del área y gol de un compañero.
    await begin('career');
    const found = await js(`const g=ballszn.game; const base=JSON.stringify(g.match); const out={}; for(let s=1;s<14&&(!out.robo||!out.gol);s++){ const m0=JSON.parse(base); m0.seed+=s*977; g.loadMatch(JSON.stringify(m0)); const tape=[]; let last=null, seen=0;
      for(let i=0;i<30000&&g.match.phase!=='final';i++){ const m=g.match; const me=m.players.find(p=>p.id===m.userId); g.tick({...${idle},move:{x:Math.sin(s*2+i/400),y:Math.cos(s*3+i/300)}}); const n=g.match; tape.push(i%3?null:JSON.stringify(n)); if(tape.length>420) tape[tape.length-421]=null; const o=n.players.find(p=>p.id===n.ballOwnerId); const mine=(me??n.players[0]).side, dir=mine==='local'?1:-1;
        if(!out.robo&&o&&last&&last!==mine&&o.side===mine&&['DFC','LI','LD'].includes(o.position)&&n.ball.x*dir<-14&&n.phase==='en-juego') out.wait={i,who:o.name};
        if(out.wait&&i===out.wait.i+36){ out.robo=tape.slice(-200).filter(Boolean); delete out.wait; }
        if(o) last=o.side; for(const e of n.events.slice(seen)) if(e.type==='gol'&&e.side===mine&&e.playerId!==n.userId&&!out.gol) out.goal={i,who:e.playerId}; seen=n.events.length; if(out.goal&&i===out.goal.i+30){ out.gol=tape.slice(-330).filter(Boolean); out.quien=n.players.find(p=>p.id===out.goal.who)?.name; delete out.goal; } if(out.robo&&out.gol) break; } }
      window.robo=out.robo; window.golazo=out.gol; return [out.robo?.length,out.gol?.length,out.quien]`);
    console.log('jugadas', JSON.stringify(found));
    await js(`window.tape=window.robo; return 1`); await play('01-defensas', [22, 38, 50, 65], 34);
    await js(`window.tape=window.golazo; return 1`); await play('02-companeros', [28, 72, 88, 103], 40);
    // Regate y balón largo con la orden que manda el dedo.
    await begin('quick');
    const own = await js(`const g=ballszn.game, base=JSON.stringify(g.match); const pass={...${idle}}; const out={}; for(let s=1;s<30&&(!out.regate||!out.largo);s++){ const m0=JSON.parse(base); m0.seed+=s*331; g.loadMatch(JSON.stringify(m0)); for(let i=0;i<4000;i++){ const m=g.match, me=m.players.find(p=>p.id===m.controlledPlayerId); const has=me&&m.ballOwnerId===me.id&&m.phase==='en-juego'&&me.position!=='POR'&&!m.forcedKick&&i>200;
        const near=has&&m.players.some(p=>p.side!==me.side&&Math.hypot(p.pos.x-me.pos.x,p.pos.y-me.pos.y)<2.4&&p.pos.x>me.pos.x);
        const go=(command,steps,x)=>{ const tape=[]; for(let k=0;k<steps;k++){ g.tick({move:{x,y:0},sprint:false,shield:false,command:k===4?command:null}); if(k%2===0) tape.push(JSON.stringify(g.match)); } return tape; };
        if(near&&!out.regate){ const t=go({type:'regate',long:false},60,1); const act=t.map(x=>{const q=JSON.parse(x);return q.players.find(p=>p.id===me.id).action}); const at=act.indexOf('regate'); const z=JSON.parse(t.at(-1)); if(at>=0&&z.ballOwnerId===me.id) out.regate=t.slice(Math.max(0,at-2)); break; }
        if(has&&!near&&!out.largo&&Math.abs(me.pos.x)<22){ const t=go({type:'elevado',power:0.8},220,1); const top=Math.max(...t.map(x=>JSON.parse(x).ball.z)); window.tops=(window.tops||[]).concat(top.toFixed(1)); if(top>2) out.largo=t; else continue; }
        g.tick({move:{x:has?1:Math.sin(s+i/200),y:has?0:Math.cos(s*2+i/300)},sprint:has,shield:false,press:!has,command:null}); } }
      window.regate=out.regate; window.largo=out.largo; return [out.regate?.length,out.largo?.length,(window.tops||[]).slice(0,8)]`);
    console.log('dedo', JSON.stringify(own));
    await js(`window.tape=window.regate; return 1`); await play('04-regate', [1, 7, 13, 22], 17);
    await js(`window.tape=window.largo; return 1`); await play('05-largo', [2, 24, 55, 105], 58);
    // Cuatro planos cortos de los muñecos: con balón, portero, celebrando y desde atrás.
    await js(`window.tape=window.largo.slice(0,1); const m=JSON.parse(window.tape[0]); const sets=[]; const mk=(f)=>{const q=JSON.parse(window.tape[0]); q.ballOwnerId=null; f(q); sets.push(JSON.stringify(q));}; const line=(q,list,act,face)=>list.forEach((p,i)=>{p.pos={x:(i-(list.length-1)/2)*2.3-1.2,y:1.9}; p.vel={x:0,y:0}; p.facing=face(i); p.action=act; p.actionLock=1;}); const clear=(q,keep)=>{q.players.forEach(p=>{if(!keep.includes(p)) p.pos={x:45,y:30}}); q.ball={...q.ball,x:0,y:1.4,z:0,vx:0,vy:0,vz:0};};
      mk(q=>{const l=q.players.filter(p=>p.side==='local').slice(1,6); clear(q,l); line(q,l,'libre',i=>i%2?0.5:2.6);}); mk(q=>{const l=[q.players.find(p=>p.position==='POR'&&p.side==='local'),...q.players.filter(p=>p.side==='visitante').slice(1,5)]; clear(q,l); line(q,l,'libre',i=>0.6);}); mk(q=>{const l=q.players.filter(p=>p.side==='visitante').slice(6,11); clear(q,l); line(q,l,'celebra',()=>0.5);}); mk(q=>{const l=q.players.filter(p=>p.side==='local').slice(6,11); clear(q,l); line(q,l,'libre',i=>-1.4);}); window.tape=sets; return 1`); await play('06-munecos', [0, 1, 2, 3], 15);
    }
    if (process.argv[4] !== 'campo') {
    // Periódicos de cuatro fechas distintas, promesa y lesión.
    await begin('career'); await js(`document.querySelector('.match')&&0; const l=ballszn.live(); l.finishNow(); return 1`); await wait(300); await js(`document.querySelector('[data-cmd=settle],[data-cmd=pens]').click(); return 1`); await wait(300);
    for (let n = 1; n <= 4; n++) {
      for (let i = 0; i < 25; i++) if (await js(`const g=ballszn.game, s=g.state; s.story.moments=[]; s.pendingDecision=null; if(s.phase==='informe') g.next(); s.story.moments=[]; s.pendingDecision=null; if(s.phase==='semana') g.simulate(); s.pendingDecision=null; s.story.moments=[]; const w=(s.story.world??[]).slice(0,2).map(x=>x.id).join(); if(s.phase!=='informe'||!w||(window.had??=[]).includes(w)||!s.lastReport.press) return 0; window.had.push(w); ballszn.render(); return 1`)) break;
      await js(`document.querySelector('.dealpaper').scrollIntoView({block:'center'}); return 1`); await wait(2000); await shot(`08-periodico-${n}`);
    }
    await js(`const g=ballszn.game, s=g.state; s.pendingDecision=null; s.phase='semana'; s.memory={turn:3,queue:[],friend:null,mentor:null,exits:[],kept:0,broken:0,diary:[],pledge:{to:'prensa',who:'Radio Grada',kind:'goles',need:2,done:1,left:4,clubId:s.player.clubId}}; s.player.injury=null; ballszn.render(); window.scrollTo(0,0); return 1`); await wait(300); await js(`document.querySelector('.goal.pledge').scrollIntoView({block:'center'}); return 1`); await wait(700); await shot('09-lesion-1');
    await js(`const s=ballszn.game.state; s.player.injury={type:'muscular',severity:'moderada',cause:'partido',matchdaysLeft:4}; s.phase='informe'; s.memory.pledge.hurt=true; s.pendingDecision={eventId:'promesa-lesion-prensa',who:'Radio Grada',vars:{}}; ballszn.render(); return 1`); await wait(1100); await shot('09-lesion-2');
    await click('decide', '0'); await js(`const s=ballszn.game.state; s.pendingDecision=null; s.phase='semana'; s.story.moments=[]; ballszn.render(); return 1`); await wait(300); await js(`document.querySelector('.goal.pledge').scrollIntoView({block:'center'}); return 1`); await wait(700); await shot('09-lesion-3');
    await js(`const s=ballszn.game.state; s.player.injury=null; s.memory.pledge=null; s.phase='informe'; s.pendingDecision={eventId:'promesa-cumplida-prensa',who:'Radio Grada',vars:{deed:'2 goles en 5 partidos'}}; ballszn.render(); return 1`); await wait(1100); await shot('09-lesion-4');
    // Descansar: entrar, acertar, y la energía de después.
    await js(`const s=ballszn.game.state; s.pendingDecision=null; s.phase='semana'; s.season.actionsLeft=2; s.player.energy=40; ballszn.render(); return 1`); await wait(300); await js(`document.querySelector('[data-cmd=act][data-arg=descansar]').scrollIntoView({block:'center'}); return 1`); await wait(600); await shot('03-descansar-1');
    await click('act', 'descansar'); await wait(900); await shot('03-descansar-2'); for (const t of [820, 2150, 1650]) { await wait(t); await js(`const r=document.querySelector('.rest'); r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:300,clientY:200})); return 1`); if (t === 820) { await wait(140); await shot('03-descansar-3'); await wait(-0); } } await wait(1700); await js(`window.scrollTo(0,0); return 1`); await wait(300); await shot('03-descansar-4');
    }
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'duo') {
    // Dos personas con los dedos en el mismo celular: cada mitad mueve a su equipo, a la vez.
    await send('Emulation.setDeviceMetricsOverride', { width: 800, height: 360, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Page.reload'); await wait(1200); await click('quick'); await click('quick-players', '2'); await wait(300); await shot('d-menu'); await click('quick-play'); await kick(); await wait(1200);
    const finger = (type: string, points: { x: number; y: number; id: number }[]) => send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const at = async (id: string) => JSON.parse(await js(`const r=document.getElementById('${id}').getBoundingClientRect(); return JSON.stringify({x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,l:r.left,r:r.right})`)) as { x: number; y: number; w: number; l: number; r: number };
    for (const id of ['pad-pass', 'pad-shoot', 'pad-cross', 'pad-pass2', 'pad-shoot2']) { const b = await at(id); if (b.w < 44 || b.l < (id.endsWith('2') ? 400 : 0) || b.r > (id.endsWith('2') ? 800 : 401)) errors.push(`${id} fuera de su mitad`); }
    await js(`const m=ballszn.game.match; for(let i=0;i<3000&&m.phase!=='en-juego';i++) ballszn.live().step(); return 1`);
    const [s1, s2, b1, b2] = [await at('stick-zone'), await at('stick-zone2'), await at('pad-pass'), await at('pad-shoot2')];
    const down = [{ x: s1.x, y: 250, id: 1 }, { x: s2.x, y: 250, id: 2 }];
    await finger('touchStart', down); const pulled = [{ x: s1.x + 45, y: 250, id: 1 }, { x: s2.x, y: 295, id: 2 }]; await finger('touchMove', pulled); await wait(120);
    const read = JSON.parse(await js(`const l=ballszn.live(); return JSON.stringify([l.controls.touchMove,l.rival.touchMove])`));
    if (!(read[0].x > 0.6 && Math.abs(read[0].y) < 0.2)) errors.push('la palanca 1 no va'); if (!(read[1].y > 0.6 && Math.abs(read[1].x) < 0.2)) errors.push('la palanca 2 no va');
    await finger('touchStart', [...pulled, { x: b1.x, y: b1.y, id: 3 }, { x: b2.x, y: b2.y, id: 4 }]); await wait(90);
    const held = JSON.parse(await js(`const l=ballszn.live(); return JSON.stringify([[...l.controls.touch],[...l.rival.touch]])`));
    if (!held[0].includes('pass') || held[0].includes('shoot')) errors.push('botón 1: ' + held[0]); if (!held[1].includes('shoot') || held[1].includes('pass')) errors.push('botón 2: ' + held[1]);
    await shot('d-partido'); await finger('touchEnd', []); await wait(900); await shot('d-partido-2');
    const both = JSON.parse(await js(`const m=ballszn.game.match; const f=(i)=>m.players.find(p=>p.id===i)?.side; return JSON.stringify([f(m.controlledPlayerId),f(m.secondPlayerId)])`)); if (both[0] !== 'local' || both[1] !== 'visitante') errors.push('no lleva cada uno a su equipo: ' + both);
    await js(`const m=ballszn.game.match; m.players.forEach(p=>{p.goals=0}); m.teams.local.goals=m.teams.visitante.goals=0; return 1`);
    // Con mando, la pantalla entera es del primero.
    await click('pause'); await wait(200); await shot('d-pausa');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `navigator.getGamepads=()=>[{connected:true,buttons:[],axes:[0,0,0,0]}]` });
    await send('Page.reload'); await wait(1200); await click('quick'); await click('quick-players', '2'); await click('quick-play'); await kick(); await wait(500);
    if (await js(`return !!document.querySelector('.duo')||!document.getElementById('stick-zone')`)) errors.push('con mando no deja la pantalla entera');
    await shot('d-mando'); // En vertical, todo el juego pide girar el teléfono.
    await send('Emulation.setDeviceMetricsOverride', { width: 384, height: 780, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } }); await send('Page.reload'); await wait(1200); await shot('d-girar');
    if (await js(`return getComputedStyle(document.body,'::after').position`) !== 'fixed') errors.push('en vertical no pide girar');
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'titulos') {
    // La celebración de cada título en horizontal, y una en la PC.
    await send('Emulation.setDeviceMetricsOverride', { width: 800, height: 360, deviceScaleFactor: 1, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } });
    await click('create'); await click('start');
    for (const [comp, club] of [['juvenil', 'barrio-norte'], ['copa', 'barrio-norte'], ['laliga', 'betis'], ['segunda', 'zaragoza'], ['copa', 'betis'], ['europa', 'barca'], ['uel', 'betis'], ['uecl', 'betis'], ['clubes', 'rmadrid'], ['mundial', 'nat-es'], ['continental', 'nat-es'], ['premier', 'liverpool']] as const) {
      const wide = comp === 'premier';
      if (wide) await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
      await js(`const g=ballszn.game, st=g.state; st.pendingDecision=null; if(st.phase==='informe') st.phase='semana'; st.season.fixtures=st.season.fixtures.filter(f=>f.round<9); if(!['juvenil','laliga','segunda','premier'].includes('${comp}')) st.season.fixtures.push({competitionId:'${comp}',round:9,home:'${club}',away:'${club.startsWith('nat') ? 'nat-ar' : club === 'barrio-norte' ? 'san-roque' : 'liverpool'}',score:[2,1],penalties:null}); st.story.moments=[{type:'campeon',clubId:'${club}',competitionId:'${comp}',year:st.season.year+1}]; ballszn.render(); return 1`);
      for (let i = 0; i < 14 && await js(`return !!document.querySelector('.gala')`); i++) {
        await js(`document.getElementById('gala-stage').click(); return 1`); await wait(i === 2 || !i ? 700 : 500); await shot(`t-${comp}${club === 'barrio-norte' ? '-j' : ''}-${i}`);
        if (await js(`const s=document.querySelector('.speech').getBoundingClientRect(); return s.top<0||s.bottom>innerHeight+1||s.left<-1||s.right>innerWidth+1||!document.getElementById('gala-peak').hidden`)) errors.push(`${comp}: el diálogo no encaja`);
        if (!await js(`const r=document.querySelector('[data-reply]'); if(r&&r.offsetParent) r.click(); return !!r`)) await js(`document.getElementById('gala-stage').click(); return 1`);
      }
      if (await js(`return !!document.querySelector('.gala')`)) errors.push(`${comp}: no termina`);
    }
    const ms = await js(`const st=ballszn.game.state; st.story.moments=[{type:'campeon',clubId:'barca',competitionId:'europa',year:2031}]; ballszn.render(); let n=0; const t=performance.now(); await new Promise(r=>{const f=()=>{ if(++n<40) requestAnimationFrame(f); else r(); }; f();}); return ((performance.now()-t)/n).toFixed(1)`);
    console.log(JSON.stringify({ msPorFotograma: ms, errores: errors })); throw null;
  }
  if (process.argv[3] === 'gala') {
    // La gala entera, en horizontal y vertical: invitado y ganando, y desde casa.
    await click('create'); await click('start');
    for (const [tag, w, h, win, home] of [['h', 800, 360, true, false], ['c', 844, 390, false, true], ['d', 1280, 720, true, false]] as const) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 1000 });
      await js(`const g=ballszn.game, st=g.state; const look=(i)=>({skin:i%6,hair:i%7,hairColor:i%6});
        const club=st.clubs.filter(c=>c.tier<=2).slice(0,6); const n=(i,me)=>({name:me?st.player.name:club[i].squad[15].name,clubId:me?st.player.clubId:club[i].id,me,goals:24-i,assists:9,sheets:14,look:look(i+2),jersey:9+i});
        const ids=['club','entrenador','kopa','yashin','muller','bota-de-oro','balon-de-oro'];
        st.pendingDecision=null; if(st.phase==='informe') st.phase='semana';
        const boss=(i)=>({...n(i,false),name:club[i].coachName});
        const gala={invited:${!home},eleven:club.concat(club.slice(0,5)).map((c,i)=>({name:c.squad[i].name,position:'MC',me:false})),awards:ids.map((id,k)=>({id,nominees:id==='club'?[0,1,2].map(i=>({...n(i,false),name:club[i].identity.name})):id==='entrenador'?[boss(0),boss(1),boss(2)]:id==='balon-de-oro'&&!${home}?[n(0,${win}),n(1,${!win}),n(2,false)]:[n(k%3,false),n((k+1)%3,false),n(3,false)]}))};
        st.story.moments=[{type:'gala',clubId:st.player.clubId,year:2031,gala}]; ballszn.render(); return 1`);
      const seen = new Set<string>();
      for (let i = 0; i < 60 && await js(`return !!document.querySelector('.gala')`); i++) {
        await wait(60);
        await js(`document.getElementById('gala-stage').click(); return 1`);
        const title = await js(`return document.getElementById('gala-who').textContent+document.getElementById('gala-text').textContent.slice(0,30)`);
        if (!seen.has(title) && (tag === 'h' || i % 5 === 0)) { await wait(tag === 'h' ? 1300 : 900); await shot(`g-${tag}-${String(i).padStart(2, '0')}`); }
        seen.add(title);
        if (await js(`const s=document.querySelector('.speech').getBoundingClientRect(); return s.top<0||s.bottom>innerHeight+1||s.left<-1||s.right>innerWidth+1`)) errors.push(`${tag}: el diálogo se sale`);
        if (!await js(`const r=document.querySelector('[data-reply]'); if(r&&r.offsetParent) r.click(); return !!r`)) await js(`document.getElementById('gala-stage').click(); return 1`);
      }
      if (await js(`return !!document.querySelector('.gala')`)) errors.push(`${tag}: la gala no termina`);
    }
    console.log(JSON.stringify({ errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'descanso') {
    // Descansar con el dedo, en horizontal: se toca cuando el círculo llega al anillo.
    for (const [w, h] of [[800, 360]] as const) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await send('Page.reload'); await wait(1200);
      await click('create'); await js(`window.confirm=()=>true; return 1`); await click('start'); await js(`ballszn.game.state.story.moments=[]; ballszn.game.state.player.energy=40; ballszn.render(); return 1`); await click('act', 'descansar'); await wait(600);
      await shot(`d-${w}`);
      const at = await js(`const r=document.getElementById('breathe').getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,ok:r.bottom<=innerHeight&&r.top>=0}`); if (!at.ok) errors.push(`${w}: el botón de respirar no se ve`);
      const seen: string[] = [];
      for (let n = 0; n < 3; n++) {
        for (let i = 0; i < 400 && await js(`const l=document.getElementById('lung'); return l && !(l.getBoundingClientRect().width > document.getElementById('ring').getBoundingClientRect().width*0.93 && /Inspira/.test(document.getElementById('rest-text').textContent))`); i++) await wait(15);
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: Math.min(at.y, h - 4) }] }); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(120);
        seen.push(await js(`return document.getElementById('rest-text')?.textContent ?? 'fin'`)); await wait(400);
      }
      await wait(900);
      const energy = await js(`return ballszn.game.state.player.energy+' '+!!document.getElementById('breathe')`); console.log(w, seen.join(' | '), energy);
      if (!energy.endsWith('false') || Number(energy.split(' ')[0]) <= 40 || seen.some((t) => /Otra vez|Inspira/.test(t))) errors.push(`${w}: descansar no responde`);
    }
    console.log(JSON.stringify({ errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'menu') {
    // El menú en un teléfono: qué se ve sin deslizar, cuánto mide cada pantalla y si lo importante queda a mano.
    await send('Emulation.setDeviceMetricsOverride', { width: 384, height: 780, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await wait(200);
    await send('Page.reload'); await wait(1200); await click('create'); await click('start'); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await wait(300);
    const sizes: Record<string, string> = {};
    for (const t of ['semana', 'tabla', 'equipo', 'vida', 'jugadas', 'redes', 'contrato', 'historial', 'ajustes']) { await js(`document.querySelector('[data-cmd=tab][data-arg=${t}]').click(); window.scrollTo(0,0); return 1`); await wait(700); await shot(`n-${t}`); sizes[t] = await js(`return (document.scrollingElement.scrollHeight/innerHeight).toFixed(1)`); }
    await js(`document.querySelector('[data-cmd=more]').click(); return 1`); await wait(200); await shot('n-mas'); await click('tab', 'semana'); await wait(300);
    // Jugar, las pestañas y lo que se pulsa, enteros dentro de la pantalla y del tamaño de un dedo.
    const thumb = await js(`return [...document.querySelectorAll('.playbar .btn, .top nav button:not(.extra)')].map(b=>[b.textContent,b.getBoundingClientRect()]).filter(([,r])=>r.top<innerHeight*0.7||r.bottom>innerHeight+1||r.height<44||r.right>innerWidth+1).map(([t])=>t).join()`); if (thumb) errors.push('Fuera del pulgar: ' + thumb);
    const wideMenu = await js(`return document.scrollingElement.scrollWidth-innerWidth`); if (wideMenu > 1) errors.push('El menú se sale a lo ancho');
    await click('tab', 'tabla'); await wait(200); await js(`document.querySelector('.fold.shut>h3').click(); return 1`); if (!await js(`return document.querySelectorAll('.fold:not(.shut)').length`)) errors.push('Los paneles no se abren');
    await click('tab', 'semana'); await wait(200); await click('plan', 'gente'); await wait(300); await shot('n-semana-gente'); await click('info', 'tu'); await wait(500); await shot('n-semana-ficha'); await click('plan', 'juega'); await wait(300); await shot('n-semana-libre'); await click('info', 'tu'); await click('plan', 'entrena');
    await send('Emulation.setDeviceMetricsOverride', { width: 800, height: 360, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } }); await wait(200);
    const flat: Record<string, string> = {};
    const fitsFlat = async (name: string) => { flat[name] = await js(`return (document.scrollingElement.scrollHeight/innerHeight).toFixed(1)`); if (await js(`return document.scrollingElement.scrollWidth-innerWidth`) > 1) errors.push(`${name}: se sale a lo ancho`); await shot(`h-${name}`); };
    for (const t of ['semana', 'tabla', 'equipo', 'vida', 'jugadas', 'redes', 'contrato', 'historial', 'ajustes']) { await click('tab', t); await wait(650); await fitsFlat(t); }
    await js(`document.querySelector('[data-cmd=more]').click(); return 1`); await wait(150); await shot('h-mas'); await click('tab', 'semana'); await wait(500);
    if (!await js(`const r=document.querySelector('.next [data-cmd=play]').getBoundingClientRect(); return r.bottom<=innerHeight&&r.height>=44`)) errors.push('Tumbado, Jugar no se ve entero');
    const low = await js(`return [...document.querySelectorAll('.top nav button:not(.extra)')].map(b=>b.getBoundingClientRect()).filter(r=>r.bottom>innerHeight||r.height<40).length`); if (low) errors.push('Tumbado, pestañas fuera: ' + low);
    await js(`(document.querySelector('[data-cmd=act][data-arg=prensa]')??document.querySelector('[data-arg=plaza]')).click(); return 1`); await wait(500); await fitsFlat('charla'); await js(`ballszn.game.talk=null; ballszn.render(); return 1`);
    await click('sim'); await wait(600); await fitsFlat('informe');
    await js(`const s=ballszn.game.state; s.phase='mercado'; s.pendingDecision=null; ballszn.render(); return 1`); await wait(500); await fitsFlat('mercado');
    await send('Page.reload'); await wait(1500); await fitsFlat('portada'); await click('create'); await wait(500); await fitsFlat('crear'); await press('create'); await wait(200); await fitsFlat('modo'); await click('title'); await click('quick'); await wait(500); await fitsFlat('rapido');
    await send('Emulation.setDeviceMetricsOverride', { width: 384, height: 780, deviceScaleFactor: 2, mobile: true }); await click('title'); await click('resume'); await js(`const s=ballszn.game.state; s.phase='semana'; s.pendingDecision=null; ballszn.render(); return 1`); await wait(300); console.log('tumbado', JSON.stringify(flat));
    console.log('pantallas de alto', JSON.stringify(sizes), 'jugar en y=', await js(`return Math.round(document.querySelector('.playbar [data-cmd=play]').getBoundingClientRect().top)`));
    console.log(JSON.stringify({ errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'zwolle') {
    // Duke Verduin en el PEC Zwolle: está en la plantilla y puede ser titular.
    if (process.argv[4] === 'cel') await send('Emulation.setDeviceMetricsOverride', { width: 892, height: 412, deviceScaleFactor: 2, mobile: true });
    await send('Page.reload'); await wait(1200); await press('create'); await press('mode', 'manager'); await wait(200);
    await js(`const q=(s)=>{const e=document.querySelector(s); if(!e) throw new Error('Falta '+s); return e;}; const l=q('#dt-league'); l.value=[...l.options].find(o=>o.text.includes('Eredivisie')).value; l.dispatchEvent(new Event('change',{bubbles:true})); return 1`); await wait(200);
    await press('dt-club', 'pec'); await press('dt-start'); await press('tab', 'plantilla'); await wait(300);
    const duke = await js(`return ballszn.game.state.clubs.find(c=>c.id==='pec').squad.find(q=>q.name==='Duke Verduin')?.id??''`);
    if (!duke) errors.push('Falta Duke Verduin');
    else { await press('dt-row', duke); await js(`[...document.querySelectorAll('[data-arg="${duke}"]')][0].scrollIntoView({block:'start'}); return 1`); await wait(300); await shot('duke-plantilla'); }
    await press('tab', 'tactica'); await press('dt-slot', '0'); await press('dt-place', duke); await js(`document.querySelector('[data-cmd=dt-slot][data-arg="0"]').scrollIntoView({block:'center'}); return 1`); await wait(300); await shot('duke-once');
    await press('tab', 'semana'); await press('dt-watch'); await wait(900); await shot('duke-alineaciones'); await kick(); await wait(1500);
    if (!await js(`return ballszn.game.match.players.some(p=>p.id==='${duke}')`)) errors.push('Duke Verduin no sale de titular');
    await shot('duke-partido'); console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'vida') {
    // Las escenas de verdad, con toques: llegada del mánager, prensa, partido y noticias; y el principio de una carrera. `vida pc` o `vida cel`.
    const cel = process.argv[4] === 'cel', tag = cel ? 'c' : 'p';
    await send('Emulation.setDeviceMetricsOverride', { width: cel ? 892 : 1280, height: cel ? 412 : 720, deviceScaleFactor: cel ? 2 : 1, mobile: cel, ...(cel ? { screenOrientation: { type: 'landscapePrimary', angle: 90 } } : {}) });
    if (cel) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const on = () => js(`return Boolean(document.querySelector('.cine'))`) as Promise<boolean>;
    const seen: string[] = [];
    /** Mira la escena entera a toques, contestando con la respuesta `pick`, y vigila que nada se salga ni se tape. */
    const watch = async (name: string, pick = 0) => {
      let n = 0;
      if (!await on()) { errors.push(`${name}: no hay escena`); return; }
      for (; n < 60 && await on(); n++) {
        await wait(n ? 130 : 700);
        await js(`document.querySelector('#cine-stage').click(); return 1`); await wait(90);
        const bad = await js(`const b=document.querySelector('.cine .speech')?.getBoundingClientRect(); if(!b) return ''; const out=[]; if(b.bottom>innerHeight+1||b.right>innerWidth+1||b.left<-1) out.push('el diálogo se sale'); for(const e of document.querySelectorAll('.cine .replies .btn')){ const r=e.getBoundingClientRect(); if(r.bottom>innerHeight+1||r.right>innerWidth+1) out.push('respuesta fuera'); if(r.height<40) out.push('respuesta pequeña'); if(e.scrollWidth>e.clientWidth+1) out.push('respuesta cortada'); } const t=document.querySelector('.ticker')?.getBoundingClientRect(), k=document.querySelector('#cine-skip')?.getBoundingClientRect(); if(t&&t.bottom>b.top+1) out.push('marcador sobre el diálogo'); if(t&&k&&t.right>k.left&&t.left<k.right&&t.top<k.bottom&&t.bottom>k.top) out.push('marcador sobre Saltar'); if(!document.querySelector('#cine-text').textContent.trim()) out.push('sin texto'); const h=document.querySelector('.cine .speech>small'), rg=document.createRange(); rg.selectNodeContents(document.querySelector('#cine-text')); const hr=document.createRange(); if(h) hr.selectNodeContents(h); const hb=h&&hr.getBoundingClientRect(); if(hb?.width&&getComputedStyle(h).visibility!=='hidden'&&!document.querySelector('.cine .replies .btn')&&[...rg.getClientRects()].some(r=>r.right>hb.left+2&&r.left<hb.right&&r.bottom>hb.top+4&&r.top<hb.bottom-4)) out.push('texto bajo el aviso'); return out.join(', ')`);
        if (bad) errors.push(`${name} ${n}: ${bad}`);
        const file = `${tag}-${name}-${String(n).padStart(2, '0')}`; await shot(file); seen.push(file);
        await js(`const r=document.querySelectorAll('.cine [data-say]'); if(r.length) r[${pick}%r.length].click(); else document.querySelector('#cine-stage')?.click(); return 1`);
      }
      if (n >= 60) errors.push(`${name}: no acaba`);
    };
    const fits = async (name: string) => { await wait(300); const over = await js(`return document.scrollingElement.scrollWidth-innerWidth`); if (over > 1) errors.push(`${name}: se sale ${over}px`); await shot(`${tag}-${name}`); };
    await js(`window.confirm=()=>true; return 1`);
    await press('create'); await press('mode', 'manager'); await press('dt-start'); await watch('dt-llegada', 1); await fits('dt-despacho');
    for (const t of ['plantilla', 'tactica', 'ayudantes', 'fichajes', 'finanzas', 'club', 'tabla', 'banquillos', 'mensajes', 'ajustes', 'semana']) { await press('tab', t); await fits(`dt-menu-${t}`); if (await js(`const s=document.querySelector('.subnav .switch')?.getBoundingClientRect(), t=document.querySelector('.dt-top').getBoundingClientRect(); return Boolean(s)&&s.left<t.right&&s.top<t.bottom`)) errors.push(`${t}: apartados bajo la barra`); }
    for (const c of ['metas', 'noticias', 'puesto']) await press('dt-sheet', c);
    if (await js(`return document.querySelectorAll('.sheet-open').length`) !== 1) errors.push('Más de una ficha abierta');
    await press('dt-sim'); await wait(2200); if (await on()) await shot(`${tag}-dt-radio`); await watch('dt-partido'); await fits('dt-informe');
    let press1 = false, event = false;
    for (let i = 0; i < 14 && !(press1 && event); i++) {
      if (!press1 && await js(`return Boolean(document.querySelector('[data-cmd=pr-room]'))`)) { await press('pr-room'); await watch('dt-prensa', 2); press1 = true; }
      if (await js(`return ballszn.game.state.manager.phase==='informe'`)) { await press('dt-next'); if (await on()) await watch(`dt-sigue${i}`); }
      if (!event && await js(`return Boolean(document.querySelector('[data-cmd=ml-scene]'))`)) { await js(`document.querySelector('[data-cmd=ml-scene]').click(); return 1`); await watch('dt-imprevisto'); event = true; }
      if (await js(`return Boolean(document.querySelector('[data-cmd=dt-sim]'))`)) { await press('dt-sim'); if (await on()) { await wait(400); await js(`document.querySelector('#cine-skip').click(); return 1`); await wait(200); while (await on()) await watch(`dt-tras${i}`); } }
    }
    // Los imprevistos salen por azar: se avanza sin escenas hasta que haya uno.
    if (!event) { await js(`const g=ballszn.game, m=()=>g.state.manager, d=ballszn.director; d.level='no'; for(let i=0;i<60&&!document.querySelector('[data-cmd=ml-scene]');i++){ if(m().phase==='informe') g.dt.next(); else if(m().phase==='despacho'&&m().clubId) g.dt.simulate(); else break; if(m().phase==='informe') g.dt.next(); d.level='todas'; ballszn.render(); } d.level='todas'; d.clear(); ballszn.render(); document.querySelector('[data-cmd=ml-scene]')?.click(); return 1`); if (await on()) { await watch('dt-imprevisto'); event = true; } }
    if (!press1) errors.push('Nunca hubo rueda de prensa'); if (!event) errors.push('Nunca hubo imprevisto');
    if (await js(`return ballszn.game.state.manager.phase==='informe'`)) { await press('dt-next'); if (await on()) await watch('dt-luego'); }
    if (await js(`return Boolean(document.querySelector('[data-cmd=dt-skip]'))`)) { await press('dt-skip'); if (await on()) await watch('dt-viaje'); }
    await js(`ballszn.game.dt.resign(); ballszn.render(); return 1`);
    await js(`localStorage.clear(); return 1`); await send('Page.reload'); await wait(1200); await js(`window.confirm=()=>true; return 1`);
    await press('create'); await press('mode', 'jugador').catch(() => 0); await press('start'); await watch('yo-inicio'); await fits('yo-semana');
    await press('act', 'hablar-dt'); if (await on()) await watch('yo-charla', 1); await press('sim'); await wait(1500); if (await on()) await shot(`${tag}-yo-radio`); if (await on()) await watch('yo-partido');
    for (let i = 0; i < 6; i++) { if (await js(`return ballszn.game.state.phase==='informe'`)) await press('next'); if (await on()) await watch(`yo-sigue${i}`); if (await js(`return Boolean(document.querySelector('[data-cmd=sim]'))`)) { await press('sim'); if (await on()) await watch(`yo-juega${i}`); } }
    await press('tab', 'ajustes').catch(() => 0); await fits('yo-ajustes');
    console.log(JSON.stringify({ planos: seen.length, errores: errors })); throw null;
  }
  if (process.argv[3] === 'manager') {
    // Modo Mánager entero: elegir modo, crear al DT, despacho, reparto de fondos, plantilla, partido, ultimátum, despido, ofertas y cierre. `manager pc` o `manager cel`.
    const cel = process.argv[4] === 'cel', tag = cel ? 'c' : 'p';
    const size = async (w: number, h: number) => { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: cel ? 2 : 1, mobile: cel, ...(cel ? { screenOrientation: { type: w > h ? 'landscapePrimary' : 'portraitPrimary', angle: w > h ? 90 : 0 } } : {}) }); if (cel) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await wait(300); };
    const upright = () => (cel ? size(892, 412) : size(1280, 720)); // en el teléfono solo se juega tumbado
    const look = async (name: string) => { await wait(350); const over = await js(`return document.scrollingElement.scrollWidth-innerWidth`); if (over > 1) errors.push(`${name}: se sale ${over}px`); await shot(`${tag}-${name}`); };
    const check = async (what: string, ok: string) => { if (!await js(`const g=ballszn.game, s=g.state, m=s?.manager; return Boolean(${ok})`)) errors.push(`No se cumple: ${what}`); };
    const set = (sel: string, value: string, ev: string) => js(`const e=document.querySelector('${sel}'); e.value='${value}'; e.dispatchEvent(new Event('input',{bubbles:true})); if('${ev}'==='change') e.dispatchEvent(new Event('change',{bubbles:true})); return 1`);
    await upright(); await send('Page.reload'); await wait(1200); await press('create'); await look('01-modo');
    await press('mode', 'manager'); await look('02-crear'); await set('#dt-name', 'Vera Montes', 'input'); await press('dt-style', 'tiki'); await press('dt-fame', 'reconocido');
    await js(`document.querySelector('#dt-league').scrollIntoView(); return 1`); await look('03-clubes');
    const club = await js(`return document.querySelectorAll('[data-cmd=dt-club]')[4].dataset.arg`); await press('dt-club', club); await press('dt-start');
    await check('empieza en el club elegido', `m.clubId==='${club}'&&m.name==='Vera Montes'&&m.style==='tiki'&&m.phase==='despacho'`); await look('04-despacho');
    for (const t of ['finanzas', 'plantilla', 'banquillos', 'tabla', 'ajustes']) { await press('tab', t); await look(`05-${t}`); }
    // El deslizador mueve el dinero de un lado al otro sin crear ni perder nada.
    await press('tab', 'finanzas'); await js(`const {money:k}=ballszn.game.state.manager; window.antes=[k.transfers,k.room]; return 1`); await set('#dt-split', '50', 'input'); await look('07-arrastrando'); await check('mientras se arrastra no cambia nada', 'm.money.transfers===antes[0]');
    await set('#dt-split', '50', 'change'); await check('más sueldos y menos fichajes', 'm.money.transfers<antes[0]&&m.money.room>antes[1]'); await look('08-repartido');
    await press('tab', 'plantilla'); await js(`const b=document.querySelectorAll('[data-cmd=dt-row]')[6]; b.click(); return 1`); await look('09-jugador'); const row = await js(`return document.querySelector('.man.open [data-cmd=dt-pin]').dataset.arg`); await press('dt-pin', row); await check('queda fijado', `m.picks.includes('${row}')`);
    if (await js(`return !!document.querySelector('[data-cmd=dt-renew]:not(:disabled)')`)) { const until = await js(`return ballszn.game.state.manager.deals['${row}'].until`); await press('dt-renew'); await check('renueva', `m.deals['${row}'].until>${until}`); }
    // Un partido jugado de verdad: alineaciones, saque, controles sobre cualquiera de los tuyos, final e informe.
    await press('tab', 'semana'); await press('play'); await wait(700); await look('10-alineaciones'); await kick(); await wait(300);
    await check('llevas a todo el equipo', `g.match.players.some(p=>p.id==='${row}')`); await key('keyDown', 'KeyD', 'd'); await wait(1500); await key('keyUp', 'KeyD', 'd'); await look('11-partido');
    await js(`const L=ballszn.live(), g=ballszn.game; for(let i=0;i<60000&&g.match&&g.match.phase!=='final';i++) L.step(); return 1`); await wait(1500);
    await js(`for(let i=0;i<30&&ballszn.game.match;i++){ document.getElementById('skip-film')?.click(); const b=[...document.querySelectorAll('[data-cmd]')].find(b=>['pens-skip','settle'].includes(b.dataset.cmd)); b?.click(); await new Promise(r=>setTimeout(r,400)); } return 1`);
    if (await js(`return !!ballszn.game.match`)) { await look('11b-final'); console.log('Botones al acabar:', await js(`return [...document.querySelectorAll('[data-cmd]')].map(b=>b.dataset.cmd).join()`)); errors.push('El partido no se cierra'); throw null; }
    await upright(); await check('informe', "m.phase==='informe'"); await look('12-informe'); await press('dt-next'); await check('de vuelta al despacho', "m.phase==='despacho'"); await press('dt-sim'); await check('simular da informe', "m.phase==='informe'"); await press('dt-next');
    await press('dt-skip'); await look('13-tras-cinco'); for (const t of ['finanzas', 'banquillos']) { if (await js(`return !!document.querySelector('[data-cmd=dt-next]')`)) await press('dt-next'); await press('tab', t); await look(`14-${t}`); } await press('tab', 'semana');
    // Guardar, salir y volver.
    await js(`window.name=JSON.stringify([ballszn.game.state.season.cursor,ballszn.game.state.manager.money.balance]); return 1`); await wait(600); await send('Page.reload'); await wait(1200); await press('careers'); await look('15-carreras'); await js(`document.querySelector('[data-cmd=slot]').click(); return 1`); await wait(300);
    await check('se guarda y se carga igual', 'JSON.stringify([s.season.cursor,m.money.balance])===window.name');
    // Un golpe tras otro: ultimátum y despido.
    await js(`const m=ballszn.game.state.manager; m.board=30; m.stints.at(-1).played=20; m.ultimatum={left:4,need:7,got:1}; ballszn.render(); return 1`); await look('16-ultimatum');
    await js(`const g=ballszn.game; for(let i=0;i<12&&g.state.manager.phase!=='despido';i++){ if(g.state.manager.phase==='despacho'){ g.state.manager.board=5; g.dt.simulate(); } else g.dt.next(); } ballszn.render(); return 1`); await check('te despiden', "m.phase==='despido'&&m.clubId===null"); await look('17-despido');
    await press('dt-next'); for (let i = 0; i < 12 && !await js(`return ballszn.game.state.manager.offers.length`); i++) await press('dt-next'); await look('18-ofertas'); await check('hay ofertas', 'm.offers.length>0'); await press('tab', 'finanzas'); await look('19-sin-club'); await press('tab', 'banquillos'); await look('20-banquillos'); await press('tab', 'semana');
    await press('dt-accept'); await check('nuevo club', 'm.clubId!==null'); await look('21-nuevo-club');
    await js(`const g=ballszn.game; for(let i=0;i<200&&g.state.manager.phase!=='cierre';i++){ const p=g.state.manager.phase; if(p==='despacho'&&g.state.manager.clubId) g.dt.simulate(); else g.dt.next(); } ballszn.render(); return 1`); await check('llega el cierre', "m.phase==='cierre'"); await look('22-cierre'); const year = await js(`return ballszn.game.state.season.year`); await press('dt-next'); await check('curso nuevo', `s.season.year===${year}+1`); await look('23-nuevo-curso');
    // Empezar sin equipo.
    await wait(600); await send('Page.reload'); await wait(1200); await press('careers'); await press('create'); await press('mode', 'manager'); await press('dt-jobless', '1'); await look('24-crear-sin-equipo'); await press('dt-start'); await check('sin equipo', 'm.clubId===null&&g.slots.list().filter(x=>x.busy).length===2'); await look('25-sin-equipo');
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'manager2') {
    // Segunda fase del mánager: pizarra, estado de la plantilla, ayudantes y dirigir desde la banda. `manager2 pc|cel`.
    const cel = process.argv[4] === 'cel', tag = cel ? 'c' : 'p';
    await send('Emulation.setDeviceMetricsOverride', { width: cel ? 892 : 1280, height: cel ? 412 : 720, deviceScaleFactor: cel ? 2 : 1, mobile: cel, ...(cel ? { screenOrientation: { type: 'landscapePrimary', angle: 90 } } : {}) }); if (cel) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const look = async (name: string) => { await wait(350); const over = await js(`return document.scrollingElement.scrollWidth-innerWidth`); if (over > 1) errors.push(`${name}: se sale ${over}px`); await shot(`${tag}-${name}`); };
    const check = async (what: string, ok: string) => { if (!await js(`const g=ballszn.game, s=g.state, m=s?.manager; return Boolean(${ok})`)) errors.push(`No se cumple: ${what}`); };
    await send('Page.reload'); await wait(1200); await press('create'); await press('mode', 'manager'); await press('dt-start'); await look('01-despacho');
    await press('tab', 'tactica'); await look('02-pizarra'); await press('dt-slot', '9'); await look('03-candidatos');
    const who = await js(`const b=[...document.querySelectorAll('[data-cmd=dt-place]:not(:disabled)')].at(-1); const id=b.dataset.arg; b.click(); return id`); await check('entra quien eliges', `m.plan.eleven[9]==='${who}'&&!m.plan.auto`);
    await press('dt-form', '4-2-3-1'); await press('dt-dial', 'press:2'); await press('dt-ment', 'ofensiva'); await press('dt-work', 'tactico'); await check('la pizarra cambia', "m.plan.formation==='4-2-3-1'&&m.plan.dials.press===2&&m.plan.work==='tactico'"); await look('04-otro-dibujo');
    await js(`for(const p of document.querySelectorAll('.panel.shut>h3')) p.click(); return 1`); await js(`const s=document.querySelector('[data-taker=penalty]'); s.scrollIntoView({block:'center'}); s.value=s.options[3].value; s.dispatchEvent(new Event('change',{bubbles:true})); return 1`); await check('lanzador', 'm.plan.takers.penalty'); await look('05-ajustes');
    await press('dt-auto'); await press('tab', 'plantilla'); await js(`document.querySelectorAll('[data-cmd=dt-row]')[7].click(); return 1`); await look('06-plantilla'); await js(`document.querySelector('[data-cmd=dt-chat]').click(); return 1`); await check('charla', 'm.talks===1');
    await press('tab', 'club'); await js(`document.querySelectorAll('.aide').forEach((d,i)=>{d.open=i<2}); return 1`); await look('07-ayudantes'); await js(`window.confirm=()=>true; document.querySelector('[data-cmd=dt-hire]:not(:disabled)')?.click(); return 1`); await look('08-contratado');
    await press('tab', 'semana'); await press('dt-watch'); await wait(700); await look('09-alineaciones'); await kick(); await wait(3000); await check('nadie lo lleva', '!g.match.humans&&!g.match.controlledPlayerId'); await look('10-desde-la-banda');
    await press('lb-speed'); await press('pause'); await look('11-banda'); await js(`document.querySelectorAll('[data-cmd=lb-out]')[7].click(); return 1`); await look('12-quien-entra'); await js(`[...document.querySelectorAll('[data-cmd=lb-in]:not(:disabled)')].at(-1).click(); return 1`); await press('lb-form', '3-4-3'); await press('lb-ment', 'ultraofensiva'); await look('13-ordenes'); await check('orden apuntada', "Object.values(g.match.teams).some(t=>t.orders?.length===1&&t.formation==='3-4-3'&&t.mentality==='ultraofensiva')");
    await press('resume-match'); await wait(1500); await look('14-sigue'); await js(`const L=ballszn.live(), g=ballszn.game; for(let i=0;i<60000&&g.match&&g.match.phase!=='final';i++) L.step(); return 1`); await wait(1500);
    await check('el cambio entró', "Object.values(g.match.teams).some(t=>t.replaced.length>0&&t.formation==='3-4-3')"); await js(`for(let i=0;i<30&&ballszn.game.match;i++){ document.getElementById('skip-film')?.click(); const b=[...document.querySelectorAll('[data-cmd]')].find(b=>['pens-skip','settle'].includes(b.dataset.cmd)); b?.click(); await new Promise(r=>setTimeout(r,400)); } return 1`);
    await check('informe', "m.phase==='informe'"); await look('15-informe'); await press('dt-next'); await press('tab', 'plantilla'); await look('16-tras-jugar');
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'manager3') {
    // Tercera fase del mánager: buscar, negociar, vender, ojeadores y cantera. `manager3 pc|cel`.
    const cel = process.argv[4] === 'cel', tag = cel ? 'c' : 'p';
    await send('Emulation.setDeviceMetricsOverride', { width: cel ? 892 : 1280, height: cel ? 412 : 720, deviceScaleFactor: cel ? 2 : 1, mobile: cel, ...(cel ? { screenOrientation: { type: 'landscapePrimary', angle: 90 } } : {}) }); if (cel) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const look = async (name: string) => { await wait(350); const over = await js(`return document.scrollingElement.scrollWidth-innerWidth`); if (over > 1) errors.push(`${name}: se sale ${over}px`); await shot(`${tag}-${name}`); };
    const check = async (what: string, ok: string) => { if (!await js(`const g=ballszn.game, s=g.state, m=s?.manager; return Boolean(${ok})`)) errors.push(`No se cumple: ${what}`); };
    const tap = (sel: string) => js(`const b=document.querySelector(${JSON.stringify(sel)}); if(!b) return 0; b.click(); return 1`);
    await send('Page.reload'); await wait(1200); await js(`window.confirm=()=>true; return 1`); await press('create'); await press('mode', 'manager'); await press('dt-start');
    await press('tab', 'fichajes'); await look('01-buscar'); await js(`const i=document.getElementById('tr-text'); i.focus(); i.value='a'; i.dispatchEvent(new Event('input',{bubbles:true})); if(document.activeElement!==i) throw 0; i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); return 1`);
    const t0 = await js(`const t=performance.now(); document.querySelector('[data-cmd=tr-line][data-arg=MED]').click(); return Math.round(performance.now()-t)`); console.log(`Filtrar tarda ${t0} ms`);
    for (let i = 0; i < 10; i++) { await js(`document.querySelectorAll('[data-cmd=tr-row]')[${i}].click(); return 1`); if (await js(`return !!document.querySelector('[data-cmd=tr-buy]:not(:disabled)')`)) break; } await look('02-ficha'); await tap('[data-cmd=tr-watch]');
    await js(`ballszn.game.state.manager.money.transfers+=3e7; return 1`); if (!await tap('[data-cmd=tr-buy]:not(:disabled)')) errors.push('nadie fichable en la primera página'); await look('03-precio'); await js(`[...document.querySelectorAll('[data-cmd=tr-fee]')].at(-2).click(); return 1`); await look('04-regateo');
    for (let i = 0; i < 4; i++) await js(`[...document.querySelectorAll('[data-cmd=tr-fee]:not(:disabled)')].at(-1)?.click(); return 1`); await look('05-contrato'); await js(`ballszn.game.state.manager.money.room+=200000; return 1`); await press('tr-part', 'tratos'); await js(`document.querySelector('[data-cmd=tr-years]').click(); return 1`); await js(`[...document.querySelectorAll('[data-cmd=tr-wage]:not(:disabled)')].at(-1)?.click(); return 1`); await check('firmado', "m.trade.spent>0&&m.notes.some(n=>n.id==='firmado')&&m.trade.coming.length===1"); await look('06-firmado');
    await press('tr-part', 'ojeadores'); await look('07-ojeadores'); await tap('[data-cmd=sc-send]'); await check('de viaje', 'm.trade.missions.length===1');
    await press('tab', 'plantilla'); await js(`[...document.querySelectorAll('[data-cmd=dt-row]')].at(-1).click(); return 1`); await tap('[data-cmd=tr-list]'); await check('en venta', 'Object.keys(m.trade.listed).length===1'); await look('08-en-venta');
    await press('tab', 'club'); await js(`document.querySelector('.youth button').click(); return 1`); await look('09-club'); await tap('[data-cmd=ac-raise]:not(:disabled)'); await check('sube', 'm.academy.raised===1');
    for (let i = 0; i < 12 && !await js(`return ballszn.game.state.manager.trade.reports.length`); i++) { await js(`ballszn.game.dt.simulate(); ballszn.game.dt.next(); return 1`); } await press('tab', 'fichajes'); await press('tr-part', 'ojeadores'); await tap('.prospect button'); await look('10-informe');
    await js(`const m=ballszn.game.state.manager, st=ballszn.game.state; const mine=st.clubs.find(c=>c.id===m.clubId); m.trade.buyers.push({playerId:mine.squad[4].id,clubId:st.clubs.find(c=>c.id!==m.clubId&&c.competitionId===mine.competitionId).id,kind:'compra',fee:3200000,left:2}); return 1`); await press('tr-part', 'tratos'); await look('11-ofertas'); await press('tab', 'semana'); await look('12-despacho');
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'manager4') {
    // Cuarta fase del mánager: buzón, imprevistos, prensa, redes y noticias. `manager4 pc|cel`.
    const cel = process.argv[4] === 'cel', tag = cel ? 'c' : 'p';
    await send('Emulation.setDeviceMetricsOverride', { width: cel ? 892 : 1280, height: cel ? 412 : 720, deviceScaleFactor: cel ? 2 : 1, mobile: cel, ...(cel ? { screenOrientation: { type: 'landscapePrimary', angle: 90 } } : {}) }); if (cel) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const look = async (name: string) => { await wait(350); const over = await js(`return document.scrollingElement.scrollWidth-innerWidth`); if (over > 1) errors.push(`${name}: se sale ${over}px`); await shot(`${tag}-${name}`); };
    const check = async (what: string, ok: string) => { if (!await js(`const g=ballszn.game, s=g.state, m=s?.manager; return Boolean(${ok})`)) errors.push(`No se cumple: ${what}`); };
    const tap = (sel: string) => js(`const b=document.querySelector(${JSON.stringify(sel)}); if(!b) return 0; b.click(); return 1`);
    await send('Page.reload'); await wait(1200); await js(`window.confirm=()=>true; return 1`); await press('create'); await press('mode', 'manager'); await press('dt-start');
    await js(`const g=ballszn.game, m=g.state.manager, who=g.state.clubs.find(c=>c.id===m.clubId).squad[8]; m.press.inbox.unshift({key:'x-aumento',id:'aumento',date:{...g.state.date},vars:{who:who.name},who:[who.id],left:2,read:false}); m.press.press={id:'derbi',when:'previa',vars:{rival:'Real Oviedo'}}; return 1`);
    await press('tab', 'semana'); await look('01-despacho'); await press('tab', 'mensajes'); await look('02-mensajes');
    await tap('[data-cmd=ml-pick]'); await check('decidido', "m.press.inbox[0].choice===0"); await look('03-decidido'); await tap('[data-cmd=pr-say][data-arg=pulla]'); await check('dicho', "m.press.vow?.tone==='pulla'&&!m.press.press"); await look('04-redes');
    await press('tab', 'semana'); await press('dt-sim'); await look('05-informe'); await tap('[data-cmd=pr-say]'); for (let i = 0; i < 8; i++) await js(`const d=ballszn.game.dt; d.next(); d.simulate(); return 1`); await press('dt-next'); await press('tab', 'mensajes'); await look('06-buzon'); await press('ml-part', 'mundo'); await look('07-noticias'); await press('tab', 'fichajes'); await press('tr-part', 'tratos'); await look('08-tratos'); await press('tab', 'tabla'); await look('09-tabla');
    console.log(JSON.stringify({ errores: errors })); throw null;
  }
  if (process.argv[3] === 'celular') {
    // Un teléfono de verdad en pequeño: pantalla táctil, vertical para los menús y horizontal para jugar.
    const phone = async (w: number, h: number) => { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: w > h ? 'landscapePrimary' : 'portraitPrimary', angle: w > h ? 90 : 0 } }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await wait(300); };
    const fits = async (name: string) => { const over = await js(`return document.scrollingElement.scrollWidth-innerWidth`); if (over > 1) errors.push(`${name}: se sale ${over}px`); };
    await phone(390, 844); await send('Page.reload'); await wait(1200); await shot('m01-titulo'); await fits('titulo');
    await click('create'); await wait(300); await shot('m02-crear'); await fits('crear'); await click('start'); await wait(400); await shot('m03-bienvenida'); await click('moment'); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`);
    for (const t of ['semana', 'tabla', 'equipo', 'vida', 'jugadas', 'redes', 'contrato', 'historial', 'ajustes']) { await click('tab', t); await wait(250); await shot(`m04-${t}`); await fits(t); }
    await click('tab', 'semana'); await js(`(document.querySelector('[data-cmd=act][data-arg=prensa]')??document.querySelector('[data-arg=plaza]')).click(); return 1`); await wait(300); await shot('m05-charla'); await fits('charla'); await js(`ballszn.game.talk=null; ballszn.render(); return 1`);
    await click('play'); await kick(); await wait(1200); await shot('m06-vertical'); await phone(844, 390); await wait(900); await shot('m07-partido');
    // Palanca con un pulgar y botón con el otro, a la vez.
    const touch = (type: string, touchPoints: object[]) => send('Input.dispatchTouchEvent', { type, touchPoints });
    const pad = await js(`const r=document.getElementById('pad-shoot').getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}`);
    await touch('touchStart', [{ x: 150, y: 260, id: 1 }]); await touch('touchMove', [{ x: 235, y: 262, id: 1 }]); await wait(250);
    const stick = await js(`return {x:ballszn.controls.touchMove.x, run:document.getElementById('stick').classList.contains('racing'), w:document.getElementById('stick').offsetWidth, h:document.getElementById('stick').offsetHeight, side:getComputedStyle(document.getElementById('stick')).overflow}`); await shot('m-palanca-corre');
    if (stick.w !== stick.h || stick.w > 140 || stick.side !== 'visible') errors.push('La palanca se deforma al correr: ' + JSON.stringify(stick));
    if (!(stick.x > 0.95 && stick.run)) errors.push('La palanca no corre: ' + JSON.stringify(stick));
    await touch('touchStart', [{ x: 235, y: 262, id: 1 }, { ...pad, id: 2 }]); await wait(150);
    if (!await js(`return document.getElementById('pad-shoot').classList.contains('down') && ballszn.controls.touchMove.x>0.9`)) errors.push('Dos dedos a la vez no funcionan');
    await shot('m08-dos-dedos'); await touch('touchEnd', []); await wait(200);
    if (await js(`return ballszn.controls.touchMove.x`) !== 0) errors.push('La palanca se queda pegada');
    // Toque corto pasa, mantenido va al hueco, deslizar regatea y dejar el dedo cubre. Se escucha lo que sale de los mandos.
    await js(`const c=ballszn.controls; const read=c.read.bind(c); window.__out=[]; c.read=(dt)=>{const m=ballszn.game.match; m.ballOwnerId=m.controlledPlayerId; m.ownerImmune=9; const r=read(dt,true,false,false); if(r.command)__out.push((r.command.kind||r.command.type)+(r.command.power>0.95?' a tope':'')); if(r.shield)__out.push('cubrir'); return {...r,command:null};}; return 1`);
    await wait(300); await shot('m08-con-balon');
    const at = async (id: string) => js(`const r=document.getElementById('${id}').getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}`);
    const gesture = async (want: string, from: { x: number; y: number }, hold: number, to?: { x: number; y: number }) => {
      await js(`__out.length=0; return 1`); await touch('touchStart', [{ ...from, id: 3 }]); if (to) await touch('touchMove', [{ ...to, id: 3 }]); await wait(hold); await touch('touchEnd', []); await wait(150);
      const got = [...new Set(await js(`return __out`) as string[])].join(); if (got !== want) errors.push(`gesto ${want}: salió ${got || 'nada'}`);
    };
    // La barra del pase, a medio llenar.
    await touch('touchStart', [{ ...await at('pad-pass'), id: 3 }]); await wait(420); await shot('m08-potencia'); await touch('touchEnd', []); await wait(200);
    await gesture('', await at('pad-pass'), 40); await gesture('tiro', await at('pad-shoot'), 40); await gesture('raso', await at('pad-pass'), 220); await gesture('raso a tope', await at('pad-pass'), 1100); await gesture('tiro', await at('pad-shoot'), 200); await gesture('elevado', await at('pad-cross'), 220);
    await gesture('regate', { x: 480, y: 200 }, 60, { x: 540, y: 190 }); await gesture('cubrir', { x: 480, y: 200 }, 500);
    await click('pause'); await wait(300); await shot('m09-pausa'); await fits('pausa');
    const small = await js(`return [...document.querySelectorAll('.pads button:not([hidden])')].map(b=>b.getBoundingClientRect()).filter(r=>r.right>innerWidth||r.bottom>innerHeight||r.width<44).length`); if (small) errors.push('Botones fuera o pequeños: ' + small);
    console.log(JSON.stringify({ errores: errors }));
    throw null;
  }
  if (process.argv[3] === 'extra') {
    // Lo añadido después: vida, habilidades, penaltis, selección, partido rápido y redes.
    await click('create'); await click('start'); await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`);
    await js(`ballszn.game.state.player.bank=20000000; return 1`); await click('tab', 'vida'); await shot('x01-vida');
    for (const id of ['casa-5', 'coche-4', 'botas-martillo-pro', 'ropa-2', 'chef']) await click('shop', id);
    await wait(500); await shot('x02-vida-rico');
    await js(`ballszn.game.state.skills={points:3,known:[],on:[]};for(const k in ballszn.game.state.player.attributes)ballszn.game.state.player.attributes[k]=67;return 1`); await click('tab','jugadas'); await click('skill','ruleta'); await click('skill','rosca'); await shot('x03-jugadas');
    // Final empatada: del partido a la tanda, de la tanda al informe.
    await js(`const g=ballszn.game; g.start({name:'Leo Prueba',nationId:'es',archetype:'DC',position:'DC',jersey:9,seed:6,clubId:'betis',aliases:false,look:{skin:1,hair:1,hairColor:1,boots:0}}); const st=g.state; st.story.moments=[];
      for(const k in st.player.attributes) st.player.attributes[k]=90; st.player.squadStatus='estrella'; st.season.cursor=st.season.slots.findIndex(s=>s.kind==='C'); if(!st.season.fixtures.some(f=>f.competitionId==='copa'&&(f.home==='betis'||f.away==='betis'))) st.season.fixtures.find(f=>f.competitionId==='copa').home='betis'; ballszn.start(); return 1`);
    await wait(2500); await shot('x04-partido');
    await js(`const m=ballszn.game.match, me=m.players.find(p=>p.id===m.userId); m.phase='balon-parado'; m.phaseTimer=0.01; me.skill={...me.skill,setPieces:99}; m.setPiece={type:'falta',side:me.side,at:{x:(me.side==='local'?1:-1)*31,y:7}}; return 1`);
    await wait(1100); await shot('x05-falta'); await key('keyDown','KeyL', 'l'); await wait(400); await key('keyUp','KeyL', 'l'); await wait(500); await shot('x06-falta-tiro');
    await js(`const m=ballszn.game.match; m.teams.local.goals=m.teams.visitante.goals=1; m.phase='final'; return 1`); await wait(400); await shot('x07-empate'); await click('pens'); await wait(900); await shot('x08-tanda');
    for (let i = 0; i < 400 && !await js(`return ballszn.game.shootout.takerId==='user' && ballszn.game.shootout.stage==='listo'`); i++) await js(`for(let k=0;k<20&&!(ballszn.game.shootout.takerId==='user'&&ballszn.game.shootout.stage==='listo');k++) ballszn.live().step(); return 1`);
    await wait(500); await key('keyDown','KeyW','w'); await wait(200); await key('keyDown','KeyL', 'l'); await wait(420); await shot('x09-tu-penalti'); await key('keyUp','KeyL', 'l'); await wait(60); await key('keyUp','KeyW','w'); if (await js(`const k=ballszn.game.shootout.match.penalty; return k.aim+','+(k.power>0.3)`) !== '-1,true') errors.push('El penalti no guarda lo elegido'); for (let i = 0; i < 40 && await js(`return ballszn.game.shootout.stage==='listo'`); i++) await wait(100); await wait(300); await shot('x10-tiro'); await wait(1300);
    if (await js(`return ballszn.game.shootout.kicks[ballszn.game.shootout.match.players.concat(ballszn.game.shootout.cast).find(p=>p.id==='user').side].length`) < 3) errors.push('Tu penalti no cuenta');
    await click('pens-skip'); await wait(400); await shot('x11-fin-tanda'); await click('settle'); await wait(500); await shot('x12-informe');
    if (!await js(`return ballszn.game.state.lastReport.penalties`)) errors.push('La tanda no decide');
    // Selección: tabla con el grupo de la clasificación.
    await js(`const g=ballszn.game; const st=g.state; st.player.injury=null; for(let i=0;i<120 && !(st.season.fixtures.some(f=>f.competitionId==='clasificacion'&&f.score) && st.phase==='semana');i++){ st.pendingDecision=null; st.story.moments=[]; if(st.phase==='semana') g.simulate(); else if(st.phase==='mercado'&&st.mustSign) g.accept(st.offers.find(o=>!o.vetoed).id); else {st.pendingDecision=null; g.next();} } st.story.moments=[]; st.pendingDecision=null; ballszn.render(); return 1`);
    await click('tab','tabla'); await wait(300); await shot('x13-seleccion'); await click('tab','redes'); await shot('x19-redes'); await click('post','pique'); await shot('x20-redes-publicado');
    // Partido rápido: uno y dos jugadores.
    const saved = await js(`return JSON.stringify(ballszn.game.state).length`);
    await click('tab','ajustes'); await click('title'); await click('quick'); await wait(300); await shot('x14-rapido'); await click('quick-play'); await kick(); await wait(2500); await shot('x15-rapido-uno');
    await js(`ballszn.live().finishNow(); return 1`); await wait(300); await js(`document.querySelector('[data-cmd=pens],[data-cmd=settle]').click(); return 1`); await wait(300);
    if (await js(`return !!ballszn.game.shootout`)) { await click('pens-skip'); await wait(400); await click('settle'); }
    await click('quick-players','2'); await click('quick-random','away'); await wait(300); await shot('x16-rapido-dos'); await js(`const q=document.getElementById('q-away'); q.value='bvb'; q.dispatchEvent(new Event('change',{bubbles:true})); return 1`); await click('quick-play'); await kick(); await wait(1800); for (let i = 0; i < 60 && await js(`return ballszn.game.match.phase==='saque-centro'`); i++) await wait(100);
    const pos = () => js(`const m=ballszn.game.match; return [m.controlledPlayerId,m.secondPlayerId].map(id=>m.players.find(p=>p.id===id)?.side).join()`);
    if (await pos() !== 'local,visitante') errors.push('Dos jugadores: ' + await pos() + await js(`const m=ballszn.game.match, l=ballszn.live(); return JSON.stringify([m.phase,m.phaseTimer,m.tick,m.humans,m.controlledPlayerId,m.ballOwnerId,l.waiting,l.cinema.on])`));
    await key('keyDown','ArrowLeft','ArrowLeft'); await key('keyDown','KeyD','d'); await wait(900); await shot('x17-duelo'); await key('keyUp','ArrowLeft','ArrowLeft'); await key('keyUp','KeyD','d');
    await js(`const m=ballszn.game.match; m.teams.local.goals=m.teams.visitante.goals; m.phase='final'; return 1`); await wait(400); await click('pens'); await wait(900); await shot('x18-duelo-penaltis'); await click('pens-skip'); await wait(400); await click('settle'); await click('title');
    if (await js(`return JSON.stringify(ballszn.game.state).length`) !== saved) errors.push('El amistoso toca la carrera');
    // EXTRA
    console.log(JSON.stringify({ errores: errors }));
    throw null;
  }
  await click('create'); await click('look', 'hair|1'); await click('position', process.env.PUESTO ?? 'MC');
  await js(`const n=document.getElementById('f-name'); n.value='Leo Prueba'; n.dispatchEvent(new Event('input',{bubbles:true}));`);
  await shot('02-crear'); await click('start'); await click('moment'); await shot('03-semana');
  await js(`ballszn.game.state.story.moments=[]; ballszn.render(); return 1`); await click('play'); await kick(); await wait(1500);
  await key('keyDown', 'KeyD', 'd'); await key('keyDown', 'ShiftLeft', 'Shift');
  const x0 = await js(`const m=ballszn.game.match; return m.players.find(p=>p.id===m.userId).pos.x`);
  await wait(1200); await shot('04-barrio');
  const moved = await js(`const m=ballszn.game.match; return m.players.find(p=>p.id===m.userId).pos.x-(${x0})`);
  await key('keyUp', 'KeyD', 'd'); await key('keyUp', 'ShiftLeft', 'Shift');
  const fps = await js(`let n=0;const t=performance.now();await new Promise(r=>{const f=()=>{n++;performance.now()-t<2000?requestAnimationFrame(f):r()};f()});return Math.round(n/2)`);
  await click('pause'); await shot('05-pausa');
  const t1 = await js('return ballszn.game.match.tick'); await wait(400);
  if (await js('return ballszn.game.match.tick') !== t1) errors.push('La pausa no detiene el partido');
  await click('resume-match'); await click('pause'); await click('finish'); await shot('06-final'); await click('settle'); await shot('07-informe');
  for (const [until, name] of [[`g.state.pendingDecision`, '08-evento'], [`g.state.phase==='fin-temporada'`, '09-fin-temporada'], [`g.state.phase==='mercado'&&g.state.offers.length`, '10-mercado']] as const) { await advance(until); await shot(name); }
  await advance(`g.state.season.year>=2029&&g.state.phase==='semana'&&!g.state.pendingDecision&&g.state.season.cursor>3&&document.querySelector('[data-cmd=play]:not(:disabled)')`);
  for (const t of ['tabla', 'equipo', 'contrato', 'historial', 'ajustes']) { await click('tab', t); await shot(`11-${t}`); }
  await click('tab', 'semana'); await shot('12-semana-pro');
  {
    await click('play'); await kick(); await wait(500);
    const goal = await js(`const m=ballszn.game.match; const g0=m.teams.local.goals+m.teams.visitante.goals; for(let i=0;i<9000&&m.phase!=='gol'&&m.phase!=='final';i++) ballszn.live().step(); return m.phase`);
    await wait(450); await shot(`13-${goal}-red`); await wait(1700); await shot('13-celebracion'); await wait(2800); await shot('14-repeticion');
    await click('pause').catch(() => 0); await js('ballszn.live().finishNow()'); await click('settle');
  }
  await js(`const g=ballszn.game; const a=g.exportText(); location.reload();`); await wait(900);
  await click('resume'); await shot('15-tras-recargar');
  await advance(`g.state.phase==='retirado'||g.state.player.age>=35&&g.state.phase==='mercado'`); await shot('16-veterano');
  await advance(`g.state.phase==='retirado'`); await shot('17-retiro');
  const st = await js(`const s=ballszn.game.state; return {edad:s.player.age, ano:s.season.year, temporadas:s.history?.length}`);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 1, mobile: true }); await shot('18-movil');
  console.log(JSON.stringify({ movido: moved.toFixed(1), fps, final: st, errores: errors }, null, 1));
  if (errors.length) process.exitCode = 1;
} catch (e) { if (e === null) { if (errors.length) process.exitCode = 1; } else { await shot('error'); console.log('FALLO', (e as Error).message, errors); process.exitCode = 1; } }
finally { await send('Browser.close').catch(() => 0); browser.kill(); }
process.exit();
