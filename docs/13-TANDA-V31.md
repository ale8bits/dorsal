# Tanda v31

- [x] La repetición del gol se salta con el botón, tocando la pantalla o con cualquier tecla, también de entrenador (`main/replay.ts`).
- [x] Compras, ventas y cesiones: con el mercado cerrado se firman, pero nadie se mueve hasta el de invierno o el final del curso (`manager/papers.ts`). Los libres llegan cuando sea.
- [x] Entre los dos tiempos, un resumen con goles, tarjetas, los mejores y los datos (`main/half.ts`, `app/half.ts`).
- [x] Charla del descanso de entrenador, con ocho maneras de hablar; puede salir bien o mal (`match/teamtalk.ts`, `config/teamtalk.ts`). De jugador, lo que dices también puede caer mal.
- [x] Cambios y pizarra en el descanso.
- [x] Pizarra, plantilla y menú en pleno partido: dos columnas que caben en la pantalla (`ui/dt-board.ts`, `ui/dt-squad.ts`, `ui/board.css`).
- [x] Prensa: 23 formas de acabar un partido según marcador y minutos, con diez preguntas cada una, más las de quien marca y quien defiende (`career/matchstory.ts`, `data/match-questions*.ts`).
- [x] Faltas: la tarjeta se cuenta cuando el árbitro la enseña; a veces solo avisa (`app/films.ts`).
