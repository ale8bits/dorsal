import { DRAMA_MORE } from './events-more.ts';
import type { DramaEvent } from '../types/index.ts';

/** {who} = compañero, {club} = tu club. Los efectos son sumas sobre valores 0–100 (dinero en semanas de sueldo). */
export const DRAMA_EVENTS: DramaEvent[] = [
  ...DRAMA_MORE,
  { id: 'vestuario-dividido', title: 'Vestuario dividido', text: '{who} y otros dos veteranos han dejado de hablarse con el grupo joven. Todos te miran a ti.',
    options: [
      { label: 'Reunir a todos sin el DT', effects: { dressingRoom: 9, coach: -3, charisma: 3 }, result: 'Hubo gritos, luego risas. Salisteis juntos.' },
      { label: 'Apoyar a los veteranos', effects: { dressingRoom: 3, coach: 4, morale: -3 }, result: 'Los jóvenes toman nota.' },
      { label: 'No meterte', effects: { dressingRoom: -6, morale: 2 }, result: 'El silencio también es una respuesta.' }] },
  { id: 'filtracion', title: 'Filtración a la prensa', text: 'Un diario publica tu charla privada con el DT palabra por palabra. Sospechan de {who}.',
    options: [
      { label: 'Encararlo en privado', effects: { dressingRoom: 4, press: -2 }, result: 'Lo negó todo. No ha vuelto a pasar.' },
      { label: 'Señalarlo ante la prensa', effects: { press: 8, fans: 3, dressingRoom: -11 }, result: 'Titular a cinco columnas.' },
      { label: 'Reírte del asunto', effects: { charisma: 4, coach: 2 }, result: 'La broma se hizo viral.' }] },
  { id: 'ultimatum', title: 'Ultimátum del DT', text: '«O corres hacia atrás o te sientas a mi lado.» La puerta sigue abierta y lo ha oído todo el pasillo.', when: 'coach-low',
    options: [
      { label: 'Aceptar y trabajar', effects: { coach: 14, energy: -12, morale: -3 }, result: 'Te quedas una hora más. Él lo ve.' },
      { label: 'Defender tu juego', effects: { coach: -8, charisma: 4, fans: 4 }, result: 'Nadie dijo que fuera fácil.' }] },
  { id: 'crisis-forma', title: 'Crisis de forma', text: 'Llevas semanas sin que te salga nada. En la grada empiezan los murmullos.', when: 'form-low',
    options: [
      { label: 'Psicólogo deportivo', effects: { money: -1, form: 0.4, morale: 8 }, result: 'Dejas de pensar. Vuelves a jugar.' },
      { label: 'Doblar entrenamientos', effects: { form: 0.25, energy: -18, coach: 4 }, result: 'Las piernas pesan, la cabeza no.' },
      { label: 'Apagar el móvil', effects: { form: 0.15, press: -5, innerCircle: 6 }, result: 'Una semana en casa, sin ruido.' }] },
  { id: 'racha', title: 'Todos hablan de ti', text: 'Portada, tertulias y una canción con tu nombre. {who} te pregunta si ya no saludas.', when: 'form-high',
    options: [
      { label: 'Repartir el mérito', effects: { dressingRoom: 8, press: 2 }, result: '«El gol es de los once.»' },
      { label: 'Disfrutar el momento', effects: { fans: 8, reputation: 3, dressingRoom: -4 }, result: 'Tres millones de seguidores más.' }] },
  { id: 'noche', title: 'Noche antes del partido', text: '{who} organiza una fiesta. «Solo una hora.»',
    options: [
      { label: 'Ir un rato', effects: { dressingRoom: 7, energy: -14, coach: -3 }, result: 'La hora duró cuatro.' },
      { label: 'Quedarte en casa', effects: { energy: 8, dressingRoom: -2, innerCircle: 3 }, result: 'Dormiste nueve horas.' },
      { label: 'Avisar al DT', effects: { coach: 7, dressingRoom: -13 }, result: 'Se enteraron. Siempre se enteran.' }] },
  { id: 'patrocinador', title: 'Una marca llama', text: 'Quieren tu cara en un anuncio. La grabación cae en semana de partido.',
    options: [
      { label: 'Firmar', effects: { sponsor: 1, energy: -10, charisma: 3 }, result: 'Nuevo patrocinador en tu lista.' },
      { label: 'Rechazar', effects: { coach: 4, fans: 2 }, result: '«Ahora toca fútbol.»' }] },
  { id: 'familia', title: 'Llamada de casa', text: 'Tu madre no está bien. Nada grave, dicen, pero hace meses que no vas.',
    options: [
      { label: 'Viajar esta noche', effects: { innerCircle: 14, morale: 8, energy: -10, coach: -2 }, result: 'Cenasteis como cuando tenías quince.' },
      { label: 'Llamar cada día', effects: { innerCircle: 3 }, result: 'Dice que está orgullosa.' }] },
  { id: 'pareja', title: 'La final o el cumpleaños', text: 'Tu pareja cumple años el día del viaje. Lleva semanas sin decírtelo; te enteras por un amigo.',
    options: [
      { label: 'Montar una cena sorpresa', effects: { innerCircle: 12, money: -0.5, energy: -4 }, result: 'Valió cada minuto de sueño.' },
      { label: 'Prometer que lo compensas', effects: { innerCircle: -7, coach: 2 }, result: 'Otra vez.' }] },
  { id: 'amigo', title: 'Dani, el del barrio', text: 'Tu amigo de la infancia abre una escuela de fútbol donde jugabais. Le falta dinero para el césped.',
    options: [
      { label: 'Pagar el césped', effects: { money: -2, innerCircle: 12, fans: 6, reputation: 2 }, result: 'Hay un campo con tu nombre.' },
      { label: 'Ir a inaugurarla', effects: { innerCircle: 6, fans: 3, energy: -4 }, result: 'Doscientos niños con tu dorsal.' },
      { label: 'Ahora no puedes', effects: { innerCircle: -8 }, result: 'Lo entendió. O eso dijo.' }] },
  { id: 'ultras', title: 'Los ultras en el entrenamiento', text: 'Han saltado la valla. Quieren explicaciones por los últimos resultados.',
    options: [
      { label: 'Dar la cara', effects: { fans: 10, energy: -3, charisma: 4 }, result: 'Os fuisteis con un apretón de manos.' },
      { label: 'Seguir entrenando', effects: { fans: -6, coach: 3 }, result: 'La seguridad se los llevó.' }] },
  { id: 'veto', title: 'La directiva dice no', text: 'El presidente avisa: nadie sale este año sin su permiso. Tu agente quiere responder.',
    options: [
      { label: 'Jurar fidelidad', effects: { board: 9, fans: 7 }, result: 'El escudo, besado ante las cámaras.' },
      { label: 'Filtrar que quieres irte', effects: { board: -12, press: 6, fans: -7, reputation: 3 }, result: 'Al día siguiente sonaron tres teléfonos.' }] },
  { id: 'mentor', title: 'Un consejo de {who}', text: 'Al final del entrenamiento te enseña cómo pone el cuerpo antes de recibir. «Me costó diez años aprenderlo.»',
    options: [
      { label: 'Quedarte a practicar', effects: { training: 1, energy: -8, dressingRoom: 4 }, result: 'Algo hizo clic.' },
      { label: 'Agradecerlo y descansar', effects: { energy: 8, dressingRoom: 2 }, result: 'Otro día será.' }] },
  { id: 'lesion-companero', title: 'Cae {who}', text: 'Se rompió en el último entrenamiento. Será baja hasta final de curso y el equipo está tocado.',
    options: [
      { label: 'Visitarlo en el hospital', effects: { dressingRoom: 9, morale: -2 }, result: 'Le llevaste una camiseta firmada por todos.' },
      { label: 'Pedir el balón y la responsabilidad', effects: { coach: 5, form: 0.15, energy: -5 }, result: '«Ahora te toca a ti», dice el DT.' }] },
  { id: 'arbitro', title: 'Micrófono abierto', text: 'Te preguntan por el árbitro. Tienes una opinión, y el cámara está grabando.',
    options: [
      { label: 'Decir lo que piensas', effects: { fans: 8, press: 5, money: -1, board: -3 }, result: 'Multa y ovación.' },
      { label: '«No hablo de árbitros»', effects: { board: 3, coach: 2, press: -2 }, result: 'Respuesta de manual.' }] },
  { id: 'redes', title: 'Una foto antigua', text: 'Alguien rescata una foto tuya de niño con la camiseta del máximo rival.',
    options: [
      { label: 'Publicarla tú mismo', effects: { charisma: 6, fans: -2, press: 5 }, result: '«Tenía siete años y mal gusto.»' },
      { label: 'Ignorarlo', effects: { fans: -5 }, result: 'Se olvidará. En unos meses.' }] },
  { id: 'apellido', title: 'El apellido pesa', text: 'Un comentarista dice que solo juegas por ser quien eres. «A la edad de este, {parent} ya decidía partidos.»', when: 'lineage',
    options: [
      { label: 'Yo no soy {parent}', effects: { charisma: 5, press: 3, innerCircle: -4 }, result: 'En casa lo entendieron. Casi del todo.' },
      { label: 'Ojalá llegue a la mitad', effects: { innerCircle: 8, fans: 4, morale: -3 }, result: 'Te llamó esa noche. No hablasteis de fútbol.' },
      { label: 'Contestar en el campo', effects: { form: 0.2, energy: -8, coach: 4 }, result: 'El comentarista cambió de tema.' }] },
  { id: 'camiseta-familia', title: 'La camiseta del salón', text: '{parent} descuelga su camiseta enmarcada y te ofrece llevar su dorsal en el calentamiento.', when: 'lineage',
    options: [
      { label: 'Llevarla con orgullo', effects: { fans: 9, innerCircle: 8, press: 4, energy: -3 }, result: 'La grada se puso en pie antes de empezar.' },
      { label: 'Prefiero ganarme la mía', effects: { dressingRoom: 9, charisma: 3 }, result: 'El vestuario, por fin, te ve a ti.' }] },
  { id: 'consejo-familia', title: 'Vídeo de madrugada', text: '{parent} te manda un vídeo de tu último partido con once notas de voz. La primera empieza por «con cariño».', when: 'lineage',
    options: [
      { label: 'Escucharlas todas', effects: { training: 1, innerCircle: 5, energy: -5 }, result: 'La novena era oro.' },
      { label: 'Pedirle que sea solo familia', effects: { morale: 8, innerCircle: 3 }, result: 'Al día siguiente mandó una receta.' }] },
];
