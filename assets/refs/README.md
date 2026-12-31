# Referencias visuales

Las capturas públicas **se vieron** el 29-12-2026 en la web y las tiendas, pero no se guardan aquí: son de Savassi Limited. Sirven para auditar el estilo, no para copiarlo dentro del juego. `.gitignore` excluye las imágenes de esta carpeta.

## Matriz visual

| Pantalla | Disposición observada | Traslado a fútbol |
|---|---|---|
| Partido | Cámara baja tras la acción; marcador compacto arriba a la izquierda (escudo, siglas, puntos, reloj); palanca a la izquierda; botones redondos a la derecha con color por acción; medidor junto al jugador | Cámara lateral elevada; mismo marcador; medidor de potencia bajo el jugador; en escritorio, teclas en vez de botones |
| Resumen tras partido | Dos columnas. Izquierda: marcador, letra de nota y OVR con barra de XP. Derecha: estadísticas con tu fila resaltada, "NEXT" y dos botones | Igual, con nota 0–10 y letra del vestuario |
| Día de firma | Tarjeta única con cabecera del color del club y cuatro barras segmentadas de color distinto; puntos de página debajo | Oferta de club: nivel, minutos, proyección, salario y cláusula |
| Previa (Front Office) | Dos tarjetas enfrentadas, la rival con el color del club; posición, nombre, OVR y minutos; debajo, qué se juega y lesiones | Onces, formación, qué se juega, bajas y sanciones |
| Traspasos | Filas con DAS → RECIBES, frase de la asistente y etiqueta de valoración; un botón verde a lo ancho | Ofertas y cesiones |
| Ojeadores (draft) | Tres tarjetas con retrato y dos etiquetas: cuándo rinde y cuán seguro es el informe | Informes de cantera |
| Club | Tres columnas: identidad, lista, acciones | Vestuario |
| Crear jugador | Personaje grande a la izquierda; panel con pestañas a la derecha; muestras de color y flechas | Igual, con botas y equipación |
| Gran momento | Escena cinematográfica: foco, nombre gigante, colores del club | Presentación de fichaje, debut, Balón de Oro, retiro |

### Jerarquía
1. Una acción principal por pantalla: verde y la más grande.
2. Un número protagonista (nota, OVR o marcador).
3. Etiquetas pequeñas en mayúsculas y gris; el valor, en blanco.
4. Siempre una línea que dice qué viene después.

### Estilo
Personajes de píxel con cabeza grande, contorno oscuro y sombra en el suelo; fondo con volumen y luz de pabellón; tipografía de píxel en mayúsculas; paneles casi negros con esquinas escalonadas; botones con canto inferior más oscuro.

### Color
Medido sobre capturas comprimidas: valores aproximados.

| Uso | Color |
|---|---|
| Fondo web | `#0b0813` |
| Panel / tarjeta | `#24212c` / `#302c3a` |
| Barra vacía | `#3a3645` |
| Acción principal, victoria | `#2dbe59` |
| Acento, tu fila, acción secundaria | `#fe7c1e` |
| OVR, dinero | `#fec93b` |
| Proyección | `#b99cf8` |
| Crema de la web | `#f6efdf` |

**Para BallSZN FC:** conservar la claridad y la jerarquía, con paleta, logotipo y personajes propios. Contraste mínimo de 4,5:1 en texto, y nunca distinguir equipos solo por color.

## Capturas que debes colocar

PNG horizontales, sin recortar, con estos nombres exactos.

**Públicas** (abrir el enlace y guardar):

- [ ] `01-resumen-partido.png` — [resumen](https://ballszn.com/img/box-1434.webp)
- [ ] `02-previa-gm.png` — [previa](https://ballszn.com/img/home/fo-gameday-880.webp)
- [ ] `03-traspasos.png` — [traspasos](https://ballszn.com/img/home/fo-trade-913.webp)
- [ ] `04-ojeadores.png` — [draft](https://ballszn.com/img/home/fo-draft-936.webp)
- [ ] `05-oferta.png` — [día de firma](https://ballszn.com/img/home/stage-signing-400.webp)
- [ ] `06-club.png` — [club](https://ballszn.com/img/home/screen-club-1280.webp)
- [ ] `07-plaza.png` — [plaza](https://ballszn.com/img/home/card-plaza-1280.webp)
- [ ] `08-partido-hud.png` — segunda captura de [Google Play](https://play.google.com/store/apps/details?id=dev.savassi.hoopscareer)
- [ ] `09-crear-jugador.png` — cuarta captura de Google Play

**Solo desde tu móvil** (no hay versión pública; son las más útiles):

- [ ] `10-inicio-carrera.png` — pantalla principal de la carrera entre partidos
- [ ] `11-atributos.png` — reparto de puntos
- [ ] `12-relaciones.png` — entrenador, compañeros, afición, pareja, patrocinadores
- [ ] `13-feed.png` — feed social
- [ ] `14-contrato.png` — negociación u oferta profesional
- [ ] `15-tienda-casa.png` — tienda, casa o mejora de cancha
- [ ] `16-entrenamiento.png` — un ejercicio
- [ ] `17-pausa.png` — menú de pausa durante un partido
- [ ] `18-defensa-hud.png` — botones cuando defiendes
- [ ] `19-dialogo.png` — una escena con decisión

Las que más ayudan antes del Hito 3 son 08, 17 y 18; antes del 4, 10, 11 y 12.
