import type { SpeechId } from '../types/index.ts';

type Three = readonly [gana: readonly string[], empata: readonly string[], pierde: readonly string[]];
/** Cómo te recibe tu ayudante al llegar al vestuario. */
export const AIDE_OPENS: Three = [
  ['{score}, míster. Van contentos. Demasiado, diría yo.', 'Ganamos {score}. Ahora hay que recordarles que quedan cuarenta y cinco minutos.', '{score} a favor. Se oye música en las duchas. He mandado apagarla.'],
  ['{score}, míster. Nadie sabe si está contento o enfadado.', '{score}. Está para cualquiera. Lo que les diga ahora pesa.', 'Empate a la pausa, {score}. Le esperan sentados y mirándole.'],
  ['{score}. Hay caras largas ahí dentro, míster.', 'Perdemos {score}. Uno ha tirado las espinilleras contra la pared.', '{score} en contra. Están callados. Hace falta que alguien diga algo.'],
];
/** Lo que se ha visto en los números del primer tiempo. */
export const AIDE_NOTES = {
  sinTiro: 'Un dato: no hemos tirado a puerta ni una vez.', pocaBola: 'Un dato: solo hemos tenido el balón el {n} % del tiempo.', dominio: 'Un dato: tenemos el balón el {n} % del tiempo. Falta morder.', nosTiran: 'Un dato: nos han tirado {n} veces. Atrás hay un agujero.',
  cansado: '{who} va muy justo de piernas. Píenselo para los cambios.', perdido: '{who} no encuentra su sitio hoy. Igual necesita una palabra.', figura: '{who} está siendo el mejor con diferencia. Hay que buscarle más.', amarilla: '{who} tiene amarilla. Otra entrada así y nos quedamos con diez.',
} as const;
export const CAPTAIN_SAYS: Three = [
  ['Les tenemos, míster. Díganos cómo lo cerramos.', 'Estamos bien. Pero no nos deje relajarnos.'],
  ['Falta poco, míster. Lo notamos todos.', 'Nos falta una marcha más. ¿Qué hacemos?'],
  ['Es culpa nuestra, míster. Díganos algo.', 'Aún hay tiempo. Le escuchamos.'],
];
/** Cada charla: el botón, a qué apunta, y cómo la dices ganando, empatando y perdiendo. */
export const SPEECHES: Record<SpeechId, { label: string; aim: string; say: Three; good: readonly string[]; bad: readonly string[] }> = {
  bronca: {
    label: 'Echarles la bronca', aim: 'Más garra y más entradas',
    say: [['¿De qué os reís? ¡Con esta actitud, en diez minutos os empatan!', '¡Ganáis porque ellos son peores, no porque vosotros corráis!'], ['¡Esto es un entrenamiento de martes! ¡Despertad de una vez!', '¿Habéis venido a jugar o a mirar? ¡Porque la entrada cuesta dinero!'], ['¡Me da vergüenza! ¡Ni una pelota dividida, ni una!', '¡El que no quiera correr, que se quede en la ducha! ¡Lo digo en serio!']],
    good: ['Nadie levanta la vista. Luego, uno golpea el banco: «¡Vamos!»', 'Tiene razón, míster. Ahora sí que salimos.'], bad: ['Se miran entre ellos. Alguien resopla. Esto no ha gustado.', 'Ya, claro. Como siempre, la culpa es nuestra.'],
  },
  aplauso: {
    label: 'Felicitarles', aim: 'Más soltura con el balón',
    say: [['Así se juega a esto. Quiero otros cuarenta y cinco minutos iguales.', 'Me ha gustado todo. Disfrutad, que os lo habéis ganado.'], ['No miréis el marcador. Estáis jugando muy bien y el gol va a caer.', 'Me gusta lo que veo. Seguid, que estáis cerca.'], ['Perdemos, sí. Pero habéis jugado mejor que ellos.', 'No cambio nada. Jugando así, lo remontáis.']],
    good: ['Se les nota en los hombros: salen más altos.', 'Gracias, míster. Da gusto jugar así.'], bad: ['Alguien se quita las botas para estar más cómodo. Mala señal.', '¿Bien? Pues si esto es jugar bien…'],
  },
  calma: {
    label: 'Pedir calma', aim: 'Pase, orden y aire',
    say: [['Ni una prisa. El balón es nuestro y el reloj también.', 'Cabeza fría. Que corran ellos detrás.'], ['Respirad. Con paciencia, el hueco aparece.', 'Nadie tiene que hacerlo todo solo. Un pase más, siempre.'], ['Queda un mundo. Primero, tranquilos. Después, el gol.', 'Un gol no se remonta en un minuto. Despacio y bien.']],
    good: ['Se oye cómo todo el mundo suelta el aire a la vez.', 'De acuerdo. Balón al pie y sin locuras.'], bad: ['Uno bosteza. De verdad: bosteza.', '¿Calma? ¿Ahora? No lo entiendo, míster.'],
  },
  pizarra: {
    label: 'Ir a la pizarra', aim: 'Colocación y visión',
    say: [['Van a venir a por nosotros. Mirad: aquí, aquí y aquí.', 'Dos cosas y no más. Esta línea, junta. Y este pase, prohibido.'], ['Fijaos en esta zona. Está vacía desde el minuto diez.', 'Os movéis todos al mismo sitio. Vamos a repartirnos el campo.'], ['Nos hacen daño siempre igual. Mirad esta flecha y se acabó.', 'Cambiamos dos movimientos. Atentos, que solo lo digo una vez.']],
    good: ['Ahora lo veo. Era tan fácil como eso.', 'Dos asienten y uno señala el hueco antes que tú.'], bad: ['Dibujas siete flechas. A la quinta ya no te sigue nadie.', 'Míster… ¿yo cuál de las cruces era?'],
  },
  reto: {
    label: 'Retarles', aim: 'Remate y ritmo',
    say: [['¿Os vale con esto? A mí no. Quiero otro antes del sesenta.', 'Los buenos ganan. Los grandes rematan. ¿Qué sois?'], ['Ellos piensan que no os atrevéis. ¿Se lo creéis?', 'El próximo gol dice quién es cada uno. Quiero que lo metáis vosotros.'], ['Dicen que este equipo se hunde cuando pierde. Demostrad que no.', '¿Quién de aquí tiene narices de tirar? ¡Que levante la mano!']],
    good: ['Se levantan tres a la vez. Hay hambre.', 'El gol lo meto yo, míster. Apúntelo.'], bad: ['Nadie levanta la mano. Ese silencio pesa.', 'Demasiada presión para unos hombros que ya iban cargados.'],
  },
  grada: {
    label: 'Hablar de la gente', aim: 'Piernas y resistencia',
    say: [['¿Los oís? Están cantando por vosotros. Dadles más.', 'Hay gente que ha venido en autobús seis horas. Que vuelvan felices.'], ['Ahí arriba están vuestras familias. Jugad para ellas.', 'Esa gente no ha dejado de cantar. Os toca a vosotros.'], ['Siguen cantando, y vamos perdiendo. ¿Qué vais a hacer?', 'Nadie se ha ido de la grada. Nadie. No les falléis.']],
    good: ['Uno se besa el escudo. Salen corriendo, no andando.', 'Por ellos, míster. Vamos.'], bad: ['Se les acelera el pulso. Salen con prisa y sin plan.', 'Alguno mira al suelo: ya cargaba con bastante.'],
  },
  confianza: {
    label: 'Hablar a solas con {one}', aim: 'Levantar a quien peor está',
    say: [['{one}, ven. Ganamos, pero a ti te quiero ver sonreír. Juega fácil.', '{one}, olvida lo de antes. Te puse porque eres bueno. Se acabó.'], ['{one}, mírame. El siguiente balón lo pides tú. ¿De acuerdo?', '{one}, no te voy a cambiar. Quítate eso de la cabeza.'], ['{one}, esto lo arreglas tú. Lo sé yo y lo sabes tú.', '{one}, hoy no te sale nada. Da igual: la próxima sí.']],
    good: ['{one} asiente. Es la primera vez que levanta la cabeza en una hora.', 'Gracias, míster. No le fallo.'], bad: ['{one} dice que sí, pero no te mira a los ojos.', 'Si me lo dice delante de todos… ahora lo saben todos.'],
  },
  silencio: {
    label: 'No decir nada', aim: 'Que lo arreglen ellos',
    say: [['…', 'Ya sabéis lo que tenéis que hacer. Yo os espero fuera.'], ['…', 'No voy a decir nada. Hablad vosotros.'], ['…', 'Tenéis diez minutos. Habladlo entre vosotros.']],
    good: ['Habla el capitán, y luego otro. Salen hechos una piña.', 'Cuando vuelves, están de pie, abrazados.'], bad: ['Nadie dice nada. Solo se oye gotear una ducha.', '¿Ya está? ¿No nos dice nada?'],
  },
};
export const TALK_OUT = { good: ['¡Vamos! ¡Todos juntos!', '¡Uno, dos, tres… arriba!', '¡A por ellos, que son nuestros!'], bad: ['Salen de uno en uno. Sin gritos.', 'Suena el timbre. Se levantan despacio.', 'El túnel está muy callado.'] } as const;
/** En tu carrera: lo que dijiste no ha caído bien. */
export const FLOP_BACK = ['Mira, mejor siéntate y bebe agua.', 'No es el momento. De verdad que no lo es.', 'Eso lo dices fuera, no aquí.', 'Menos hablar y más correr.', 'Ya… Vamos a dejarlo ahí.'] as const;
export const FLOP_OUT = ['Alguien carraspea. Salís sin gritar.', 'Dos compañeros se miran. Mejor que hable el balón.', 'Nadie contesta. Se oyen los tacos en el pasillo.'] as const;
