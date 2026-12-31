# Plan de pruebas

`npm test` usa el ejecutor de Node, sin librerías. `npm run check` añade la comprobación de tipos.

## Se ejecuta ya

| Invariante | Archivo |
|---|---|
| **Rebote y límites.** 200 tiros al azar en cuatro superficies: nunca se salen, nunca ganan velocidad horizontal, acaban parados | `ball.test.ts` |
| Cada bote más bajo; mojado rueda más que seco y barro; el efecto curva hacia su signo | `ball.test.ts` |
| Gol, alto y fuera se distinguen; ningún tiro atraviesa la portería sin contar | `ball.test.ts` |
| **Cláusula.** Entera y dentro de límites para todo OVR 50–99 y edad 15–41; rebajada ≤ estándar ≤ blindada | `clause.test.ts` |
| El pago cuadra al euro y no deja caja negativa | `clause.test.ts` |
| **Migración.** Parte del estado que genera el propio código v5; conserva caja, goles, OVR, club y tabla | `migration.test.ts` |
| Ida y vuelta idéntica; valores imposibles acotados; saves rotos o futuros rechazados con motivo | `migration.test.ts` |
| **Edad y retiro.** 150 trayectorias de atributos (6 arquetipos × 25 semillas) de los 15 a los 41: pico entre 24 y 33, declive físico anual desde los 33, oficio estable hasta los 36 | `aging.test.ts` |
| Etapas en orden; límites de retiro; cambio de año y cumpleaños | `aging.test.ts` |
| Mismo azar, mismo resultado | `aging`, `ball` |
| Capas, motor sin navegador, tamaño de archivos | `architecture.test.ts` |
| **Partido.** Mismo partido con la misma semilla y entradas, también guardando a mitad; estado válido en todo momento; presión limitada; el mejor equipo gana más; postes y larguero | `match.test.ts` |
| **Carrera.** 24 carreras completas de los 15 a los 41 sin bloqueos; mismos partidos por club; guardar y cargar no cambia el futuro; sin dinero ni OVR infinitos; recaídas con tope; totales del retiro = suma por clubes | `career.test.ts` |
| Plantillas: 20 fichas por equipo, con portero y dorsales sin repetir | `rosters.test.ts` |
| Las camisetas nunca se confunden, en todos los cruces posibles | `kits.test.ts` |
| Ejercicios: terminan siempre, premian la destreza y quedarse quieto rinde menos; charlas con respuestas buenas y malas | `week.test.ts` |
| Encargos, rival presente en una sola plantilla toda la carrera, titulares sin huecos y guardados sin historia | `story.test.ts` |
| Solo controlas a tu jugador; pedir el balón hace que te llegue más | `match.test.ts`, `match-calling.test.ts` |
| Compras, ruina, jugadas y su efecto medido en cientos de tiros | `life.test.ts`, `skills.test.ts` |
| Penaltis: quién gana, acierto entre 62 y 88 %, marcador intacto; fuera de juego | `shootout.test.ts` |
| Selección: calendario completo cada dos años y convocatoria según nivel | `national.test.ts` |
| Partido rápido de dos y redes sociales | `quick.test.ts`, `social.test.ts` |
| Colocación en cada balón parado, cambio de jugador y ayuda al recibir | `setpieces.test.ts` |
| Dificultad y estilos cambian de verdad los partidos | `difficulty.test.ts`, `styles.test.ts` |
| Promesas, ecos, amigo y mentor, con textos sin huecos en dos carreras | `memory.test.ts` |
| Récords, logros y dos generaciones seguidas en el mismo mundo | `legacy.test.ts` |
| Tres copas europeas y Mundial de Clubes completos; sus títulos; partidas antiguas al día | `cups.test.ts` |
| Coherencia de `BALANCE_CONFIG` | `balance.test.ts` |

Se comprobó que los tests fallan cuando deben, introduciendo cinco errores a propósito: `document` en el motor, una importación prohibida, un muro que da energía, un pago sin fondos y una migración que olvida convertir los miles.

## Recorrido en navegador

`npm run e2e` abre `jugable/index.html` en Edge o Chrome sin ventana y juega como un usuario: crea jugador, mueve, pausa, termina el partido, pasa temporadas, recarga la página, continúa y se retira. Falla si hay un error de consola o una pantalla sin salida, y deja capturas en `capturas/`.

`node scripts/e2e.ts <carpeta> semana` recorre las nueve actividades y las escenas; `extra`, lo de después: vida, jugadas, tanda, selección, amistosos y redes; `nuevo`, dificultad, gestos, música, memoria, museo y herencia; `celular`, un teléfono simulado con dos dedos a la vez; `copas`, un partido europeo y otro del Mundial de Clubes; `portada`, la animación de inicio en seis momentos y en teléfono; `visual`, los estadios con distinta luz y clima. Lánzalos de uno en uno.

`saques` recorre los balones parados con su fundido y el cambio de jugador. `node scripts/steals.ts` cuenta robos por partido y `node scripts/receive.ts` los pases recibidos con y sin ayuda. `node scripts/passes.ts` dice cómo acaban los pases de una persona que apunta regular. `node scripts/switching.ts` mide el cambio automático: cuánto salta y si te da al bien situado. `node scripts/finishing.ts` cuenta cuántos tiros entran según distancia y barra.

## Sin probar

Mando, controles táctiles en un teléfono real y otros navegadores.
