import { Game } from '../src/app/game.ts';

export const store = () => { const m = new Map<string, string>(); return { read: (k: string) => m.get(k) ?? null, write: (k: string, v: string) => { m.set(k, v); return true; } }; };
export const newGame = (seed = 5, clubId = 'barrio-norte') => {
  const g = new Game(store());
  g.start({ name: 'Leo Prueba', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  g.state!.story!.moments = [];
  return g;
};
