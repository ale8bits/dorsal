# Auditoría de la v28 (1-1-2027)

Cómo se hizo: 41 carreras de jugador (los diez puestos, seis orígenes, tres jugadores reales y cuatro leyendas; 36 llegaron a la retirada y 5 se cortaron por tiempo) y 12 de DT (10 temporadas casi todas; clubes grandes y pequeños, Francia, Perú y dos sin equipo). Las jugó un robot con las reglas reales del juego, casi siempre simulando los partidos. Además, pantallas a mano en PC y tamaño celular. Ninguna se bloqueó. No se ha cambiado el juego.

«Vago» = robot que no entrena, no habla y no compra. «Listo» = robot que aprovecha la semana.

## A. Incongruencias

| # | Qué pasa | Dato | Dónde |
|---|---|---|---|
| A1 | El sueldo se hunde con la edad aunque seas figura | Delantero de 90, capitán del Madrid: 627.750 €/semana a los 29, 3.686 a los 40 | `career/market.ts`, sueldo = 0,25 % del valor de mercado |
| A2 | Al DT casi no le echan: el objetivo baja con el equipo | PEC Zwolle sin hacer nada: último 4 veces, un curso 1-2-17, diez años en el cargo. Getafe descendió con la directiva al 70 % | `manager/goals.ts` `targetPlace` |
| A3 | La fama del DT sube perdiendo | Ese mismo Zwolle: de 12 a 46 | `manager/board.ts` |
| A4 | Selección y club tienen copias distintas del mismo jugador | Desfase de 3+ puntos: 145 de 617 en 2026, 202 de 591 en 2028. En 2040 solo 59 de 980 seleccionados tienen un tocayo en un club | `career/season.ts` `ageClubs` |
| A5 | Los canteranos mezclan nombres de todo el mundo | En ADT Tarma: «Maximilian Suzuki», «Roberts Kovačević» | `career/season.ts` `ageClubs` |
| A6 | En la carrera de jugador casi nadie más ficha (corregido: al principio puse «nadie», y no es cierto) | Cada verano cambian de club unos pocos, solo entre los grandes; el resto sigue donde estaba | `career/worldnews.ts` |
| A7 | Si no renuevas, aparecen chavales buenísimos gratis | Madrid y City del robot vago: media de 18-19 años, con juveniles de 90-94, y siguen arriba | `manager/season.ts` |
| A8 | Un juvenil de 63 juega en el PSG campeón | Cuatro cursos, unos 10 partidos cada uno, nota 5 | reparto de papeles |
| A9 | Seguidores sin techo | 8.053 millones: la población del planeta | `career/social.ts` |
| A10 | Texto roto: se lee `{who}` | 3 respuestas; salió en casi todas las carreras | `drama.ts` `resolveDecision` no rellena el resultado |
| A11 | Jugar y simular no dan lo mismo | Con 82, la máquina jugando por ti: 1,5-3,6 y 22 % de victorias; simulando: 1,8-1,5 y 49 %. Muestra corta (18-24 partidos). Probable causa: el ajuste de dificultad refuerza al rival al jugar. Afecta cuando el DT te cambia y el resto se completa solo | `game.ts` `fastForward` |
| A12 | Portero con 8,56 de nota media encajando 3,3 | Simulando: 6,49 | nota del portero |

## B. Monótono o sin impacto

- B1. La escena de inicio de partido tiene tres frases: unas 150 veces cada una por carrera. La de DT, igual.
- B2. Balón de Oro: 14-21 por carrera en los atacantes que llegan a 92+. El listón es fijo, no compite con los demás. Incluso un MCD vago ganó 7.
- B3. La fama llega a 100 hacia los 20-25 y no baja.
- B4. El dinero no sirve: se acaba con cientos o miles de millones y lo más caro cuesta 7,5. Casi todo viene de patrocinadores.
- B5. Trabajar la semana da unos 6 puntos de nivel máximo (90 contra 84). No hacer nada también da títulos.
- B6. No hay declive: a los 37-40 aún se es capitán o titular en más de dos de cada tres temporadas.
- B7. DT de un grande: directiva y afición al 100, fama al 100, el saldo del City de 110 a 1.351 M y 7 ligas de 10.
- B8. Ofertas de selección: una por verano, muy a menudo República Dominicana o Rumanía.
- B9. Partido: 5 goles de media entre iguales, 79 % de tiros a puerta y 0,8 córners. Casi no hay córners ni tiros fuera.

## C. Desarrollo web

- C1. No se ve el número de versión: con un fallo no se sabe qué versión tiene quien lo cuenta.
- C2. Ningún aviso de error global: si algo revienta, la pantalla se queda quieta y no hay informe para copiar.
- C3. Salir a mitad de partido lo pierde. En el celular basta con que Android cierre la app.
- C4. Dos pestañas abiertas guardan una encima de la otra sin avisar.
- C5. El navegador puede borrar las partidas si le falta espacio: no se pide almacenamiento permanente ni se recuerda hacer copia.
- C6. La web no funciona sin conexión ni se instala. Cada versión nueva son 0,7 MB.
- C7. Cada partido simulado guarda dos veces 1,5 MB: unos 80 ms en este PC; en el A15 será más (sin medir).
- C8. Detalles de pantalla: «Peinado» se pisa con su botón en el celular; el campo de práctica conserva el estilo viejo; se puede empezar sin nombre. (Lo de «2 en el mismo teclado» era un error mío: en un celular de verdad sale «2 en este celular».)
- C9. Los 370 tests no vigilan una carrera entera. Estos robots, reducidos, deberían ser un test.
- C10. Nombres y escudos reales en un enlace sin contraseña: oculto no es privado.

Comprobado y bien: los cinco espacios de guardado caben (se comprimen), un nombre con código no se ejecuta, no hubo errores de consola y los botones del DT en celular tienen buen tamaño.

## D. Qué añadir

- D1. Declive vivido: pierdes el puesto, charla con el DT, rol de mentor, rebaja o irte.
- D2. Rivales de verdad por el Balón de Oro, con carrera mes a mes.
- D3. Mercado del mundo: fichajes ajenos que salen en noticias y te cambian de compañeros y rivales.
- D4. Dinero con sentido: comprar parte de un club, fundación en tu barrio, academia, malas inversiones.
- D5. Inicio de partido según lo que pasa: derbi, racha, regreso de lesión, excompañero enfrente.
- D6. DT con presión: presidente con nombre, mínimo exigido según la historia del club, crisis, estrella que pide irse.

## Orden propuesto

1. **Tanda 1, arreglos:** A1, A2, A3, A4, A5, A9, A10, C1, C2, C8, C9. **HECHA en la v29**, ver [11-TANDA-V29.md](11-TANDA-V29.md).
2. **Tanda 2, impacto:** B1-B8, A7, A8, D1, D2, D5, D6.
3. **Tanda 3, mundo y web:** A6/D3, D4, A11, A12, B9, C3-C7.
