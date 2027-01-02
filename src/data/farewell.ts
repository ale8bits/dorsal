import type { Choice, DramaEffects, Script } from '../types/index.ts';
import { choices, episode } from './episode-kit.ts';

const e = (id: string, title: string, where: string, lines: readonly string[], picks: readonly [string, DramaEffects][], more = {}): { cues: Script; picks: readonly Choice<DramaEffects>[] } => episode<never, DramaEffects>(id, title, where, () => true, lines, picks, more);

/** Antes de tu último partido: aún cuenta cómo llegas. */
export const TRIBUTE = e('f-homenaje', 'Todos los que estuvieron', 'estadio noche confeti|yo,madre,dani,capi', ['Un partido de homenaje. Está Dani. Está quien te cosió el primer número. Está hasta el que te dejaba en el banquillo.', 'dani: Hoy juego yo de titular. Lo pone en la entrada. He pagado la mía.'], [
  ['Pasarle el balón para que marque|Falla tres. Marca el cuarto. Da cuatro vueltas al campo.', { morale: 12, innerCircle: 8 }], ['Coger el micrófono|Dices tres nombres y no puedes seguir. El estadio sigue por ti.', { fans: 12, morale: 8 }]], { sound: 'ovacion' });
/** Lo que pasa después de dejarlo. Ya no mueve nada: solo es tuyo. */
export const AFTERWARDS = [
  e('f-cable', 'Las botas en el cable', 'barrio|yo,dani', ['La calle de siempre. Arriba, en el cable, siguen colgadas las botas de un crío que se fue hace veinte años.', 'dani: ¿Las tuyas también? Mira que de ahí no bajan.'], [
    ['Lanzarlas|Aciertas a la primera. Se quedan dando vueltas, y luego quietas.', {}], ['Dárselas a alguien que las use|A la mañana siguiente, un chaval corre con ellas. Le quedan grandes. Ya crecerá.', {}]], { holds: { yo: 'caja' } }),
  e('f-dorsal', 'El {n}, otra vez', 'estadio|yo,niño,presi', ['Estás en la grada. Sale un chico de la cantera con el {n}. Te busca con la mirada antes de pisar el césped.', 'niño: ¡Me han dado el suyo! ¿Pesa mucho?'], [
    ['Los primeros diez minutos|Al minuto once se ríe. Tú también te habías dado cuenta.', {}], ['Nada, si no miras atrás|No mira atrás. Ni una sola vez.', {}]], { sound: 'aplauso' }),
  e('f-llamada', 'Una pregunta a medianoche', 'casa noche|yo', ['El teléfono. Un club pequeño, un banquillo vacío y una voz que carraspea.', 'llamada: Sabemos que acaba de dejarlo. Pero… ¿ha pensado en entrenar?'], [
    ['Mándeme un vídeo del equipo|Lo ves tres veces. A las cuatro de la mañana ya has dibujado once flechas.', {}], ['Todavía no|Cuelgas. Coges una servilleta. Y dibujas once flechas.', {}]], { sound: 'telefono' }),
] as const;
