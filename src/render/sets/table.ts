import { GOLD, seat } from '../backdrop.ts';
import { tint } from '../space.ts';
import { flashes, room, type SetDef } from './kit.ts';

/** Sala de reuniones en un piso alto: mesa larga, papeles y la ciudad detrás. */
export const mesa: SetDef = {
  marks: [{ x: -1.5, z: 5.1 }, { x: 1.5, z: 5.1, left: true }, { x: -2.6, z: 5.7 }, { x: 2.6, z: 5.7, left: true }],
  cam: { general: { x: 0.8, y: 2.05, z: -0.4, yaw: -0.1, rise: 0.33 }, medio: { x: -0.9, y: 1.65, z: 1.5, yaw: 0.04, rise: 0.33 } }, push: 0.3,
  draw(s, f, _t, time) {
    room(s, 4.4, 3.3, 7.8, { wall: '#232a3d', side: '#1c2233', floor: '#3a4157', roof: '#121625' });
    // Ventanal corrido: la ciudad, de día o de noche.
    s.wall(-3.9, 3.9, 0.7, 2.95, 7.77, '#0d111c'); s.wall(-3.8, 3.8, 0.8, 2.85, 7.76, f.night ? '#0e1836' : '#9fd0ef');
    for (let i = 0; i < 16; i++) {
      const [x, tall] = [-3.75 + i * 0.47, 0.35 + seat(i) * 1.15];
      s.wall(x, x + 0.4, 0.8, 0.8 + tall, 7.75, f.night ? '#1b2747' : '#6f8fae');
      if (f.night) for (let k = 0; k < 4; k++) if (seat(i * 7 + k) > 0.45) s.wall(x + 0.07 + (k % 2) * 0.16, x + 0.15 + (k % 2) * 0.16, 0.9 + (k >> 1) * 0.28, 1.02 + (k >> 1) * 0.28, 7.74, '#ffe29a');
    }
    for (const x of [-1.95, 0, 1.95]) s.wall(x - 0.035, x + 0.035, 0.7, 2.95, 7.73, '#0d111c');
    // Reloj de pared: el tiempo corre.
    s.shield([-4.3, 2.35, 6.9], 0.8, f.kit, f.crest, true);
    s.glow([0, 3.2, 5], 2.4, 'rgba(255,240,205,.2)'); s.wall(-1.5, 1.5, 3.05, 3.12, 5.1, '#f7ecd0');
    // La mesa pasa por delante de los dos.
    s.later(4.4, () => {
      s.solid(0, 4.4, 4.6, 0.9, 0.09, '#8a5b3b', 0.72); s.wall(-2.1, 2.1, 0, 0.72, 4.2, '#4c3122');
      for (const [x, w] of [[-0.95, 0.42], [-0.4, 0.3], [0.75, 0.42]] as const) s.wall(x, x + w, 0.815, 0.835, 4.02, '#f6f1e2');
      for (const x of [-1.55, 1.4]) { s.wall(x, x + 0.12, 0.81, 0.96, 4.03, '#eef2f8'); s.wall(x + 0.02, x + 0.1, 0.92, 0.95, 4.02, '#5b3a22'); }
      s.wall(0.12, 0.17, 0.81, 1.04, 4.05, '#9ad2e8'); s.wall(0.28, 0.33, 0.81, 1.04, 4.05, '#9ad2e8');
      if (!f.night && Math.floor(time / 9) % 2) s.glow([0.2, 1, 4.05], 0.35, 'rgba(255,255,255,.35)');
    });
  },
};

/** Gala del sorteo: bombos de cristal, atriles y la pantalla enorme. */
export const sorteo: SetDef = {
  marks: [{ x: -1.35, z: 5.6 }, { x: 1.35, z: 5.6, left: true }, { x: 2.7, z: 6.2, left: true }, { x: -2.7, z: 6.2 }],
  cam: { general: { x: 0, y: 1.9, z: -1.4, yaw: 0, rise: 0.36 }, medio: { x: 0, y: 1.65, z: 1, yaw: 0, rise: 0.36 } }, push: 0.6,
  draw(s, f, t, time) {
    room(s, 6, 4.6, 9, { wall: '#0b1030', side: '#090d26', floor: '#131a45', roof: '#05071a' });
    for (let i = 0; i < 9; i++) s.glow([-5 + i * 1.25, 4.3, 8.7], 0.9, 'rgba(120,160,255,.22)');
    s.wall(-3.4, 3.4, 1.2, 4.1, 8.9, '#22307a'); s.wall(-3.3, 3.3, 1.3, 4, 8.88, '#0d1547');
    s.sign('SORTEO', [0, 3.25, 8.85], 0.62, '#ffffff', 5.6); s.sign('LA GRAN NOCHE', [0, 2.4, 8.85], 0.42, GOLD, 5.6);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + time * 0.2; s.wall(Math.cos(a) * 2.9 - 0.04, Math.cos(a) * 2.9 + 0.04, 2.65 + Math.sin(a) * 1.15, 2.73 + Math.sin(a) * 1.15, 8.84, GOLD); }
    s.solid(0, 7.4, 1, 0.6, 1, '#1b256b'); s.wall(-0.16, 0.16, 1, 1.12, 7.1, '#8c6a1d'); s.wall(-0.24, 0.24, 1.12, 1.75, 7.1, '#dfe6ee'); s.wall(-0.42, -0.24, 1.3, 1.65, 7.1, '#b9c4d2'); s.wall(0.24, 0.42, 1.3, 1.65, 7.1, '#b9c4d2'); s.glow([0, 1.5, 7], 0.9, 'rgba(255,255,255,.3)');
    // Bombos con las bolas dando vueltas.
    s.later(4.7, () => {
      s.solid(0, 4.7, 4.4, 0.5, 0.75, tint(f.kit.primary, -0.25));
      for (let b = 0; b < 4; b++) {
        const x = -1.65 + b * 1.1;
        s.glow([x, 1.05, 4.5], 0.52, 'rgba(190,220,255,.3)');
        for (let i = 0; i < 7; i++) { const a = time * (1.6 + b * 0.2) + i * 0.9; const r = 0.1 + (i % 3) * 0.09; s.glow([x + Math.cos(a) * r * 1.6, 1 + Math.sin(a * 1.3) * r, 4.48], 0.085, ['#ffffff', GOLD, '#9ad2ff'][i % 3]!); }
        s.wall(x - 0.34, x + 0.34, 0.75, 0.8, 4.44, GOLD);
      }
    });
    flashes(s, [[-4.6, 1.4, 7], [4.6, 1.7, 7.4], [-3.9, 2.2, 8], [4.1, 1.2, 6.4]], time + t, 0.9);
  },
};
