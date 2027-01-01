import type { DramaEvent } from '../types/index.ts';

/** Segunda tanda de cosas que te pasan. Mismas reglas que `events.ts`. */
export const DRAMA_MORE: DramaEvent[] = [
  { id: 'penalti-pedido', title: 'El próximo penalti', text: '{who} y tú queréis tirarlo. El DT ha dicho que lo arregléis vosotros.',
    options: [
      { label: 'Jugárselo en el entrenamiento', effects: { dressingRoom: 5, energy: -4, charisma: 2 }, result: 'Diez a nueve. Nadie recuerda quién ganó, pero todos recuerdan el duelo.' },
      { label: 'Cedérselo', effects: { dressingRoom: 8, morale: -3 }, result: '«El siguiente es tuyo», dice. Y lo cumple.' },
      { label: 'Es mío y punto', effects: { dressingRoom: -6, morale: 4, fans: 3 }, result: 'Se encoge de hombros. El balón es tuyo. La presión, también.' }] },
  { id: 'nino-hospital', title: 'Una carta con dibujos', text: 'Un niño del hospital te ha escrito. Solo pide que marques el domingo… o que vayas a verle.',
    options: [
      { label: 'Ir hoy, sin cámaras', effects: { morale: 10, innerCircle: 5, energy: -3 }, result: 'Jugáis a la consola. Te gana. Te gana otra vez.' },
      { label: 'Ir con el club y la prensa', effects: { fans: 8, press: 5, morale: 3 }, result: 'La foto da la vuelta al país.' },
      { label: 'Mandarle la camiseta', effects: { fans: 3 }, result: 'La lleva puesta tres días seguidos.' }] },
  { id: 'apodo', title: 'Te han puesto un apodo', text: 'En la tele te han llamado de una forma ridícula y {who} ya lo ha escrito en tu taquilla.',
    options: [
      { label: 'Ponértelo en las botas', effects: { charisma: 5, fans: 6 }, result: 'A la semana siguiente lo venden en camisetas.' },
      { label: 'Borrarlo y seguir', effects: { morale: -1, coach: 2 }, result: 'Al día siguiente está escrito otra vez. Más grande.' },
      { label: 'Ponerle uno peor', effects: { dressingRoom: 6 }, result: 'El suyo sí que no se lo quita nadie.' }] },
  { id: 'vecinos', title: 'Ruido a las tres', text: 'Tu vecino celebra cada noche y mañana tienes partido. Esta vez suena una trompeta.',
    options: [
      { label: 'Bajar con dos entradas', effects: { energy: 5, fans: 3, morale: 2 }, result: 'Silencio absoluto. El domingo, la trompeta suena en la grada.' },
      { label: 'Llamar a la policía', effects: { energy: 3, press: -3 }, result: 'Duermes. Él lo cuenta en redes.' },
      { label: 'Unirte a la fiesta', effects: { energy: -14, charisma: 4, coach: -3 }, result: 'Tocas la pandereta. Bastante mal.' }] },
  { id: 'nutricion', title: 'La báscula', text: 'El club estrena nutricionista. Ha vaciado tu nevera y ha dejado una nota: «Hablamos».',
    options: [
      { label: 'Seguir el plan un mes', effects: { energy: 12, form: 0.15, morale: -4 }, result: 'Echas de menos el pan. Tus piernas, no.' },
      { label: 'Negociar un día libre', effects: { energy: 6, morale: 3 }, result: 'Los domingos, pizza. Firmado y sellado.' },
      { label: 'Esconder el chocolate', effects: { morale: 4, energy: -4, coach: -2 }, result: 'Lo encuentra. Siempre lo encuentra.' }] },
  { id: 'documental', title: 'Una cámara en tu casa', text: 'Una productora quiere seguirte tres meses para un documental. Entrarían hasta en la cocina.',
    options: [
      { label: 'Aceptar', effects: { money: 3, reputation: 3, fans: 5, innerCircle: -7 }, result: 'Tu familia saluda a cámara. Las dos primeras semanas.' },
      { label: 'Solo en el entrenamiento', effects: { money: 1, press: 4, coach: -2 }, result: 'El DT sale mucho. Le gusta más de lo que admite.' },
      { label: 'No, gracias', effects: { innerCircle: 5, coach: 2 }, result: 'En casa se cena sin micrófonos.' }] },
  { id: 'idioma', title: 'No se entiende nada', text: 'Ha llegado alguien nuevo que no habla el idioma. Come solo desde hace una semana.',
    options: [
      { label: 'Sentarte a su lado', effects: { dressingRoom: 8, charisma: 2 }, result: 'Con las manos y un traductor, os contáis media vida.' },
      { label: 'Enseñarle palabrotas', effects: { dressingRoom: 5, coach: -2 }, result: 'Se las dice al presidente, muy educadamente.' },
      { label: 'Que se encargue el club', effects: { dressingRoom: -3 }, result: 'Le ponen clases los jueves. Sigue comiendo solo.' }] },
  { id: 'entrada-dura', title: 'Una entrada de más', text: '{who} te ha entrado fuerte en el entrenamiento. Todos se han parado a mirar.',
    options: [
      { label: 'Darle la mano', effects: { dressingRoom: 6, coach: 3 }, result: '«Perdona. Vengo torcido de casa.» Habláis un rato.' },
      { label: 'Devolvérsela', effects: { dressingRoom: -5, energy: -4, morale: 3 }, result: 'El DT os manda a los dos a correr. Juntos.' },
      { label: 'Hacerle un caño después', effects: { charisma: 4, dressingRoom: 2 }, result: 'Silbidos y risas. Estáis en paz.' }] },
  { id: 'apuesta-amigos', title: 'Una oferta rara', text: 'Un conocido te ofrece dinero por contarle quién juega el domingo. «Nadie se va a enterar.»',
    options: [
      { label: 'Denunciarlo al club', effects: { board: 9, coach: 5, morale: 2 }, result: 'El club lo agradece. Ese número ya no existe.' },
      { label: 'Colgar y bloquearlo', effects: { morale: 3 }, result: 'Duermes tranquilo. Era lo importante.' }] },
  { id: 'cantera-visita', title: 'Te esperan en la cantera', text: 'Los de once años quieren hacerte preguntas. Las han escrito en cartulinas.',
    options: [
      { label: 'Contestarlas todas', effects: { fans: 5, charisma: 3, energy: -3 }, result: '«¿Cuánto cobras?» fue la primera. «¿Me das la mitad?», la segunda.' },
      { label: 'Jugar con ellos', effects: { morale: 7, energy: -6, fans: 3 }, result: 'Once contra uno. Perdiste.' }] },
  { id: 'racha-fria', title: 'Una bota en la basura', text: 'Después de otro partido gris has tirado las botas a la basura. {who} las ha recogido.', when: 'form-low',
    options: [
      { label: 'Pedirle consejo', effects: { form: 0.2, dressingRoom: 5 }, result: '«Yo las quemé una vez. Luego marqué cinco seguidos.»' },
      { label: 'Cambiar de botas', effects: { morale: 5, money: -0.3 }, result: 'Nuevas, brillantes y un número más pequeñas.' },
      { label: 'Volver a las del barrio', effects: { form: 0.15, innerCircle: 4 }, result: 'Están rotas. Son perfectas.' }] },
  { id: 'mural', title: 'Una pared con tu cara', text: 'Han pintado un mural tuyo en el centro. La nariz no es la tuya, pero emociona igual.', when: 'form-high',
    options: [
      { label: 'Ir a firmarlo', effects: { fans: 9, morale: 4, energy: -2 }, result: 'Trescientas personas y quien lo pintó, llorando.' },
      { label: 'Pedir que pinten al equipo', effects: { dressingRoom: 9, fans: 3 }, result: 'Ahora sois once en la pared. Once narices raras.' },
      { label: 'Pasar de noche a verlo', effects: { morale: 7 }, result: 'Te quedas diez minutos en silencio, con la capucha puesta.' }] },
  { id: 'banquillo-frio', title: 'Un sitio en el banquillo', text: 'Tu nombre lleva días lejos del once. {who} te dice que pidas explicaciones.', when: 'coach-low',
    options: [
      { label: 'Ir a hablar con calma', effects: { coach: 9, morale: 2 }, result: 'Te enseña tres vídeos. Duelen, pero ayudan.' },
      { label: 'Entrenar el doble', effects: { coach: 7, energy: -12, form: 0.1 }, result: 'No dice nada, pero apunta algo en la libreta.' },
      { label: 'Quejarte en redes', effects: { coach: -12, fans: 5, press: 4 }, result: 'Un emoji. Medio país lo interpreta.' }] },
  { id: 'inversion', title: 'El negocio del siglo', text: 'Un primo tuyo quiere abrir un restaurante con tu nombre. «Es imposible que salga mal.»',
    options: [
      { label: 'Poner el dinero', effects: { money: -3, innerCircle: 9, fans: 3 }, result: 'El plato estrella lleva tu dorsal. La cuenta la pagas tú.' },
      { label: 'Poner solo el nombre', effects: { money: 0.5, innerCircle: 3 }, result: 'Tu foto está en los baños. No era el trato.' },
      { label: 'Decirle que no', effects: { innerCircle: -5, morale: 1 }, result: 'Se enfada hasta Navidad.' }] },
];
/** Dónde pasa cada una. */
export const MORE_SETS = {
  'penalti-pedido': { at: 'campo', with: ['yo', 'mate'] }, 'nino-hospital': { at: 'clinica', with: ['yo', 'peque'] }, apodo: { at: 'vestuario', with: ['yo', 'mate'] }, vecinos: { at: 'casa', with: ['yo'], night: true },
  nutricion: { at: 'casa', with: ['yo'] }, documental: { at: 'despacho', with: ['agente', 'yo'] }, idioma: { at: 'vestuario', with: ['yo', 'joven'] }, 'entrada-dura': { at: 'campo', with: ['yo', 'mate', 'entre'] },
  'apuesta-amigos': { at: 'calle', with: ['yo'], night: true }, 'cantera-visita': { at: 'campo', with: ['yo', 'peque'] }, 'racha-fria': { at: 'vestuario', with: ['yo', 'mate'] }, mural: { at: 'calle', with: ['yo', 'mate'] },
  'banquillo-frio': { at: 'pasillo', with: ['yo', 'mate'] }, inversion: { at: 'casa', with: ['yo'] },
} as const;
