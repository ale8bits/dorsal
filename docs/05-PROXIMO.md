# Próxima tanda (30-12-2026)

La tanda anterior (gala, defensas, regate y el toque largo al deslizar) está hecha, igual que lo que se pidió después: menús y juego en horizontal, muñecos, periódico, lesiones y promesas, y dos celulares.

## Pendiente

1. **Confirmar que el juego calienta menos en el A15** (mejora de la v16, incluida en la v18). Falta instalar la v18 y jugar un rato. El calor no se pudo medir desde la PC.
2. **Probar «Dos celulares» con dos teléfonos de verdad.** Los dos necesitan esta misma versión. Aquí se probó con dos copias del juego en la PC y una red simulada con retraso, y la conexión de Android (`Link.java`) aparte, en la máquina virtual de la PC. Mirar sobre todo si se encuentran solos en el wifi y si va fluido.
3. **Seis clubes sin jugadores reales** en Wikipedia en inglés: O'Higgins, General Caballero, 2 de Mayo, Jarabacoa, San Cristóbal y Atlético Vega Real. Otros seis los tienen a medias: Internacional, Colo-Colo, Unión Española, Audax Italiano, Cobresal y Everton de Viña.

4. **Nombre:** desde el 30-12-2026 el juego se llama Dorsal. Por dentro siguen `fc.ballszn.app`, la firma y las claves de guardado `ballszn_fc_…`: cambiarlas haría perder la partida.

5. **Modo Mánager:** las cuatro fases están hechas (v24). Falta la opinión de jugarlo unas temporadas: sobre todo si el dinero, los precios y la frecuencia de imprevistos se sienten bien (`config/trade.ts`, `config/press.ts`). Los datos de `data/situation.ts` son del 31-12-2026.

6. **Escenas (v25):** falta la opinión de jugarlas: si son muchas, si alguna se repite demasiado y si el Despacho nuevo se entiende. La frecuencia de las charlas tras simular está en `config/scenes.ts` (`REMARK_EVERY`).

7. **v26:** oír al comentarista en un celular de verdad (depende de la voz en español que tenga instalada) y la opinión de los precios y la negociación. Siguen sin jugadores reales: Jarabacoa, San Cristóbal, Atlético Vega Real, Anzoátegui, O'Higgins y Recoleta.

8. **v27:** falta la opinión de jugarla: si los compañeros controlan y pasan mejor, si la cámara se aleja bien con los dedos en los botones y si gastar se siente. Las selecciones del mánager llevan una lista fija de 20 jugadores reales: todavía no se puede convocar a otros.

## Cómo funciona «Dos celulares»

- Uno crea la partida y el otro la busca; si no aparece, se escribe la dirección. Mismo wifi, o uno conectado a la zona wifi del otro.
- Por la red solo viajan los botones, con 5 pasos de margen. Cada teléfono calcula el mismo partido y comparan una huella cada 120 pasos; si no coincide, el que creó la partida manda el estado completo (`main/lockstep.ts`, `main/net.ts`).
- Si uno pausa o se atrasa, el otro espera. Si se corta, los dos vuelven a la sala con un aviso.
