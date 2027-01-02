import type { Choice, Cue, Episode, SetId } from '../types/index.ts';

type More = Partial<Pick<Episode<never, never>, 'role' | 'hot' | 'again'>> & Pick<Cue, 'sound' | 'holds' | 'pose'>;
/** «lugar noche lluvia|quiénes»: dónde pasa y quién está. */
function place(text: string): Pick<Cue, 'at' | 'with' | 'night' | 'rain' | 'confetti'> {
  const [spot, cast] = text.split('|') as [string, string];
  const [at, ...air] = spot.split(' ') as [SetId, ...string[]];
  return { at, with: cast.split(','), ...(air.includes('noche') ? { night: true } : {}), ...(air.includes('lluvia') ? { rain: true } : {}), ...(air.includes('confeti') ? { confetti: true } : {}) };
}
/** «voz: frase», o solo lo que cuenta el narrador. */
function cue(line: string): Cue {
  const said = /^(\p{L}+\d?): (.+)$/su.exec(line);
  return said ? { by: said[1]!, say: said[2]! } : { say: line };
}
/** «lo que dices|cómo acaba», con lo que mueve. */
export const choices = <E>(list: readonly (readonly [string, E])[]): Choice<E>[] => list.map(([text, fx]) => { const [label, end] = text.split('|') as [string, string]; return { label, end, fx }; });
/** Una estampa escrita en pocas líneas. */
export function episode<F, E>(id: string, title: string, where: string, need: (f: F) => boolean, lines: readonly string[], picks: readonly [string, E][], more: More = {}): Episode<F, E> {
  const { role, hot, again, ...first } = more;
  const cues = lines.map((l, i): Cue => (i ? cue(l) : { ...place(where), shot: 'general', title, ...first, ...cue(l) }));
  return { id, need, cues, ...(role ? { role } : {}), ...(hot ? { hot } : {}), ...(again ? { again } : {}), picks: choices(picks) };
}
