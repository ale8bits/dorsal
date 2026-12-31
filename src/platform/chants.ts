/** Cántico propio de cada club: siempre el mismo, sacado de su id. Melodía en grados de la escala. */
export interface Chant { root: number; beat: number; notes: [degree: number, beats: number][]; claps: number[]; length: number }
/** Moldes rítmicos de grada: sencillos, con respuesta de palmas. */
const RHYTHMS: { beats: number[]; claps: number[] }[] = [
  { beats: [1, 1, 1, 1, 1.5, 0.5, 2], claps: [8, 9, 10, 10.5, 11] },
  { beats: [1.5, 0.5, 1, 1, 1.5, 0.5, 1, 1], claps: [0, 2, 4, 6] },
  { beats: [2, 2, 1, 1, 2], claps: [8, 8.5, 9, 10, 10.5, 11] },
  { beats: [0.5, 0.5, 1, 0.5, 0.5, 1, 1, 1, 2], claps: [1, 3, 5, 7] },
  { beats: [3, 1, 3, 1], claps: [8, 9, 10, 11] },
];
const MAJOR = [0, 2, 4, 5, 7, 9, 11, 12];

export function chantOf(clubId: string): Chant {
  let h = 2166136261;
  for (const c of clubId) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const next = (n: number) => { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h >>> 8) % n; };
  const { beats, claps } = RHYTHMS[next(RHYTHMS.length)]!;
  let d = [0, 2, 4][next(3)]!;
  const notes = beats.map((b, i): [number, number] => {
    if (i === beats.length - 1) d = 0; // termina en casa
    else if (i > 0) d = Math.min(7, Math.max(0, d + [-2, -1, 0, 1, 2][next(5)]!));
    return [MAJOR[d]!, b];
  });
  return { root: 50 + next(6), beat: 60 / (104 + next(5) * 8), notes, claps, length: 12 };
}
