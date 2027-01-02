# Estado

El juego es solo modo carrera: empieza a los 15 años y termina en el retiro, con su resumen.

| Capa | Estado |
|---|---|
| Partido 2D: 5 contra 5 en el barrio y 11 contra 11 oficial, porteros, faltas, saques, cambios, repetición de goles | Hecha |
| Carrera: 7 ligas, Copa, Copa de Europa, selección, ascensos, entrenamientos, edad y retiro | Hecha |
| Plantillas y entrenadores reales (Wikipedia) | Hecha; el nivel de cada jugador es una estimación |
| Contratos, cláusulas, cesiones, lesiones, recaídas, patrocinadores y 16 sucesos | Hecha |
| Estadios con público, día/tarde/noche, lluvia y nieve, menús animados | Hecha |
| Historia: encargos del DT, rival de tu generación, derbis, prensa y escenas grandes | Hecha |
| Tu semana: nueve actividades jugables distintas y tutorial en la cancha | Hecha |
| Vida: casas, coches, botas, ropa y personal, con ruina incluida | Hecha |
| Jugadas: doce habilidades con puntos y huecos | Hecha |
| Tanda de penaltis, fuera de juego, barrera | Hecha |
| Selección: clasificación, grupos, semifinal y final | Hecha |
| Partido rápido para uno o dos | Hecha |
| Cambio de jugador en partido rápido, balón parado con fundido y colocación, ayuda para recibir | Hecha |
| Pase con potencia y margen, campo de 126 × 84 m y portero que atrapa con las manos | Hecha |
| Cambio automático de jugador con tres modos y marca del siguiente | Hecha |
| Barra de fuerza en pase, elevado y tiro; pases que no rebotan; campo de 136 × 90 m y efectos nuevos | Hecha |
| Cámara en el balón tras cada negro, córner con mira y tres golpeos, flecha de dirección | Hecha |
| Escenas (`app/films.ts`, `main/cinema.ts`): alineaciones, salida y saludo, tarjetas, cambios con 5 salidas y 5 entradas, fuera de juego con línea | Hecha |
| Portero que abraza el balón y no entra en su arco, saque de meta con el área libre, saques sin conducir ni doble toque, cabezazo con el botón de tiro | Hecha |
| Barrida que se paga y puede lesionar, tiros más dirigidos según el remate, tiempo añadido sin cortar jugadas | Hecha |
| Teclas por manos con tres repartos; rival quieto en los saques; penaltis apuntando con la palanca (`engine/match/penalty.ts`) con tiro, picado y raso; barra en el pase al espacio; saque de manos protegido | Hecha |
| App de Android y botones A, B y C | Hecha |
| Redes sociales | Hecha |
| Dificultad ajustable y estilos de juego | Hecha |
| Gestos, paradas y celebraciones | Hecha |
| Música de menús y cánticos por club | Hecha |
| Decisiones que vuelven, amigo y mentor | Hecha |
| Museo, récords y logros | Hecha |
| Segunda generación | Hecha |
| Celular | Hecho y probado en un teléfono simulado; falta uno real |
| Portada animada | Hecha |
| Europa League, Conference League y Mundial de Clubes | Hecha |
| Día de partido (v17): ley de la ventaja, árbitros con carácter, volea y chilena, rabia al fallar, segunda camiseta, mejor del partido, mapa de tu partido, regalar la camiseta y charla del descanso (`config/matchday.ts`, `app/after.ts`, `app/halftime.ts`; captura con `node scripts/e2e.ts <carpeta> jornada`) | Hecha |
| Tanda v27: control antes de pasar y pases al espacio que llegan (`engine/match/lead.ts`), controles que casi nunca se escapan, cámara que no pierde a tu jugador, nombres al tocar el balón (`render/names.ts`), repetición del fuera de juego en cuatro tiempos, equipos grandes arriba (`config/giants.ts`), frases nuevas de descanso (`config/halftime.ts`), gastar con animación y sonido (`main/spend.ts`), carácter de 517 jugadores (`config/characters.ts`), más entrevistas y sucesos (`data/*-more.ts`) sin repetir los recientes, «Simular 5» de cinco y selecciones para el mánager (`engine/manager/nation.ts`) | Hecha |
| Tanda v28: 18 historias con dos decisiones y varios finales, que suben atributos (`app/tales.ts`, `data/tales*.ts`; captura con `node scripts/e2e.ts <carpeta> historias`) | Hecha |
| El Parque (pachangas) | Sin hacer |

## Decisiones

- Campo oficial de 105×68 m y pista de barrio de 50×31 m con muros.
- Partes de 2 minutos (de 1 a 3 en Ajustes); en la calle, la mitad.
- Plantillas de 20, ligas de 10 clubes y 18 jornadas para que una temporada no se haga eterna. Las divisiones son fijas al empezar y luego cambian con ascensos y descensos entre Segunda y LaLiga.
- Solo controlas a tu jugador, nunca a un compañero. La IA cubre tu zona si la dejas y presiona sin esperarte; pedir el balón hace que te miren antes.
- Cada hueco de la semana se juega: circuito, uno contra uno (paradas si eres portero), rondo, faltas, respiración y cuatro tipos de conversación. Un ejercicio rinde entre 0,5 y 1,7 veces un entrenamiento normal. «Simular 5» entrena solo.
- El carácter de quien te escucha decide qué respuesta le gusta. Con la prensa ninguna es perfecta.
- El rival es inventado, juega de verdad en la plantilla de su club y crece a tu ritmo para no descolgarse.
- Las caras de unas cien figuras son una aproximación en bloques; el resto son al azar, pero estables.
- La historia vive en `story` y es opcional en el guardado: las partidas anteriores la empiezan al cargar.
- El fuera de juego se puede quitar en Ajustes; en la calle no existe. La IA aguanta en la línea.
- En la tanda tiras siempre el tercero. Si eres portero, los paras tú.
- La selección tiene su propio criterio: tu OVR más lo que hayas hecho con ella. Hay torneo cada dos veranos y van ocho: al Mundial optan las 24 selecciones; a la Eurocopa o a la Copa América, las 12 de tu continente. El otro torneo continental no se juega.
- El partido rápido es lo único donde llevas a todo el equipo. Usa un mundo aparte y no toca la carrera.
- Las botas suben un atributo solo en el campo. Si no puedes pagar los gastos pierdes al personal, luego el coche y al final la casa.
- Las jugadas suman también en los partidos simulados, un poco.
- «Se adapta» mueve los atributos del rival hasta ±12 puntos según resultado y nota. Los tuyos no se tocan nunca.
- Una promesa son dos goles, participaciones o victorias en cinco partidos. Solo hay una viva a la vez.
- El amigo sale de una buena charla de vestuario; el mentor, de acabar un curso con la confianza del DT en 78 o más.
- Los récords parten de cifras reales aproximadas, multiplicadas por 0,42 porque aquí se juegan menos partidos.
- El hijo o la hija empieza en el mismo mundo, al cumplir quince. Hereda hasta 7 puntos de techo y 4 de nivel, según el legado.
- La música y los cánticos se generan en el momento: ninguna melodía es de una canción real.
- Competiciones con su nombre oficial, patrocinador incluido, según la temporada 2025-26. La copa sale del país de tu club.
- Europa League y Conference League tienen ocho equipos y empiezan en cuartos. Los puestos salen de la liga, detrás de los de Champions.
- El Mundial de Clubes es en 2029 y cada cuatro años: los ocho cuartofinalistas de la Champions y ocho clubes de fuera de Europa, que no te pueden fichar.
- Las partidas antiguas reciben al cargar los clubes y selecciones nuevos; las dos copas europeas, en su siguiente temporada.
- Escudos genéricos con los colores de cada club.
- Con los años, los retirados se sustituyen por jugadores inventados.
- Casilla opcional al crear la carrera para jugar con clubes y jugadores ficticios.
- En la gala ganan jugadores según una temporada estimada: la máquina no guarda los goles de cada uno. Va todas las temporadas, estés nominado o no.
- El periódico cuenta cosas que pasan de verdad en ese mundo: los técnicos destituidos cambian y los fichados se mueven de club.
- Con una lesión, la promesa a la prensa o al DT se congela y sigue cuando vuelves.
- La app solo se usa en horizontal. En el navegador del celular, de pie, pide girarlo.
- «Dos celulares por wifi» solo sale en la app de Android. «2 en este celular» queda como extra.
- Cada título tiene su celebración: estadio, barrio, vestuario, autobús o avión, con su trofeo. Si estás lesionado, la ves de paisano.
- A quien se queda quieto con el balón se le quita limpio, casi sin falta.
- En una falta directa el balón sube y baja por encima de la barrera (`overWall`, `ball.dip`). Aun así, la barrera corta más o menos una de cada cinco.
- Los toques de B pidiendo el balón no cuentan como pase durante 0,35 s; mantenerlo sí.
- Los gestos (`mood`) solo se ven, no cambian el partido. Se revisan con `node scripts/e2e.ts <carpeta> gestos`.
- De juvenil no hay prensa ni directiva: en su lugar, «La plaza». Se entrena en un campo pequeño que rota (parque, solar, municipal, colegio) y los partidos de barrio también cambian de campo (`render/grounds.ts`).
- A, B y C miran a dónde apuntas (`engine/match/intent.ts`): a portería tiran los tres, a un compañero pasan los tres. A balón parado, cada uno hace lo de siempre. Con la A y cerca del área, arriba y abajo eligen palo.
- En el saque del medio nadie se mueve hasta que sale el balón.
- El DT te puede cambiar (`engine/match/bench.ts`, `config/coaching.ts`): por nota baja desde el 58 o por cansancio desde el 62, siempre con aviso y 7 minutos para arreglarlo; por rotación, sin aviso y nunca perdiendo. Al portero no.
- Riñas (`engine/match/brawl.ts`): solo tras una falta, una por partido. Las calientan un derbi, las faltas acumuladas y un marcador apretado desde el 75. Traen tarjetas en el momento y, en la carrera, relaciones, sanción de tres partidos si te echan y una charla con el DT.
- A, B y C con balón piden mantenerlas 0,13 s (`LEAST` en `platform/browser.ts`); un roce no suelta nada.
- La liga juvenil es la de tu país (`data/youth.ts`): mismos diez clubes por dentro, con otros nombres, colores, campos y jugadores. Las partidas ya empezadas se quedan como estaban.
- Los países sin liga ganan una (`data/homes.ts`) y los americanos, además, la de Brasil (o Argentina, si eres de Brasil). Solo entra en tu partida. Clubes reales con plantillas inventadas y nivel aproximado.
- Ofertas (`career/homeland.ts`): primero tu país, luego tu continente, luego el mundo, según nivel, fama y techo. Con un techo de 92 o más puede llamarte un grande directamente.
- En juveniles se cobran 5 € por fecha y no hay primas.
- Los partidos simulados también tienen ficha (`career/matchsheet.ts`): goles, tarjetas y cambios inventados que cuadran con el marcador y con lo tuyo.
- Arco de 10,8 × 3,1 m (antes 8 × 2,6), y el portero llega y se lanza un 35 % más.
- Cantera (`career/academy.ts`, `config/academy.ts`): a los 16 o 17 un club mejor que tú te ofrece su filial, siempre junto a un club pequeño que te hace debutar ya. La liga nace al firmar y se archiva cuando sales: en ES, DE, NL, PT, FR, BE, CH y PE son cuatro filiales y seis clubes de una categoría inferior, sin copa; en el resto, solo filiales (`RESERVES`). Subes en el mercado de invierno o de verano si estás a 10 puntos o menos del primer equipo (la confianza del DT y la forma ayudan); a los dos años sin subir, quedas libre. Al subir, o si eliges el club pequeño, hasta los 19 no bajas de la rotación.
- Título con el filial: celebración propia (`filial`, plano `campo` en `render/titles.ts`): campo de entrenamiento, poca gente, tu familia y el DT del primer equipo. Vale para su liga y, donde la hay, su copa.
- Libertadores (`career/libertadores.ts`): 16 clubes, cuatro de cada liga sudamericana de tu partida y uno por cada otro país. Las partidas viejas la reciben al abrirse.
- Inicio (`ui/create.ts`): el puesto se toca en el campo, y tres equipos de barrio (`startOptions`) te ofrecen sitio con un dorsal entre el 21 y el 49.
- Metas del curso (`career/aims.ts`): tres de ocho; si no eliges, las pone el juego tras unas fechas. Se cobran al cerrar el curso.
- Agente (`career/agent.ts`): pedir traspaso o cesión se resuelve en el siguiente mercado; el club soñado llama 8 de cada 10 veces cuando cumples los cuatro pasos.
- Mesa de negociación (`career/bargain.ts`, `config/bargain.ts`, `ui/bargain.ts`, `ui/deal.ts`): una por mercado con tu club y una por oferta. Vas tú o va tu agente. El club acepta, se niega (gasta paciencia) o hace una contraoferta. La fuerza sale del curso, las metas, los títulos y quién más te quiere. Nada vale hasta firmar; si te levantas de una oferta de fuera, queda en pie lo pactado.
- La mesa se juega en el despacho del club: `render/office.ts` pinta la sala, `main/deal.ts` lleva el diálogo y `ui/deal.ts` los botones; el guion sale de `dealTalk` en `app/bargain.ts`. Una contraoferta se responde en 20 segundos; callarse cuenta como «así no». Se prueba con `node scripts/e2e.ts <carpeta> sala`.
- La cesión con opción fija el precio al firmarla. Con 6,8 de nota y el 45 % de los minutos te compran, y tú decides en el mercado de verano. Un papel mejor pactado en la mesa es una promesa: si juegas menos de la mitad (60 % si era estrella), sin lesión larga, la puedes reclamar.
- Dorsal (`career/number.ts`): uno por curso; un número con dueño se gana siendo titular, con el DT a favor y rindiendo más.
- Carácter (`career/persona.ts`), capítulos (`career/chapters.ts`) y retos (`match/dare.ts`). El reto vive en `Game`, no en el partido: no toca la simulación ni el modo de dos celulares.
- Al retirarte pasas por la fase `despedida` (`career/farewell.ts`): un partido opcional que no cuenta en tus números; en el 80 te cambian.
- Las plantillas reales salen de Wikipedia en inglés (`scripts/fetch-rosters.ts nuevos`). A quien no tiene página propia se le pone una edad normal; el nivel de todos es estimado. Solo entran en carreras nuevas.
- Consumo (v16): `main/pace.ts` limita los dibujos a 60 por segundo (30 tras las alineaciones y el final, y en los menús sin movimiento); en pausa no se dibuja. La app pide la pantalla a 60 Hz. La grada quieta se copia de una sola imagen. Se vigila con `scripts/e2e.ts <carpeta> coste` y `igual`, este último con `JUEGO=<otra versión>` para comparar la imagen.
- Campo de práctica (`match/practice.ts`): siete ejercicios en media cancha con el motor del partido, sin reloj; con o sin portero, defensas y compañeros. No gasta hueco de la semana.
- Grada (`app/support.ts`, `render/support.ts`): pancartas al ser querido, mosaico y bengalas en derbis y finales. Se pintan una vez y se copian; no tocan el sonido.
- Capitán (`match/captain.ts`, `config/captain.ts`): sorteo, hablar con quien arbitra y frenar a un compañero en una riña. Solo con el rol de capitán.
- Socio (`career/partner.ts`) y juvenil a tu cargo (`career/protege.ts`): se ven en «Tu gente», pestaña Equipo.
- Museo caminable (`app/hall.ts`, `render/hall.ts`, `main/hall.ts`): no dibuja nada si estás quieto lejos de una vitrina.
- El Parque (`data/park.ts`, `match/park.ts`, `career/park.ts`): ocho retos en orden, uno por fecha, 7 de energía. Ganar el primero de cada uno da su premio; la revancha, dinero y moral. Las botas Asfalto y Corona solo se ganan ahí.
- Botón C sin balón en la carrera (`match/help.ts`): con el rival, un compañero más sube a presionar 2,5 s; con los tuyos, la pides al hueco. C nunca se esconde. En PC, la Q.
- Salida siempre a la vista (`ui/exit.ts`): de una pestaña a la semana y de ahí a la portada; Escape y «atrás» en Android hacen lo mismo. Salir de un partido lo deja sin jugar.
- El dibujo no mueve las piernas de quien no avanza y para los gestos en descanso, final y balón parado ya colocado (`render/gait.ts`). El pase adelantado guarda la foto exacta del campo (`pass.still`); las líneas se ponen en el último píxel de cada muñeco, y al defensa se le arriman los centímetros de diferencia de postura.
- Logo (`ui/logo.ts`): futbolista de espaldas con el 10 sobre un escudo y «DORSAL» con un balón por «O». Una sola lista de trazados para la portada, la pestaña y el icono de Android (`scripts/logo.ts` lo genera al hacer la app). El pentágono minimalista anterior no gustó.
- v19 · Ligas (`data/homes.ts`): 27 primeras divisiones; `MAJORS` son las que se cargan en toda carrera, con segunda división en España, Inglaterra, Alemania, Italia, Francia, Brasil y Argentina. Los filiales solo existen en los países de `config/academy.ts`. Las segundas divisiones no dan plaza en la Libertadores.
- v19 · Selecciones: 49. El Mundial es de 16 (cuatro grupos, cuartos, semis y final); el torneo continental, de 8. Las partidas viejas reciben ligas y selecciones al cargar (`career/hydrate.ts`).
- v19 · Escudos (`data/crests.ts`, `ui/badge.ts`): una línea de texto por club con silueta, colores y figura, dibujados a mano y simplificados. Quien no tiene línea lleva el escudo genérico (`ui/kit.ts`). En partidas con clubes ficticios, todos genéricos.
- v19 · Menús (`ui/menu.css`, todo bajo `.menus`): paleta oscura índigo con azul violeta y verde menta. No afecta al partido. La semana está en `ui/week.ts`: un grupo de acciones y una ficha abierta a la vez.
- v19 · Grada (`app/crowd.ts` decide, `main/crowd.ts` suena) y dificultad (`match/difficulty.ts`, `BALANCE.difficulty`): «Se adapta» aprende de tus goles y tu nota.
- v21 · Historias (`types/plot.ts`, `config/plots.ts`, `data/plots.ts`, `career/plot.ts`, `match/plot.ts`): cada partido que juegas trae una de 24, sacada de lo que pasa en tu carrera, con una misión, algo que ganar o perder y un giro posible entre el 54 y el 70. No se repite ninguna de las 6 últimas. Lo que haces en la semana cambia tu partido (`PREP`) y vale doble si es lo que pedía el rival (`fits`). El ánimo también cuenta.
- v21 · Racha de jugadas (`match/flow.ts`): encadenar jugadas distintas (regate, pared, robo, pase al hueco…) mejora tu remate; repetir el tiro lejano hace que el portero te lo lea. En algunas historias un rival te marca al hombre.
- Las `@keyframes` de `style.css` y `menu.css` comparten nombres: una repetida pisa a la otra (pasó con los carteles del partido y el confeti). Lo vigila `tests/plot.test.ts`.
- v22 · Puntos de partida (`types/origin.ts`, `config/origins.ts`, `data/origins.ts`, `career/origin.ts`, `app/origin.ts`, `ui/create.ts`): el barrio, cinco historias con 18 años o a tu manera, futbolista real y leyenda; en agosto, enero o marzo. Si empiezas con el curso en marcha, la tabla anterior es simulada y ese curso no hay metas.
- v22 · Cada puesto, su carrera (`config/roles.ts`, `data/roles.ts`, `career/roles.ts`, `match/roles.ts`, `match/roledrills.ts`): ocho perfiles con sus entrenamientos, encargos, metas, misiones, jugadas y nota. Se cuentan paradas, robos, pases que hacen daño y regates (`Deeds`). Doce ejercicios nuevos; el portero tiene tutorial, práctica, charlas, prensa, descanso y fichas propias. Capturas: `node scripts/e2e.ts <carpeta> puestos [pc|cel] [POR,DFC…]` y `origenes`; carrera entera de un puesto con `PUESTO=POR`.
- v23 · Cinco carreras a la vez (`app/slots.ts`, `ui/slots.ts`, `persistence/pack.ts`): la que está en juego se guarda como siempre; las otras, comprimidas en su hueco. Las partidas viejas ocupan el primero.
- v23 · Toque corto de A con el balón: lo suelta al momento y más suave; es tiro o pase según dónde estés y a dónde apuntes.
- v23 · Estirada del portero (`match/dive.ts`, `render/dive.ts`): si hace falta se lanza de verdad, vuela hacia el balón, lo atrapa o lo desvía, cae al piso y tarda en levantarse. En el aire atrapa menos (`goalkeeper.hold.dive`). Capturas: `node scripts/e2e.ts <carpeta> estirada`.
- v23 · Modo Mánager, fase 1 (`types/manager.ts`, `config/manager.ts`, `data/manager.ts`, `engine/manager/`, `app/dt.ts`, `app/dugout.ts`, `ui/dt*.ts`, `ui/dt.css`, `main/dt.ts`). La carrera es la misma `CareerState` con `manager` dentro: `st.player` presta nombre, cara y club al DT, y el calendario, la liga y el partido son los de siempre. En el partido se lleva a todo el equipo.
  - Dinero: un solo fondo repartido entre fichajes y sueldos (deslizador, 50 a 80 %); cada fecha queda apuntada por partidas en `money.sheets`.
  - Directiva: ultimátum por debajo de 35 y despido por debajo de 20, con seis partidos de margen al llegar. Quien llega a mitad de curso responde solo por su parte de los objetivos.
  - Banquillos: cada DT tiene seguridad, estilo y prestigio; hay despidos, interinos, robos entre clubes y retiradas. Al fichar uno, cambia la forma de jugar del club.
  - Situación real (`data/situation.ts`, a 31-12-2026): puesto, puntos, dinero y nota de cada club. `mood` mueve lo que pide la directiva, la afición y la seguridad del DT; `purse`, el presupuesto. Se apaga cada verano (`market.fade`).
  - Pruebas: `tests/manager.test.ts` y `node scripts/e2e.ts <carpeta> manager pc|cel`.
- v24 · Modo Mánager, fases 2, 3 y 4. Las partidas de la v23 se completan solas al abrirlas (`engine/manager/upgrade.ts`).
  - Pizarra y vestuario (`types|config|data/team.ts`, `engine/manager/{lineup,tactics,shape,staff}.ts`, `app|ui/dt-team.ts`): seis dibujos, estilo, mentalidad, presión, línea, ritmo, amplitud, capitán y lanzadores. Cada jugador tiene energía, ánimo, forma, lesiones y sanciones; cada estilo gana y pierde contra otros; un dibujo nuevo tarda en dominarse. Seis ayudantes.
  - «Dirigir»: el partido se juega solo y tú mandas desde la banda, a ×1, ×2 o ×4 (`match/touchline.ts`). El mismo menú sale al pausar si juegas tú.
  - Mercado (`types|config|data/trade.ts`, `engine/manager/{trade,bids,sales,scouts,academy}.ts`, `app|ui|main/dt-trade.ts`): traspasos, cesiones con opción, libres, ventas, traspasos entre los demás, viajes de ojeadores y cantera. Dos ventanas; con el mercado cerrado solo se fichan libres. Quien es mucho mejor que tu equipo no viene. Objetivos nuevos: vender, fichar a alguien de nivel y subir chicos.
  - Imprevistos, prensa, redes y noticias (`types|config|data/press.ts`, `engine/manager/{events,press,social}.ts`, `app|ui/dt-press.ts`): 26 imprevistos con decisiones, 18 preguntas de prensa, buzón y noticias del mundo. Lo que no contestas en dos fechas se decide solo. Lo que dices antes de un partido se mide después.
  - Pruebas: `tests/manager-{team,trade,press}.test.ts` y `node scripts/e2e.ts <carpeta> manager2|manager3|manager4 pc|cel`.
- v24.1 · Duke Verduin (portero, 41) en el PEC Zwolle. `rosters.ts` solo guarda 20 fichas y dos porteros por club; quien falte se añade a mano en `src/data/extras.ts`, que el script de plantillas no toca. También llega, una sola vez, a las partidas ya empezadas. Pruebas: `tests/extras.test.ts` y `e2e.ts <carpeta> zwolle pc|cel`.
- v25 · Escenas con diálogo en las dos carreras y menú del mánager nuevo.
  - Guiones en `data/scenes.ts` (jugador) y `data/scenes-dt.ts` (mánager). `app/stage.ts` los convierte en planos; `app/director.ts` mira la partida antes y después de cada orden y decide qué se enseña (`app/scenes.ts`, `app/scenes-dt.ts`). El juego no sabe que las escenas existen: con y sin ellas la partida es la misma, salvo lo que contestas dentro.
  - 14 decorados en perspectiva dibujados por código (`render/space.ts`, `render/sets/`), con cámara general, media y cerca (`render/stage.ts`). Los reproduce `main/scene.ts`: 30 dibujos por segundo en el celular.
  - Ajuste «Escenas»: todas, solo las importantes o ninguna. Siempre se pueden saltar; si hay algo que decidir, «Saltar» lleva a la pregunta.
  - Modo Mánager: de diez pestañas a cuatro y los ajustes. El Despacho enseña el partido, lo que te espera antes y una sola ficha abierta.
  - Pruebas: `tests/scenes.test.ts` y `node scripts/e2e.ts <carpeta> vida pc|cel`. Los demás recorridos van sin escenas.
- v26 · Mercado con precios de verdad, negociación en la mesa, ligas completas, comentarista y más vida de vestuario. La lista pedida está en `docs/07-TANDA-V26.md`.
  - Mercado: `config/trade.ts`, `engine/manager/table.ts` y `papers.ts`. Los plazos cuentan enteros contra lo que el club puede pagar.
  - Ligas de 20 (Bundesliga, Ligue 1 y Perú, 18) a una vuelta de 19 fechas; torneos europeos con fase de liga de 6 fechas. Las partidas viejas conservan sus ligas de 10.
  - Comentarista: frases en `data/commentary.ts`, qué decir y cuándo en `app/booth.ts`, la voz en `platform/voice.ts` (navegador) y `MainActivity.java` (Android). Usa las voces en español que tenga el aparato: en PC las buenas son las de Microsoft Edge.
  - Escenas nuevas: sorteos (`app/draw.ts`), día a día (`data/daily.ts`, `data/daily-dt.ts`) y planes con el grupo (`data/daily-dt.ts`, `engine/manager/group.ts`).
  - Pruebas de navegador nuevas: `mesa`, `marcador` y `dia`, con `pc` o `cel`.
