import type { Look } from '../../types/index.ts';

/** El aspecto sin las botas, que van por su cuenta. */
export function plainLook({ skin, hair, hairColor, beard, build, extra }: Look): Look {
  return { skin, hair, hairColor, ...(beard === undefined ? {} : { beard }), ...(build ? { build } : {}), ...(extra ? { extra } : {}) };
}
