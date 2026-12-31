import type { AimId, AttributeKey, DeedId, DrillType, Focus, GoalId, MissionId, Position, RoleId, SkillId } from '../types/index.ts';

type Skills = Partial<Record<AttributeKey, number>>;
/** `keys`: qué parte del entrenamiento va a cada atributo. `prep`: lo que se nota en el próximo partido. Con dos ejercicios, se turnan. */
interface Training { drills: readonly DrillType[]; keys: Skills; prep: { skills: Skills; mates?: number; perk?: 'lanzador' } }
interface Role {
  train: Record<Focus, Training>;
  /** Encargos del DT, repetidos los que pide más. De suplente, solo los de `bench`. */
  goals: readonly GoalId[]; bench: readonly GoalId[];
  /** Metas del curso propias del puesto. */
  aims: readonly AimId[];
  /** Por qué se cambia una misión que no es de tu puesto. */
  missions: Partial<Record<MissionId, readonly MissionId[]>>;
  /** Jugadas que puedes aprender. */
  skills: readonly SkillId[];
  /** Lo normal en noventa minutos simulados, y cuánto pesa en la nota hacer más o menos. */
  usual: Record<DeedId, number>; weight: Partial<Record<DeedId, number>>;
}
const NO_GOALS = ['candado', 'robos', 'muro'] as const;

export const ROLE_OF: Record<Position, RoleId> = { POR: 'POR', DFC: 'DFC', LI: 'LAT', LD: 'LAT', MCD: 'MCD', MC: 'MC', MCO: 'MCO', EI: 'EXT', ED: 'EXT', DC: 'DC' };

export const ROLES: Record<RoleId, Role> = {
  POR: {
    train: {
      fisico: { drills: ['paradas', 'penales'], keys: { goalkeeping: 0.75, strength: 1 }, prep: { skills: { goalkeeping: 6, pace: 4 } } },
      tecnica: { drills: ['salidas'], keys: { goalkeeping: 0.6, positioning: 1 }, prep: { skills: { goalkeeping: 4, pace: 9, positioning: 5 } } },
      tactica: { drills: ['saque'], keys: { passing: 1, vision: 1, positioning: 0.5 }, prep: { skills: { passing: 10, vision: 8 }, mates: 1 } },
      'balon-parado': { drills: ['aereos'], keys: { positioning: 1, goalkeeping: 0.5, strength: 1 }, prep: { skills: { positioning: 6, strength: 8, goalkeeping: 4 } } },
    },
    goals: ['cero', 'cero', 'paradas', 'paradas', 'candado', 'victoria', 'nota'], bench: ['victoria', 'nota'], aims: ['cero', 'paradas'],
    missions: { gol: ['paradas'], asistencia: ['candado'], participar: ['paradas', 'candado'], doble: ['paradas'], repertorio: ['muro'], superar: ['secar'], robos: ['paradas'] },
    skills: ['muralla', 'reflejos', 'achique', 'parapenaltis', 'saque', 'pulmon'],
    usual: { saves: 2.6, steals: 0, made: 0, beats: 0 }, weight: { saves: 0.22 },
  },
  DFC: {
    train: {
      fisico: { drills: ['circuito'], keys: { strength: 1, pace: 1, stamina: 1 }, prep: { skills: { pace: 5, strength: 7 } } },
      tecnica: { drills: ['robos'], keys: { tackling: 1, positioning: 0.4 }, prep: { skills: { tackling: 9, positioning: 4 } } },
      tactica: { drills: ['pases'], keys: { passing: 1, vision: 1, positioning: 1 }, prep: { skills: { passing: 8, vision: 6 }, mates: 1 } },
      'balon-parado': { drills: ['despejes'], keys: { strength: 1, positioning: 0.8 }, prep: { skills: { strength: 9, positioning: 7, finishing: 5 } } },
    },
    goals: ['cero', 'cero', 'robos', 'robos', 'candado', 'victoria', 'nota'], bench: ['victoria', 'nota'], aims: ['cero', 'robos'],
    missions: { gol: ['robos'], asistencia: NO_GOALS, participar: NO_GOALS, doble: ['robos'], repertorio: ['robos'], superar: ['secar'] },
    skills: ['robo', 'anticipo', 'cabezazo', 'pulmon', 'pase-magico', 'misil', 'lanzador'],
    usual: { saves: 0, steals: 2.8, made: 0.5, beats: 0.3 }, weight: { steals: 0.12 },
  },
  LAT: {
    train: {
      fisico: { drills: ['circuito'], keys: { pace: 1, stamina: 1, strength: 0.6 }, prep: { skills: { pace: 7, stamina: 8 } } },
      tecnica: { drills: ['robos'], keys: { tackling: 1, positioning: 0.4 }, prep: { skills: { tackling: 8, pace: 3 } } },
      tactica: { drills: ['centros'], keys: { passing: 1, vision: 1, positioning: 0.8 }, prep: { skills: { passing: 9, vision: 6 } } },
      'balon-parado': { drills: ['regates'], keys: { dribbling: 1, pace: 1, stamina: 1 }, prep: { skills: { dribbling: 9, pace: 3 } } },
    },
    goals: ['robos', 'robos', 'cero', 'crear', 'candado', 'asistencia', 'victoria', 'nota'], bench: ['victoria', 'nota'], aims: ['robos', 'cero', 'asistencias'],
    missions: { gol: ['crear'], asistencia: ['crear'], participar: ['crear', 'robos', 'candado'], doble: ['crear'], repertorio: ['robos'], superar: ['secar'] },
    skills: ['robo', 'anticipo', 'rabona', 'ruleta', 'pulmon', 'cabezazo', 'lanzador'],
    usual: { saves: 0, steals: 2.7, made: 1.8, beats: 0.8 }, weight: { steals: 0.08, made: 0.1 },
  },
  MCD: {
    train: {
      fisico: { drills: ['circuito'], keys: { stamina: 1, strength: 1, pace: 1 }, prep: { skills: { stamina: 9, strength: 7 } } },
      tecnica: { drills: ['anticipar', 'robos'], keys: { tackling: 1, positioning: 1 }, prep: { skills: { tackling: 8, positioning: 6 } } },
      tactica: { drills: ['pases'], keys: { passing: 1, vision: 1, positioning: 0.8 }, prep: { skills: { passing: 8, vision: 6 }, mates: 1 } },
      'balon-parado': { drills: ['despejes'], keys: { strength: 1, positioning: 1 }, prep: { skills: { strength: 8, positioning: 6 } } },
    },
    goals: ['robos', 'robos', 'candado', 'cero', 'victoria', 'nota', 'crear'], bench: ['victoria', 'nota'], aims: ['robos', 'cero', 'asistencias'],
    missions: { gol: ['robos'], asistencia: ['crear'], participar: ['robos', 'candado'], doble: ['robos'], repertorio: ['robos'], superar: ['secar'] },
    skills: ['robo', 'anticipo', 'pase-magico', 'misil', 'pulmon', 'cabezazo', 'lanzador'],
    usual: { saves: 0, steals: 3.7, made: 1.4, beats: 0.5 }, weight: { steals: 0.09 },
  },
  MC: {
    train: {
      fisico: { drills: ['circuito'], keys: { stamina: 1, pace: 1, strength: 1 }, prep: { skills: { stamina: 9, pace: 5 } } },
      tecnica: { drills: ['regates'], keys: { dribbling: 1, finishing: 0.8 }, prep: { skills: { dribbling: 8, finishing: 4 } } },
      tactica: { drills: ['pases', 'hueco'], keys: { passing: 1, vision: 1, positioning: 1 }, prep: { skills: { passing: 7, vision: 7, positioning: 4 }, mates: 1 } },
      'balon-parado': { drills: ['faltas'], keys: { setPieces: 1, finishing: 1 }, prep: { skills: { setPieces: 10, finishing: 3 }, perk: 'lanzador' } },
    },
    goals: ['crear', 'crear', 'participar', 'participar', 'asistencia', 'victoria', 'nota', 'gol'], bench: ['participar', 'victoria', 'nota'], aims: ['crear', 'asistencias', 'goles'],
    missions: { gol: ['participar'], participar: ['participar', 'crear'], asistencia: ['asistencia', 'crear'] },
    skills: ['pase-magico', 'ruleta', 'rosca', 'misil', 'rabona', 'robo', 'pulmon', 'lanzador'],
    usual: { saves: 0, steals: 1.8, made: 3.2, beats: 1.1 }, weight: { made: 0.12, steals: 0.04 },
  },
  MCO: {
    train: {
      fisico: { drills: ['circuito'], keys: { stamina: 1, pace: 1, strength: 1 }, prep: { skills: { stamina: 7, pace: 6 } } },
      tecnica: { drills: ['hueco'], keys: { vision: 1, passing: 1 }, prep: { skills: { vision: 10, passing: 7 } } },
      tactica: { drills: ['regates', 'definicion'], keys: { dribbling: 1, finishing: 1, positioning: 1 }, prep: { skills: { dribbling: 7, finishing: 5 } } },
      'balon-parado': { drills: ['faltas'], keys: { setPieces: 1, finishing: 1 }, prep: { skills: { setPieces: 10, finishing: 3 }, perk: 'lanzador' } },
    },
    goals: ['crear', 'crear', 'asistencia', 'asistencia', 'participar', 'gol', 'victoria', 'nota'], bench: ['participar', 'crear', 'victoria'], aims: ['asistencias', 'crear', 'goles'],
    missions: { gol: ['participar'], participar: ['participar', 'asistencia', 'crear'] },
    skills: ['pase-magico', 'ruleta', 'elastica', 'rosca', 'vaselina', 'rabona', 'misil', 'pulmon', 'lanzador'],
    usual: { saves: 0, steals: 1, made: 3.7, beats: 1.7 }, weight: { made: 0.13 },
  },
  EXT: {
    train: {
      fisico: { drills: ['circuito'], keys: { pace: 1, stamina: 1, strength: 0.5 }, prep: { skills: { pace: 9, stamina: 4 } } },
      tecnica: { drills: ['regates'], keys: { dribbling: 1, pace: 0.5 }, prep: { skills: { dribbling: 10, pace: 2 } } },
      tactica: { drills: ['centros'], keys: { passing: 1, vision: 1, positioning: 1 }, prep: { skills: { passing: 9, vision: 6 } } },
      'balon-parado': { drills: ['definicion', 'faltas'], keys: { finishing: 1, setPieces: 1 }, prep: { skills: { finishing: 7, setPieces: 7 } } },
    },
    goals: ['desborde', 'desborde', 'participar', 'crear', 'asistencia', 'gol', 'victoria'], bench: ['participar', 'desborde', 'victoria'], aims: ['goles', 'asistencias', 'desborde'],
    missions: { participar: ['participar', 'desborde'], gol: ['gol', 'desborde'], asistencia: ['asistencia', 'crear'] },
    skills: ['ruleta', 'elastica', 'rabona', 'rosca', 'vaselina', 'pase-magico', 'misil', 'pulmon', 'lanzador'],
    usual: { saves: 0, steals: 1, made: 2.4, beats: 2.7 }, weight: { beats: 0.08, made: 0.08 },
  },
  DC: {
    train: {
      fisico: { drills: ['circuito'], keys: { strength: 1, pace: 1, stamina: 1 }, prep: { skills: { strength: 8, pace: 5 } } },
      tecnica: { drills: ['definicion'], keys: { finishing: 1, dribbling: 1 }, prep: { skills: { finishing: 8, dribbling: 5 } } },
      tactica: { drills: ['remates'], keys: { positioning: 1, finishing: 0.8 }, prep: { skills: { positioning: 8, strength: 5, finishing: 3 } } },
      'balon-parado': { drills: ['faltas'], keys: { setPieces: 1, finishing: 0.7 }, prep: { skills: { setPieces: 10, finishing: 3 }, perk: 'lanzador' } },
    },
    goals: ['gol', 'gol', 'gol', 'participar', 'doblete', 'victoria'], bench: ['gol', 'participar', 'victoria'], aims: ['goles', 'asistencias'],
    missions: { participar: ['gol', 'participar'], asistencia: ['participar'] },
    skills: ['cabezazo', 'rosca', 'vaselina', 'misil', 'ruleta', 'elastica', 'pulmon', 'lanzador'],
    usual: { saves: 0, steals: 0.8, made: 0.9, beats: 1.6 }, weight: { beats: 0.04 },
  },
};

/** Cuántas hay que hacer para cumplir un encargo, una misión o un reto a medio partido. */
export const DEED_NEED: Record<DeedId, { match: Partial<Record<RoleId, number>> & { any: number }; dare: number }> = {
  saves: { match: { any: 3 }, dare: 2 }, steals: { match: { MCD: 4, any: 3 }, dare: 2 }, made: { match: { any: 3 }, dare: 1 }, beats: { match: { EXT: 3, any: 2 }, dare: 2 },
};
/** Lo que pide el curso de cada cosa, por nivel de la meta. */
export const DEED_AIM: Record<DeedId, readonly [number, number, number]> = { saves: [28, 42, 58], steals: [28, 42, 60], made: [32, 48, 66], beats: [24, 38, 54] };
/** Qué cuenta cada encargo, misión o meta. */
export const DEED_OF: Partial<Record<string, DeedId>> = { paradas: 'saves', robos: 'steals', crear: 'made', desborde: 'beats', para: 'saves', roba: 'steals' };

/** La nota en el campo. `clean`: por minuto sin encajar, los que defienden. Lo demás, lo que vale de más según el puesto. */
export const RATE = {
  clean: { POR: 0.008, DFC: 0.007, LAT: 0.005, MCD: 0.004 } as Partial<Record<RoleId, number>>,
  steal: { DFC: 0.08, LAT: 0.06, MCD: 0.05, MC: 0.02 } as Partial<Record<RoleId, number>>,
  made: { MC: 0.06, MCO: 0.06, LAT: 0.06, EXT: 0.03 } as Partial<Record<RoleId, number>>,
  beat: { EXT: 0.04, MCO: 0.02 } as Partial<Record<RoleId, number>>,
  /** El portero que sale y la caza. */
  claim: 0.1,
} as const;
