import { ease, GOLD, seat } from '../backdrop.ts';
import { tint, type P3 } from '../space.ts';
import { car, flashes, lamp, room, skyline, stand, stars, tower, type SetDef } from './kit.ts';

/** La puerta del estadio: gente, cámaras y el coche que llega. */
export const fuera: SetDef = {
  marks: [{ x: -0.7, z: 6 }, { x: 0.9, z: 6.2, left: true }, { x: 2.2, z: 7, left: true }, { x: -2, z: 7 }],
  cam: { general: { x: 1.6, y: 1.9, z: -1.2, yaw: -0.12, rise: 0.42 }, medio: { x: 0.1, y: 1.6, z: 1.8, yaw: 0, rise: 0.34 } }, push: 0.9,
  draw(s, f, t, time) {
    if (f.night) { s.sky('#080c20', '#2a2f5a'); stars(s); } else s.sky('#5aa7e0', '#d3ecfa');
    skyline(s, 60, f.night ? '#141a35' : '#8fb0c9', f.night ? '#f5c969' : '#cfe3ef');
    s.floor(-60, 60, -2, 60, f.night ? '#2a2f3d' : '#717a88'); s.floor(-2.6, 2.6, -2, 15, f.night ? '#3a4052' : '#99a2b0', 0.005);
    tower(s, -15, 24, 15, f.night === true); tower(s, 15, 24, 15, f.night === true);
    // Fachada curva, a tramos, con los colores del club.
    s.wall(-17, 17, 0, 9, 18, f.night ? '#4b5470' : '#c7cfda'); s.wall(-17, 17, 7.6, 9, 17.98, f.kit.primary); s.wall(-17, 17, 7.3, 7.6, 17.97, f.kit.secondary);
    for (let i = 0; i < 12; i++) { const x = -15.6 + i * 2.8; if (Math.abs(x) < 2.6) continue; s.wall(x - 0.9, x + 0.9, 0, 3, 17.96, '#1d2233'); s.wall(x - 0.8, x + 0.8, 0, 2.9, 17.95, i % 3 ? '#ffd98a' : '#3b4460'); s.wall(x - 1, x + 1, 3.8, 6.4, 17.96, i % 2 ? tint(f.kit.primary, -0.15) : '#2a3147'); }
    s.wall(-2.4, 2.4, 0, 4.2, 17.94, '#1d2233'); s.wall(-2.1, 2.1, 0, 3.9, 17.93, '#ffe2a0'); s.glow([0, 2, 17.8], 4, 'rgba(255,220,150,.4)');
    s.shield([0, 6, 17.9], 2.5, f.kit, f.crest);
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
      const [x, z] = [side * (3.4 + (i % 2) * 0.7), 6 + i * 1.3];
      s.extra(i + (side > 0 ? 20 : 0), x, z, f.kit, time, { left: side > 0, pose: i % 3 === 0 ? 'saltos' : i % 3 === 1 ? 'aplaude' : 'saludo' });
      s.box(side * 2.85, z - 0.5, 0.06, 1.2, 0.95, '#c3cad6');
    }
    const drive = ease(t / 1.6);
    car(s, -9 + 6.2 * drive, 9.4, '#1c2236');
    s.later(5.5, () => flashes(s, [[-3.3, 1.5, 6.4], [3.4, 1.55, 6.6], [-3.6, 1.45, 8.6], [3.7, 1.5, 9]], time, 0.8));
  },
};

/** El túnel: la cámara anda con ellos. */
export const pasillo: SetDef = {
  marks: [{ x: -0.55, z: 4.4 }, { x: 0.65, z: 4.7 }, { x: 0, z: 6.4 }, { x: 1, z: 6.2 }],
  cam: { general: { x: 0.35, y: 1.75, z: 0.4, yaw: -0.05, rise: 0.36 }, medio: { x: -0.1, y: 1.6, z: 1.7, yaw: 0, rise: 0.33 } }, push: 0.2,
  draw(s, f, _t, time) {
    const go = time * 1.25;
    s.floor(-2, 2, -1, 40, '#1b2130', 3); s.floor(-2, 2, -1, 40, '#3a4254');
    s.side(-2, 0, 3, -1, 40, '#d8dde6'); s.side(2, 0, 3, -1, 40, '#c4cbd8');
    s.side(-1.99, 0, 1, -1, 40, f.kit.primary); s.side(1.99, 0, 1, -1, 40, tint(f.kit.primary, -0.18)); s.side(-1.985, 1, 1.09, -1, 40, f.kit.secondary); s.side(1.985, 1, 1.09, -1, 40, f.kit.secondary);
    s.wall(-2, 2, 0, 3, 40, '#eafff0'); s.glow([0, 1.4, 38], 9, 'rgba(230,255,235,.55)');
    for (let i = 11; i >= 0; i--) {
      const z = i * 3.2 - go % 3.2 + 0.6;
      const n = i + Math.floor(go / 3.2);
      if (z < 0.7) continue;
      lamp(s, 0, 2.97, z, 0.6);
      s.floor(-2, 2, z, z + 0.05, '#2f3646', 0.005);
      // Fotos de otras épocas y camisetas enmarcadas.
      if (n % 2) { s.side(-1.97, 1.35, 2.35, z, z + 1.3, GOLD); s.side(-1.96, 1.42, 2.28, z + 0.08, z + 1.22, ['#6d7f94', '#7a6a55', '#55705f'][n % 3]!); s.side(-1.95, 1.42, 1.7, z + 0.08, z + 1.22, '#3f7d4f'); }
      else s.shirt([-1.95, 1.8, z + 0.6], 0.8, f.kit, String(n % 11 + 1), true);
      if (n % 3 === 0) { s.side(1.97, 0, 2.2, z, z + 1, '#59637a'); s.side(1.96, 0.05, 2.12, z + 0.06, z + 0.94, '#8b95ab'); } else s.shield([1.95, 1.85, z + 0.6], 0.7, f.kit, f.crest, true);
    }
  },
};

/** Campo de entrenamiento, de mañana. */
export const campo: SetDef = {
  marks: [{ x: -0.7, z: 5 }, { x: 0.95, z: 5.2, left: true }, { x: -2.2, z: 6 }, { x: 2.3, z: 6.2, left: true }],
  cam: { general: { x: 1.3, y: 2, z: -0.8, yaw: -0.1, rise: 0.38 }, medio: { x: 0.1, y: 1.6, z: 1.2, yaw: 0, rise: 0.33 } }, push: 0.7,
  draw(s, f, _t, time) {
    s.sky(f.rain ? '#5a6675' : '#4d9fdc', f.rain ? '#98a4b0' : '#d9f0fb');
    if (!f.rain) for (let i = 0; i < 5; i++) { const x = ((seat(i) * 1.4 + time * 0.006) % 1.3 - 0.15) * s.width; const y = s.height * (0.05 + seat(i + 5) * 0.14); s.c.fillStyle = 'rgba(255,255,255,.8)'; s.c.fillRect(x, y, 90, 13); s.c.fillRect(x + 18, y - 10, 46, 12); }
    for (let i = 0; i < 26; i++) { const x = -39 + i * 3; const y = 4 + seat(i) * 2.5; s.wall(x - 1.8, x + 1.8, 1.2, y, 46, i % 2 ? '#2f6b45' : '#377a4e'); s.wall(x - 0.2, x + 0.2, 0, 1.2, 46, '#5b4030'); }
    s.floor(-60, 60, -2, 46, '#3f9a52'); for (let i = 0; i < 10; i += 2) s.floor(-60, 60, i * 4.6, i * 4.6 + 4.6, '#48a65c', 0.003);
    s.wall(-12, -4, 0, 3.4, 40, '#e8ebf0'); s.wall(-12, -4, 2.8, 3.4, 39.9, f.kit.primary); s.sign('CIUDAD DEPORTIVA', [-8, 2, 39.8], 0.7, '#27304a', 7);
    s.floor(-30, 30, 12, 12.12, '#ffffffcc', 0.006); s.floor(-6, -5.9, 12, 26, '#ffffffcc', 0.006); s.floor(6, 6.1, 12, 26, '#ffffffcc', 0.006);
    for (const x of [-3.6, 3.6]) s.wall(x - 0.08, x + 0.08, 0, 2.44, 26, '#fff'); s.wall(-3.6, 3.6, 2.36, 2.5, 26, '#fff'); s.wall(-3.55, 3.55, 0, 2.36, 26.5, 'rgba(255,255,255,.18)');
    for (let i = 0; i < 7; i++) { const way = i % 2 ? 1 : -1; const x = ((seat(i) * 16 + time * 2.4 * (0.7 + seat(i + 3) * 0.5)) % 16 - 8) * way; s.human({ id: `e${i}`, look: { skin: i % 6, hair: (i * 3) % 7, hairColor: i % 5 }, wear: 'corto', jersey: i * 3 + 2 }, x, 11 + i * 1.6, f.kit, time + i, { walk: 5, left: way < 0 }); }
    for (let i = 0; i < 6; i++) { const [x, z] = [-3.4 + i * 1.35, 8 + (i % 2) * 0.8]; s.later(z, () => { s.face([[x - 0.14, 0, z], [x + 0.14, 0, z], [x, 0.36, z]], '#ff8a2a'); s.wall(x - 0.07, x + 0.07, 0.13, 0.19, z - 0.01, '#fff'); }, x); }
    if (f.rain) rain(s, time);
  },
};
function rain(s: Parameters<SetDef['draw']>[0], time: number): void {
  const { c, width: w, height: h } = s;
  c.strokeStyle = 'rgba(190,210,240,.4)'; c.lineWidth = 1.5; c.beginPath();
  for (let i = 0; i < 90; i++) { const x = seat(i) * w * 1.1; const y = ((seat(i + 100) + time * (1.5 + seat(i + 30) * 0.6)) % 1.1) * h; c.moveTo(x, y); c.lineTo(x - 4, y + 20); }
  c.stroke();
}

/** Sobre el césped, con la grada llena. */
export const estadio: SetDef = {
  marks: [{ x: 0, z: 5.6 }, { x: 1.6, z: 5.9, left: true }, { x: -1.6, z: 5.9 }, { x: 3, z: 6.6, left: true }, { x: -3, z: 6.6 }, { x: 4.2, z: 7.4, left: true }, { x: -4.2, z: 7.4 }],
  cam: { general: { x: -1.6, y: 1.35, z: -1.4, yaw: 0.14, rise: 0.46 }, medio: { x: 0.2, y: 1.5, z: 1.2, yaw: 0, rise: 0.38 } }, push: 0.9,
  draw(s, f, _t, time) {
    s.sky(f.night === false ? '#5aa7e0' : '#070b1e', f.night === false ? '#cfeafa' : '#27305e');
    const wild = f.sound === 'ovacion' || f.confetti === true;
    tower(s, -24, 44, 21, f.night !== false); tower(s, 24, 44, 21, f.night !== false);
    s.wall(-50, 50, 15.5, 17, 41, tint(f.kit.primary, -0.35)); stand(s, -50, 50, 9, 6.6, 40, f.kit, time, wild); s.wall(-50, 50, 8.1, 9, 39, f.kit.primary); s.sign(f.crest, [0, 8.55, 38.9], 0.75, f.kit.text, 20); stand(s, -50, 50, 1.2, 6.9, 34, f.kit, time + 0.35, wild);
    for (let i = 0; i < 12; i++) { s.wall(-36 + i * 6, -30.1 + i * 6, 0, 1.2, 33, i % 3 ? '#121a33' : f.kit.primary); s.sign(['DORSAL', 'RADIO GRADA', f.crest][i % 3]!, [-33 + i * 6, 0.6, 32.9], 0.6, '#fff', 5); }
    s.floor(-60, 60, -2, 33, '#2f8a48'); for (let i = 0; i < 8; i += 2) s.floor(-60, 60, i * 4.2 - 2, i * 4.2 + 2.2, '#38974f', 0.003);
    s.floor(-60, 60, 9, 9.12, '#ffffffbb', 0.006);
    if (f.night !== false) { s.glow([-9, 12, 30], 16, 'rgba(255,248,215,.1)'); s.glow([9, 12, 30], 16, 'rgba(255,248,215,.1)'); }
    s.later(20, () => flashes(s, Array.from({ length: 12 }, (_, i): P3 => [-26 + i * 4.8, 3 + seat(i) * 10, 33]), time, wild ? 0.7 : 0.92));
    if (f.rain) rain(s, time);
  },
};

/** La calle, de noche, con el estadio detrás. */
export const calle: SetDef = {
  marks: [{ x: -0.4, z: 5 }, { x: 1.2, z: 5.3, left: true }, { x: -2, z: 6 }],
  cam: { general: { x: 1.8, y: 1.6, z: -1, yaw: -0.18, rise: 0.4 }, medio: { x: 0.2, y: 1.55, z: 1.3, yaw: 0, rise: 0.34 } }, push: 0.8,
  draw(s, f, _t, time) {
    s.sky('#070a18', '#232a4d'); if (!f.rain) stars(s, 30);
    skyline(s, 55, '#12172e', '#d9a955');
    s.wall(-20, 6, 0, 8, 30, '#1c2340'); s.wall(-20, 6, 7, 8, 29.9, tint(f.kit.primary, -0.4)); tower(s, -17, 32, 12, false); s.shield([-7, 4.5, 29.8], 2.4, f.kit, f.crest);
    s.floor(-60, 60, -2, 55, '#1d2230'); s.floor(-60, 60, 7.4, 9, '#3a4052', 0.01); s.floor(-60, 60, 7.3, 7.4, '#59617a', 0.02);
    for (let i = -4; i < 6; i++) s.floor(i * 3, i * 3 + 1.4, 12, 12.2, '#c9cfdd', 0.01);
    for (const x of [-4, 3.4]) { s.box(x, 8, 0.12, 0.12, 4.2, '#3a4159'); s.later(7.9, () => { s.wall(x - 0.05, x + 0.75, 4.15, 4.27, 8, '#3a4159'); s.wall(x + 0.4, x + 0.8, 4.02, 4.15, 7.99, '#ffe9b0'); s.glow([x + 0.6, 4, 7.9], 3, 'rgba(255,220,150,.35)'); s.c.fillStyle = 'rgba(255,220,150,.08)'; }, x); s.glow([x + 0.6, 0.05, 7.6], 2.2, 'rgba(255,220,150,.16)'); }
    const pass = (time * 7) % 60 - 30; car(s, pass, 13, '#6b2230');
    if (f.rain) { rain(s, time); for (let i = 0; i < 6; i++) { const p = s.at([-3 + i * 1.3, 0.01, 4 + i % 3]); if (p) { const k = (time * 1.4 + seat(i)) % 1; s.c.strokeStyle = `rgba(190,210,240,${0.4 * (1 - k)})`; s.c.lineWidth = 1.5; s.c.beginPath(); s.c.ellipse(p.x, p.y, p.k * 0.3 * k, p.k * 0.09 * k, 0, 0, 7); s.c.stroke(); } } }
  },
};

/** La cancha del barrio. */
export const barrio: SetDef = {
  marks: [{ x: -0.7, z: 5 }, { x: 0.95, z: 5.2, left: true }, { x: -2.3, z: 6 }, { x: 2.4, z: 6.2, left: true }],
  cam: { general: { x: -1.5, y: 1.8, z: -1, yaw: 0.14, rise: 0.4 }, medio: { x: 0.1, y: 1.55, z: 1.2, yaw: 0, rise: 0.34 } }, push: 0.8,
  draw(s, f, _t, time) {
    s.sky('#e8935a', '#ffd9a0'); s.glow([9, 9, 50], 10, 'rgba(255,240,200,.7)');
    for (let i = 0; i < 9; i++) { const x = -27 + i * 6; const tall = 7 + seat(i) * 6; s.wall(x, x + 5.6, 0, tall, 24, ['#b5654a', '#c9875b', '#8f6a5e', '#a87a62'][i % 4]!); for (let k = 0; k < 12; k++) { const [wx, wy] = [x + 0.6 + (k % 4) * 1.25, 2 + Math.floor(k / 4) * 2.1]; if (wy > tall - 1) continue; s.wall(wx, wx + 0.75, wy, wy + 1.1, 23.98, seat(i * 13 + k) > 0.6 ? '#ffe6a0' : '#4b3a3f'); if (k % 5 === 0) { s.wall(wx - 0.1, wx + 0.9, wy - 0.35, wy - 0.05, 23.97, ['#e84f4f', '#4f8fe8', '#f3ecd9'][k % 3]!); } } }
    s.floor(-60, 60, -2, 24, '#8b8f94'); s.floor(-6, 6, 2, 15, '#6f9e8d', 0.005); s.floor(-6, 6, 8.4, 8.5, '#f3ecd9', 0.008); s.floor(-6, -5.9, 2, 15, '#f3ecd9', 0.008); s.floor(5.9, 6, 2, 15, '#f3ecd9', 0.008);
    s.wall(-9, 9, 0, 1.9, 16, '#c9b49a'); for (const [x, c, w] of [[-6.5, '#d9443a', 'BARRIO'], [-1.8, '#2f6fd6', 'DORSAL'], [3.4, '#3f9a52', 'AQUÍ NACIÓ']] as const) s.sign(w, [x + 0.9, 0.95, 15.98], 1, c, 4.4);
    for (let i = 0; i < 19; i++) s.wall(-9 + i, -8.96 + i, 1.9, 4, 16, '#7d838c'); s.wall(-9, 9, 3.95, 4.02, 16, '#7d838c');
    for (const x of [-1.6, 1.6]) s.wall(x - 0.06, x + 0.06, 0, 2, 14.6, '#fff'); s.wall(-1.6, 1.6, 1.94, 2.06, 14.6, '#fff');
    for (let i = 0; i < 5; i++) { const way = i % 2 ? 1 : -1; const x = ((seat(i) * 8 + time * 2) % 8 - 4) * way; s.extra(i + 50, x, 9.6 + i, f.kit, time + i, { walk: 4.5, left: way < 0, big: 0.86 }); }
    for (let i = 0; i < 4; i++) s.extra(i + 60, i < 2 ? -5.2 - i * 0.8 : 4.6 + i * 0.6, 7.4 + i * 0.7, f.kit, time, { left: i > 1, pose: i % 2 ? 'aplaude' : 'saludo' });
  },
};

/** Dentro del autobús del equipo. */
export const bus: SetDef = {
  marks: [{ x: -0.3, z: 4.2 }, { x: 0.45, z: 4.9, left: true }],
  cam: { general: { x: 0, y: 1.7, z: 0, yaw: 0, rise: 0.36 }, medio: { x: 0, y: 1.65, z: 1.1, yaw: 0, rise: 0.33 } }, push: 0.4,
  draw(s, f, _t, time) {
    const jolt = Math.sin(time * 7) * 0.006 + Math.sin(time * 2.3) * 0.008; s.cam.y += jolt;
    s.floor(-1.5, 1.5, -1, 13, '#d5dae3', 2.35); s.floor(-1.5, 1.5, -1, 13, '#2a3040');
    s.side(-1.5, 0, 2.35, -1, 13, '#c3cad6'); s.side(1.5, 0, 2.35, -1, 13, '#b4bccb'); s.side(-1.49, 0.7, 0.85, -1, 13, f.kit.primary); s.side(1.49, 0.7, 0.85, -1, 13, f.kit.primary);
    for (const x of [-1.48, 1.48]) for (let i = 5; i >= 0; i--) {
      const z = i * 2.1 + 0.6; s.side(x, 0.95, 1.85, z, z + 1.8, f.night === false ? '#a9d8f2' : '#0c1330');
      // Las luces de la carretera pasan de largo.
      for (let k = 0; k < 2; k++) { const at = z + 1.8 - ((time * 5 + k * 0.9 + i * 0.4) % 1.8); if (f.night === false) s.side(x * 0.998, 0.95, 1.25, Math.max(z, at - 0.5), at, '#4f9a5c'); else s.side(x * 0.998, 1.4, 1.47, Math.max(z, at - 0.35), at, '#ffd98a'); }
    }
    s.wall(-1.5, 1.5, 0, 2.35, 13, '#59637a'); s.wall(-1.2, 1.2, 0.9, 2.1, 12.9, f.night === false ? '#cfeafa' : '#141c40'); s.floor(-0.2, 0.2, -1, 13, '#ffd98a55', 2.34);
    for (let i = 5; i >= 0; i--) for (const side of [-1, 1]) { const [x, z] = [side * 0.98, 3.2 + i * 1.5]; s.box(x, z + 0.5, 0.78, 0.16, 1.12, f.kit.primary); s.box(x, z + 0.48, 0.6, 0.02, 0.22, '#f1f4f8', 0.9); if (seat(i * 2 + side + 3) > 0.25) s.extra(i * 2 + side + 70, x, z + 0.75, f.kit, time, { back: true, y: -0.35, color: f.kit.primary }); }
  },
};

/** Llegadas del aeropuerto, con la afición esperando. */
export const aeropuerto: SetDef = {
  marks: [{ x: -0.6, z: 5.4 }, { x: 0.9, z: 5.6, left: true }, { x: -2, z: 6.4 }],
  cam: { general: { x: 1.4, y: 1.9, z: -0.8, yaw: -0.12, rise: 0.38 }, medio: { x: 0.1, y: 1.6, z: 1.5, yaw: 0, rise: 0.33 } }, push: 0.8,
  draw(s, f, _t, time) {
    room(s, 8, 5, 13, { wall: '#aebccd', side: '#9aa9bc', floor: '#c4ccd6', roof: '#dfe5ec' });
    s.wall(-7.4, 7.4, 0.5, 4.4, 12.98, f.night ? '#111a38' : '#9bd1f2'); s.wall(-7.4, 7.4, 0.5, 1.2, 12.97, f.night ? '#1c2440' : '#87959f');
    const fly = -9 + (time * 0.8) % 20; s.wall(fly, fly + 4.6, 1.5, 2.1, 12.96, '#fff'); s.face([[fly + 0.2, 2.1, 12.95], [fly + 0.9, 2.1, 12.95], [fly + 0.1, 3, 12.95], [fly - 0.2, 3, 12.95]], f.kit.primary); s.face([[fly + 1.8, 1.8, 12.94], [fly + 3, 1.8, 12.94], [fly + 1.6, 1.1, 12.94]], '#c3cad6'); for (let i = 0; i < 8; i++) s.wall(fly + 1 + i * 0.4, fly + 1.18 + i * 0.4, 1.75, 1.92, 12.94, '#4d6a8c');
    for (let i = 0; i < 6; i++) s.wall(-7.4 + i * 2.96, -7.3 + i * 2.96, 0.5, 4.4, 12.93, '#e9eef4');
    s.wall(-2.6, 2.6, 3.3, 4.1, 9, '#14213f'); s.sign('LLEGADAS', [0, 3.7, 8.99], 0.5, '#ffd23f', 4.6); for (const x of [-3, 0, 3]) lamp(s, x, 4.95, 5, 0.8);
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) s.extra(i + (side > 0 ? 30 : 10), side * (2.9 + (i % 2) * 0.7), 5.2 + i * 1.1, f.kit, time, { left: side > 0, pose: i % 2 ? 'saltos' : 'aplaude' });
    s.later(6.6, () => { s.wall(-4.6, -2.3, 1.95, 2.6, 7, '#fff'); s.sign('¡TE QUEREMOS!', [-3.45, 2.27, 6.99], 0.3, f.kit.primary === '#ffffff' ? '#d9443a' : f.kit.primary, 2.1); }, -3.4);
    s.later(5, () => flashes(s, [[-3.1, 1.5, 5.3], [3.2, 1.5, 5.5], [3.6, 1.6, 7]], time, 0.8));
  },
};
