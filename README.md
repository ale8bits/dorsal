# Dorsal

## Descargar

- **Celular Android:** `Dorsal.apk`, en la sección *Releases* de esta página.
- **PC:** `Dorsal-PC.html`, en el mismo sitio. Se abre con doble clic.

Carrera de futbolista de los 15 años al retiro, con partidos 2D. Adaptación futbolera de *BallSZN: Basketball Career*. Uso personal, no se distribuye.

## Jugar

Doble clic en [jugable/index.html](jugable/index.html). No hace falta instalar nada ni tener internet. La partida se guarda sola en el navegador; en Ajustes se puede exportar.

| Tecla | Acción |
|---|---|
| WASD o flechas · Espacio (o Mayús) | Moverse · correr |
| K | Pase; sin balón, entrada o pedirlo |
| L (mantener) | Tiro; con el balón suelto, carga y remata al llegar (de cabeza si viene alto); si lo tiene el rival, barrida |
| I · J · O · H+L | Filtrado · elevado o centro · proteger · tiro con efecto |
| U · Espacio+U | Regate · toque largo para irse en velocidad |
| Q | Cambiar de jugador, cuando llevas al equipo |
| 1–5 · Esc | Mentalidad · pausa |

La mano izquierda mueve y corre (con el pulgar); la derecha descansa en J, K y L. En Ajustes → Controles se cambia a flechas + ASD o a las teclas de antes, con un dibujo del teclado.

En las faltas: W o S eligen palo y L, mantenida, carga el tiro. En los penaltis, igual, y además J la pica y K la coloca rasa. De portero, W o S eligen el lado y te lanzas al golpeo. Mientras se saca, el rival no se mueve.

**En el celular:** doble clic en `Jugar en el celular.cmd` y abre en el teléfono la dirección que sale, con los dos en el mismo wifi. Hace falta Node en la PC. El pulgar izquierdo mueve desde donde lo apoyes y, pasado el borde, corre. Cada aparato guarda su propia partida; para pasarla, exporta e importa desde Ajustes.

Botones, como en DLS: **B** pasa (cuanto más lo aprietas, más lejos; a tope, al hueco) y sin balón presiona; **A** tira y sin balón barre; **C** levanta el balón y sin balón cambia de jugador. Con el pulgar derecho fuera de los botones, deslizar regatea y dejar el dedo cubre.

**Como app de Android:** pasa `jugable/Dorsal.apk` al teléfono y ábrelo. Funciona sin internet y guarda la partida dentro. `npm run apk` la vuelve a crear con el SDK de Android de esta PC. No borres `android/firma.keystore`: sin esa firma, el teléfono no deja actualizar encima.

**Partido rápido**, en la portada, es para uno o para dos en el mismo teclado. Los controles de cada uno salen en esa pantalla.

**Dos celulares:** en la app, Partido rápido → Dos celulares por wifi. Uno crea la partida y el otro la busca, los dos en el mismo wifi y con la misma versión.

Ahí llevas a todo el equipo: sin balón cambias de jugador con **Q** (**U** el segundo jugador, **LB** en el mando, **C** en el celular). En la carrera de jugador solo llevas al tuyo; en el Modo Mánager, a todos.

**Comentarista**: narra paradas, tiros libres, tarjetas, goles y a los jugadores importantes. Usa las voces en español del aparato; en una PC con Windows, abre el juego con **Microsoft Edge**, que trae las mejores. Se cambia o se apaga en **Ajustes**.

**Modo Mánager**: al empezar una carrera eliges si juegas o diriges. Llevas la pizarra, el vestuario, los fichajes, la cantera, las cuentas, la prensa y la relación con la directiva y la afición de un club que parte de su situación real a 31-12-2026. Cada partido lo puedes jugar, dirigir desde la banda o simular.

**Escenas**: en las dos carreras, lo importante se vive con diálogo: tu llegada, la rueda de prensa, el vestuario, los fichajes, las lesiones, los títulos o el despido. Se saltan con un botón, y en Ajustes eliges verlas todas, solo las importantes o ninguna.

## Desarrollo

```powershell
npm install
npm run check
npm run build
npm run e2e
```

`check` comprueba tipos y pasa los tests, `build` genera `jugable/index.html` y `e2e` lo recorre en un navegador sin ventana. `npm run rosters` vuelve a bajar las plantillas de Wikipedia; tarda varios minutos porque respeta su límite de peticiones. Con `node scripts/fetch-rosters.ts nuevos` solo baja los equipos que falten.

| Documento | Contenido |
|---|---|
| [docs/00-INVESTIGACION.md](docs/00-INVESTIGACION.md) | Qué hace el juego original, con fuentes |
| [docs/01-ARQUITECTURA.md](docs/01-ARQUITECTURA.md) | Carpetas, capas y reglas |
| [docs/02-MAPEO.md](docs/02-MAPEO.md) | Mecánica original → fútbol |
| [docs/03-PLAN-DE-PRUEBAS.md](docs/03-PLAN-DE-PRUEBAS.md) | Qué se prueba |
| [docs/04-HITOS.md](docs/04-HITOS.md) | Estado y decisiones |

`reference/ballszn-fc-v5.html` es el prototipo original, sin cambios. Lo usan los tests de migración.
