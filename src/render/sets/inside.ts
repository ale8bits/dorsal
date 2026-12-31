import { GOLD, seat } from '../backdrop.ts';
import { tint } from '../space.ts';
import { flashes, lamp, room, type SetDef } from './kit.ts';

/** Despacho del presidente: el escudo, las copas y el estadio por la ventana. */
export const despacho: SetDef = {
  marks: [{ x: -0.75, z: 5.7 }, { x: 1.05, z: 4.5, left: true }, { x: -2.3, z: 5.2 }, { x: 2.3, z: 5, left: true }],
  cam: { general: { x: 1.2, y: 1.9, z: -0.2, yaw: -0.16, rise: 0.33 }, medio: { x: 0.35, y: 1.6, z: 1.1, yaw: -0.05, rise: 0.31 } }, push: 0.5,
  draw(s, f) {
    room(s, 4, 3.3, 7.6, { wall: '#3b2a22', side: '#30211b', floor: '#54392a', roof: '#241812' });
    for (let i = 0; i < 9; i++) s.wall(-4 + i * 0.9, -3.95 + i * 0.9, 0, 3.3, 7.59, '#2a1d18');
    s.floor(-2.6, 2.6, 3.4, 7.2, tint(f.kit.primary, -0.45), 0.01); s.floor(-2.45, 2.45, 3.55, 7.05, tint(f.kit.primary, -0.25), 0.012);
    s.glow([-0.75, 2.35, 7.5], 2.3, 'rgba(255,226,160,.35)'); s.shield([-0.75, 2.4, 7.55], 1.15, f.kit, f.crest);
    // Ventanal al estadio.
    s.wall(1.1, 3.5, 0.9, 2.9, 7.57, '#14161b'); s.wall(1.17, 3.43, 0.97, 2.83, 7.56, f.night ? '#0d1734' : '#8cc4ee');
    s.wall(1.3, 3.3, 1.25, 1.75, 7.55, f.night ? '#28324f' : '#7687a5'); s.wall(1.4, 3.2, 1.6, 1.68, 7.54, f.kit.primary); s.wall(1.17, 3.43, 0.97, 1.25, 7.54, f.night ? '#0a2417' : '#3f8a4f');
    for (const x of [1.45, 3.12]) { s.wall(x, x + 0.03, 1.6, 2.3, 7.54, '#56617f'); s.wall(x - 0.1, x + 0.13, 2.3, 2.4, 7.54, '#fff7d6'); if (f.night) s.glow([x, 2.35, 7.5], 0.5, 'rgba(255,246,205,.5)'); }
    s.wall(2.27, 2.33, 0.9, 2.9, 7.53, '#14161b');
    // Vitrina.
    s.wall(-3.7, -2, 0.7, 2.9, 7.57, '#14161b'); s.wall(-3.64, -2.06, 0.76, 2.84, 7.56, '#1c1414'); s.glow([-2.85, 2, 7.5], 1, 'rgba(255,220,140,.3)');
    for (let r = 0; r < 3; r++) { const y = 0.86 + r * 0.68; s.wall(-3.64, -2.06, y - 0.05, y, 7.55, '#8d6a4a'); for (let i = 0; i < 4; i++) { const x = -3.42 + i * 0.38; const c = seat(i + r * 5) > 0.4 ? GOLD : '#dfe6ee'; s.wall(x - 0.09, x + 0.09, y + 0.2, y + 0.42, 7.54, c); s.wall(x - 0.03, x + 0.03, y + 0.06, y + 0.2, 7.54, c); s.wall(x - 0.08, x + 0.08, y, y + 0.06, 7.54, '#2b2f38'); } }
    s.shirt([3.98, 2, 5], 0.9, f.kit, '10', true);
    // Mesa, delante del presidente.
    s.box(-0.75, 4.75, 2.6, 0.7, 0.78, '#6b4630'); s.later(4.7, () => { s.wall(-1.9, 0.4, 0.12, 0.66, 4.745, '#5a3a27'); s.wall(-1.15, -0.75, 0.8, 0.83, 5, '#f3ecd9'); s.solid(-0.1, 4.95, 0.35, 0.05, 0.26, '#1a1f2b', 0.78); }, -0.75);
  },
};

/** Sala de prensa: la mesa con micrófonos, el panel y los periodistas de espaldas. */
export const prensa: SetDef = {
  marks: [{ x: 0, z: 6.1 }, { x: 1.5, z: 6.1, left: true }, { x: -1.5, z: 6.1 }, { x: -2.5, z: 4.6 }],
  cam: { general: { x: 0.9, y: 2.15, z: -0.9, yaw: -0.1, rise: 0.36 }, medio: { x: -0.5, y: 1.75, z: 1.9, yaw: 0.08, rise: 0.33 } }, push: 0.45,
  draw(s, f, _t, time) {
    room(s, 4.6, 3.4, 7.6, { wall: '#1b2030', side: '#171b29', floor: '#2a2f3f', roof: '#0f121c' });
    s.wall(-3.2, 3.2, 0.3, 3, 7.2, f.kit.primary);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { const [x, y] = [-2.8 + i * 0.8, 0.62 + r * 0.7]; if ((i + r) % 2) s.shield([x, y, 7.18], 0.42, f.kit, f.crest); else s.sign('DORSAL', [x, y, 7.18], 0.15, f.kit.text, 0.6); }
    for (const x of [-2.4, 0, 2.4]) lamp(s, x, 3.36, 4.4);
    s.box(0, 5.2, 4.6, 0.6, 0.8, '#20273a'); s.later(5.15, () => { s.wall(-2.3, 2.3, 0.62, 0.8, 5.19, f.kit.secondary); s.sign('CONFERENCIA DE PRENSA', [0, 0.4, 5.18], 0.2, '#dfe4f3', 3.6); });
    s.later(5.12, () => {
      for (const x of [-0.42, -0.26, -0.1, 0.1, 0.26, 0.42]) { s.wall(x - 0.012, x + 0.012, 0.8, 1.02, 5.3, '#0d1018'); s.wall(x - 0.05, x + 0.05, 1, 1.13, 5.29, ['#d9443a', '#3cb8ff', '#ffd23f', '#1d2233', '#37b26c', '#e83e8c'][Math.round((x + 0.42) * 6) % 6]!); }
      for (const x of [-1.3, 0.75, 1.9]) { s.wall(x, x + 0.08, 0.8, 1.05, 5.4, '#a8d8f0'); s.wall(x, x + 0.08, 1.05, 1.09, 5.4, '#2f6fd6'); }
    });
    // Tres filas de periodistas, de espaldas.
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const [x, z] = [-3.1 + i * 1.24 + r * 0.5, 3.5 - r * 1.3]; s.extra(i + r * 6 + 3, x, z, f.kit, time, { back: true, y: -0.62 }); s.box(x, z - 0.4, 0.62, 0.08, 0.72, '#10131d'); }
    s.later(3, () => flashes(s, [[-3.3, 1.5, 3.4], [-1.9, 1.35, 3.4], [2.1, 1.5, 3.4], [3.2, 1.4, 3.4], [-2.6, 1.3, 2.2], [2.8, 1.35, 2.2]], time));
  },
};

/** Vestuario: taquillas con las camisetas colgadas, bancos y la pizarra. */
export const vestuario: SetDef = {
  marks: [{ x: -0.6, z: 5 }, { x: 0.95, z: 5.1, left: true }, { x: -2.2, z: 6.1 }, { x: 2.2, z: 6.2, left: true }],
  cam: { general: { x: -1.3, y: 1.95, z: -0.5, yaw: 0.17, rise: 0.34 }, medio: { x: 0.2, y: 1.6, z: 1.3, yaw: 0, rise: 0.32 } }, push: 0.5,
  draw(s, f, _t, time) {
    room(s, 4.2, 3.1, 7.8, { wall: '#dfe4ea', side: '#c5ccd6', floor: '#5a6474', roof: '#eef1f4' });
    s.wall(-4.2, 4.2, 2.5, 2.75, 7.79, f.kit.primary); s.side(-4.19, 2.5, 2.75, -3, 7.8, tint(f.kit.primary, -0.2)); s.side(4.19, 2.5, 2.75, -3, 7.8, tint(f.kit.primary, -0.2));
    for (let i = 0; i < 9; i++) { const x = -3.7 + i * 0.93; s.wall(x - 0.43, x + 0.43, 0.45, 2.4, 7.77, '#8a6246'); s.wall(x - 0.37, x + 0.37, 0.52, 2.33, 7.76, '#3a2a20'); s.shirt([x, 1.55, 7.74], 0.78, f.kit, String([1, 4, 5, 3, 2, 8, 10, 7, 9][i])); s.wall(x - 0.3, x + 0.3, 2.1, 2.2, 7.74, '#e9dfcb'); }
    s.shield([0, 2.78, 7.7], 0.5, f.kit, f.crest);
    lamp(s, -1.8, 3.08, 4); lamp(s, 1.8, 3.08, 4);
    s.box(0, 7.1, 8, 0.4, 0.45, '#7b5638');
    for (let i = 0; i < 7; i++) if (i !== 3) s.human({ id: `j${i}`, look: { skin: Math.floor(seat(i + 5) * 6), hair: Math.floor(seat(i + 45) * 7), hairColor: Math.floor(seat(i + 85) * 5) }, wear: 'corto', jersey: [4, 5, 3, 0, 8, 7, 11][i]! }, -3.6 + i * 1.2, 6.95, f.kit, time + i, { pose: 'sentado', left: i > 3, y: 0.1 });
    // Pizarra con el once.
    s.later(6.2, () => {
      s.wall(2.35, 4, 0.95, 2.3, 6.2, '#14161b'); s.wall(2.42, 3.93, 1.02, 2.23, 6.19, '#1f6b45'); s.wall(2.42, 3.93, 1.62, 1.635, 6.18, '#ffffff88');
      for (let i = 0; i < 9; i++) s.wall(2.6 + (i % 3) * 0.5, 2.7 + (i % 3) * 0.5, 1.15 + Math.floor(i / 3) * 0.37, 1.25 + Math.floor(i / 3) * 0.37, 6.17, i % 4 ? '#fff' : '#ffd23f');
      s.wall(2.6, 2.66, 0, 0.95, 6.2, '#14161b'); s.wall(3.7, 3.76, 0, 0.95, 6.2, '#14161b');
    }, 3);
    s.box(0.1, 5.9, 0.5, 0.35, 0.3, '#2f5fd0'); s.box(-3.4, 4.8, 0.6, 0.4, 0.5, tint(f.kit.primary, -0.3));
  },
};

/** El salón de casa, de noche, con el teléfono a mano. */
export const casa: SetDef = {
  marks: [{ x: -0.5, z: 4.6 }, { x: 0.95, z: 4.8, left: true }, { x: -1.9, z: 5.1 }, { x: 2.2, z: 5.2, left: true }],
  cam: { general: { x: 1.1, y: 1.8, z: -0.3, yaw: -0.14, rise: 0.34 }, medio: { x: 0.2, y: 1.55, z: 1, yaw: 0, rise: 0.32 } }, push: 0.6,
  draw(s, f, _t, time) {
    room(s, 4, 2.9, 7.4, { wall: '#4b4460', side: '#3d3750', floor: '#6a4a33', roof: '#2c273c' });
    for (let i = 0; i < 8; i++) s.floor(-4 + i, -3.97 + i, 0, 7.4, '#573b28', 0.005);
    s.floor(-2.3, 2.3, 3.6, 6.4, '#8a4644', 0.01); s.floor(-2.1, 2.1, 3.8, 6.2, '#a65a52', 0.012);
    s.wall(-3.3, -1.1, 0.9, 2.5, 7.38, '#1d1826'); s.wall(-3.22, -1.18, 0.98, 2.42, 7.37, f.night === false ? '#9fd0ee' : '#101a3a');
    for (let i = 0; i < 18; i++) s.wall(-3.1 + (i % 6) * 0.32, -3 + (i % 6) * 0.32, 1.05 + Math.floor(i / 6) * 0.3, 1.18 + Math.floor(i / 6) * 0.3, 7.36, seat(i + Math.floor(time / 5)) > 0.4 ? '#ffd98a' : '#26305a');
    s.wall(-2.24, -2.18, 0.9, 2.5, 7.35, '#1d1826');
    s.wall(2.2, 3, 1.5, 2.15, 7.37, GOLD); s.wall(2.26, 2.94, 1.56, 2.09, 7.36, '#7fa66a'); s.shirt([3.98, 1.8, 5.4], 0.8, f.kit, '10', true);
    s.box(0.2, 6.3, 3.2, 0.9, 0.5, '#54628f'); s.box(0.2, 7, 3.2, 0.25, 1, '#46527a'); s.box(-1.55, 6.2, 0.3, 1, 0.72, '#46527a'); s.box(1.95, 6.2, 0.3, 1, 0.72, '#46527a');
    s.box(3, 6.2, 0.5, 0.5, 0.6, '#5c3b22'); s.later(6.1, () => { s.wall(2.97, 3.03, 0.6, 1.1, 6.4, '#caa46a'); s.face([[2.75, 1.1, 6.4], [3.25, 1.1, 6.4], [3.15, 1.45, 6.4], [2.85, 1.45, 6.4]], '#ffe6a8'); s.glow([3, 1.25, 6.3], 2.2, 'rgba(255,214,140,.4)'); }, 3);
    s.box(-3.3, 5, 0.6, 0.5, 0.45, '#3b2a22'); s.box(0.3, 3.9, 1.1, 0.45, 0.34, '#5c3b22');
  },
};

/** Consulta del médico. */
export const clinica: SetDef = {
  marks: [{ x: -0.9, z: 4.7 }, { x: 0.9, z: 4.9, left: true }, { x: 2.1, z: 5.4, left: true }],
  cam: { general: { x: -0.9, y: 1.8, z: -0.3, yaw: 0.12, rise: 0.34 }, medio: { x: 0, y: 1.55, z: 1.2, yaw: 0, rise: 0.32 } }, push: 0.4,
  draw(s, f, _t, time) {
    room(s, 3.7, 3, 7.2, { wall: '#e6f0f2', side: '#cfdfe3', floor: '#9fb6bd', roof: '#f7fbfc' });
    s.wall(-3.7, 3.7, 0.9, 1.05, 7.19, '#5bb7a5'); lamp(s, 0, 2.97, 4.2);
    s.wall(-2.9, -1.1, 1.3, 2.5, 7.18, '#14161b'); s.wall(-2.82, -1.18, 1.38, 2.42, 7.17, '#bfe6ff'); s.glow([-2, 1.9, 7.1], 1.6, 'rgba(180,225,255,.45)');
    s.wall(-2.35, -2.18, 1.45, 2.35, 7.16, '#5f7f95'); s.wall(-1.85, -1.68, 1.45, 2.35, 7.16, '#5f7f95'); s.wall(-2.42, -2.1, 1.86, 1.98, 7.15, '#d9443a88');
    s.wall(2, 2.34, 1.7, 2.04, 7.18, '#fff'); s.wall(2.13, 2.21, 1.74, 2, 7.17, '#d9443a'); s.wall(2.04, 2.3, 1.83, 1.91, 7.17, '#d9443a');
    s.box(0.9, 5.7, 2.6, 0.9, 0.62, '#f4f8f9'); s.box(1.95, 5.75, 0.45, 0.8, 0.12, '#bfd8de', 0.62); s.box(-3, 5.6, 0.8, 0.6, 0.95, '#d9e6e9');
    s.later(5.5, () => { const on = Math.floor(time * 1.2) % 2; s.wall(-3.2, -2.8, 0.98, 1.3, 5.7, '#0e1a1c'); s.wall(-3.15, -2.85, 1.12 + on * 0.04, 1.14 + on * 0.04, 5.69, '#52e08a'); }, -3);
  },
};

/** Una mesa larga y luces bajas. */
export const cena: SetDef = {
  marks: [{ x: -0.9, z: 5.9 }, { x: 0.9, z: 5.9, left: true }, { x: -2.3, z: 5.9 }, { x: 2.3, z: 5.9, left: true }],
  cam: { general: { x: 1, y: 1.95, z: -0.2, yaw: -0.1, rise: 0.35 }, medio: { x: 0, y: 1.65, z: 1.5, yaw: 0, rise: 0.33 } }, push: 0.5,
  draw(s, f, _t, time) {
    room(s, 4.4, 3.1, 7.8, { wall: '#4a2027', side: '#3a181e', floor: '#3b2a22', roof: '#1f1013' });
    for (let i = 0; i < 6; i++) s.wall(-4 + i * 1.5, -3.9 + i * 1.5, 0, 3.1, 7.79, '#6b3038');
    for (const x of [-2.6, 2.6]) { s.wall(x - 0.5, x + 0.5, 1.3, 2.3, 7.78, GOLD); s.wall(x - 0.43, x + 0.43, 1.37, 2.23, 7.77, '#26392f'); }
    s.shield([0, 1.95, 7.77], 0.8, f.kit, f.crest);
    for (const x of [-2, 0, 2]) { s.later(5.4, () => { s.wall(x - 0.01, x + 0.01, 2.4, 3.1, 5.4, '#111'); s.face([[x - 0.3, 2.2, 5.4], [x + 0.3, 2.2, 5.4], [x + 0.12, 2.42, 5.4], [x - 0.12, 2.42, 5.4]], '#d9a441'); s.glow([x, 2.15, 5.4], 1.7, 'rgba(255,205,120,.38)'); }, x); }
    for (let i = 0; i < 4; i++) s.extra(i + 20, -3.4 + i * 2.27, 6.6, f.kit, time, { y: -0.3, left: i > 1 });
    s.box(0, 4.9, 6.6, 0.8, 0.76, '#f1ece0');
    s.later(4.85, () => { for (let i = 0; i < 7; i++) { const x = -2.7 + i * 0.9; s.floor(x - 0.17, x + 0.17, 5.05, 5.35, '#ffffff', 0.78); s.wall(x + 0.25, x + 0.31, 0.78, 0.98, 5.2, '#b8263f'); s.floor(x - 0.09, x + 0.09, 5.12, 5.28, '#c98a3a', 0.79); } });
  },
};
