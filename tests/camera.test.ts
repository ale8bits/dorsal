import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Camera } from '../src/render/camera.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import { stepMatch } from '../src/engine/match/step.ts';
import { sheet } from './team.ts';

const DT = 1 / 60;
const views = [{ name: 'pc', w: 1280, h: 720, thumbs: false }, { name: 'celular', w: 844, h: 390, thumbs: true }, { name: 'celular bajo', w: 740, h: 340, thumbs: true }];

test('tu jugador y el balón se ven siempre, y nunca debajo de los pulgares', () => {
  for (const v of views) {
    const cam = new Camera(); cam.width = v.w; cam.height = v.h; cam.frame(v.w, v.thumbs);
    const spots = [[-50, -30], [-50, 31], [50, 31], [0, 0], [50, -31], [-10, 20]] as const;
    for (const me of spots) for (const ball of spots) {
      for (let i = 0; i < 240; i++) cam.follow({ x: ball[0], y: ball[1] }, { x: 0, y: 0 }, 52.5, 34, DT, false, { x: me[0], y: me[1] });
      const p = cam.project(me[0], me[1]); const b = cam.project(ball[0], ball[1]);
      const where = `${v.name}: yo ${me}, balón ${ball} → ${p.x / v.w},${p.y / v.h} · ${b.x / v.w},${b.y / v.h}`;
      assert.ok(p.x > v.w * (cam.safe.left - 0.07) && p.x < v.w * (cam.safe.right + 0.07) && p.y > v.h * 0.1 && p.y < v.h * 0.9, where);
      assert.ok(b.x > 0 && b.x < v.w && b.y > 0 && b.y < v.h, where);
    }
  }
});
test('en un partido entero la cámara no pierde al jugador que llevas', () => {
  for (const v of views) for (const at of [0, 3, 9]) {
    const m = createMatch({ id: 'c', competitionId: 'x', seed: 31 + at, home: sheet('L', 78), away: sheet('V', 78), halfSeconds: 40 });
    const me = m.players.filter((p) => p.side === 'local')[at]!;
    const cam = new Camera(); cam.width = v.w; cam.height = v.h; cam.frame(v.w, v.thumbs);
    let seen = 0; let lost = 0; let blind = 0;
    for (let i = 0; i < 9000 && m.phase !== 'final'; i++) {
      stepMatch(m);
      cam.follow(m.ball, { x: m.ball.vx, y: m.ball.vy }, 52.5, 34, DT, false, me.pos);
      if (i < 120 || m.phase !== 'en-juego') continue;
      const p = cam.project(me.pos.x, me.pos.y); const b = cam.project(m.ball.x, m.ball.y);
      seen++;
      if (p.x < v.w * (cam.safe.left - 0.1) || p.x > v.w * (cam.safe.right + 0.1) || p.y < v.h * 0.08 || p.y > v.h * 0.93) lost++;
      if (b.x < 0 || b.x > v.w || b.y < 0 || b.y > v.h) blind++;
    }
    assert.ok(seen > 1000 && lost === 0, `${v.name} ${at}: perdido ${lost} de ${seen}`);
    assert.ok(blind / seen < 0.02, `${v.name} ${at}: sin balón ${blind} de ${seen}`);
  }
});
