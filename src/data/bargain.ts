import type { AskId } from '../types/index.ts';

export const ASK_TEXT: Record<AskId, { label: string; say: string }> = {
  sueldo: { label: 'Más sueldo', say: 'Quiero cobrar más.' }, prima: { label: 'Prima por firmar', say: 'Quiero una prima por firmar.' }, gol: { label: 'Prima por gol', say: 'Pagadme los goles.' }, titulo: { label: 'Prima por título', say: 'Si ganamos, quiero mi parte.' },
  papel: { label: 'Mejor papel', say: 'Quiero un papel más importante.' }, dorsal: { label: 'El 10', say: 'Quiero el 10.' }, anos: { label: 'Un año más', say: 'Firmemos un año más.' }, clausula: { label: 'Bajar la cláusula', say: 'Quiero una cláusula más baja.' },
  traspaso: { label: 'Que me vendan', say: 'Quiero salir. Escuchad ofertas.' }, cesion: { label: 'Cesión', say: 'Cededme un año: necesito jugar.' }, opcion: { label: 'Cesión con opción', say: 'Cededme, y que puedan comprarme.' },
};
export const GROUPS: { name: string; asks: AskId[] }[] = [
  { name: 'Dinero', asks: ['sueldo', 'prima', 'gol', 'titulo'] }, { name: 'Tu sitio', asks: ['papel', 'dorsal'] }, { name: 'Contrato', asks: ['anos', 'clausula'] }, { name: 'Salir', asks: ['traspaso', 'cesion', 'opcion'] },
];
export const LINES: Record<string, string> = {
  'hola-bien': 'Gran curso. Siéntate, queremos que estés contento.', hola: 'Te escuchamos. ¿Qué tienes en mente?', 'hola-mal': 'No ha sido tu mejor año, y lo sabes. Dinos.',
  rebaja: 'Antes de nada: necesitamos que te bajes el sueldo. A cambio, más años.', agente: 'Lo he cerrado yo. Es un buen acuerdo; tú decides si firmas.',
  si: 'De acuerdo. Lo apuntamos.', no: 'No. Por ahí no pasamos.', vale: 'Entonces, como estaba.', trato: 'Trato hecho.', ultima: 'Esto es todo. Lo tomas o lo dejas.', puja: '{rival} se ha enterado y sube su oferta.',
  'mas-anos': 'Sí, si firmas más años.', 'mas-clausula': 'Sí, pero con una cláusula más alta.', 'menos-prima': 'Sí, pero recortamos la otra prima.', 'menos-sueldo': 'Sí, pero cobrando menos.',
  'mejor-opcion': 'Vender, no. Te cedemos un año con opción de compra.', 'solo-cesion': 'Sin opción de compra: una cesión y vuelves.', quedate: 'No te vas. Pero te lo compensamos: mejor contrato y más peso.',
  acepto: 'Me vale.', rechazo: 'Así no.', callado: '…',
};
export const REASON_TEXT: Record<string, [string, string]> = {
  curso: ['Buen curso', 'Curso flojo'], metas: ['Metas cumplidas', ''], titulos: ['Títulos', ''], rivales: ['Otros clubes te buscan', ''], directiva: ['La directiva te aprecia', 'La directiva desconfía'],
  fama: ['Tu fama', 'Aún poco conocido'], nivel: ['Eres mejor que el equipo', 'El equipo es mejor que tú'], minutos: ['', 'Jugaste poco'], promesa: ['No cumplieron su promesa', ''], agente: ['Tu representante', ''],
};
/** Lo que se dice al entrar. `{club}` es quien negocia. */
export const ARRIVAL = {
  fuera: ['Respira. Ahí dentro mandan ellos, o eso quieren que creas.', 'No digas que sí a la primera. Yo llevo los papeles; tú, la mirada.'],
  propio: ['Esta puerta ya la conoces, pero hoy no vienes a entrenar.', 'Pide lo que vales. Y si aprietan, aguanta callado.'],
  sala: ['Pasad. Cerrad la puerta.', 'Sentaos. No tenemos toda la noche.'],
  espera: 'Espera aquí. Déjame a mí.',
};
/** Presión según la paciencia que queda. */
export const PRESSURE: Record<number, { who: 'director' | 'presidente' | 'agente'; text: string }[]> = {
  3: [{ who: 'presidente', text: 'Hay más jugadores en tu puesto, chico.' }, { who: 'director', text: 'He cerrado fichajes más grandes en menos tiempo.' }, { who: 'presidente', text: 'Mira ese escudo. ¿Sabes cuántos firmarían sin leer?' }],
  2: [{ who: 'director', text: 'Tengo a otro esperando en el pasillo.' }, { who: 'presidente', text: 'Se me está haciendo tarde.' }, { who: 'agente', text: 'Cuidado. Están empezando a cansarse.' }],
  1: [{ who: 'agente', text: 'Una más y se levantan. Piénsatelo bien.' }, { who: 'presidente', text: 'Última vez que lo digo: decide.' }],
};
export const ENDING = {
  firma: ['Firma aquí, aquí y aquí.', 'Trato hecho. Ahora, a demostrarlo.'], irse: ['Piénsalo. Pero no tardes.'], rota: ['Se acabó. Buenas noches.', 'Hemos tirado demasiado de la cuerda.'], salida: ['De acuerdo. Mañana empezamos a mover tu salida.'], agente: ['Firmado. Ya puedes respirar.'], luego: ['Tranquilo. Les diré que lo estás pensando.'],
};
