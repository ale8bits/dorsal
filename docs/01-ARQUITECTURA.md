# Arquitectura

**TypeScript sin dependencias en ejecución.** Node 26 ya ejecuta los `.ts`, así que motor y tests no necesitan compilarse. esbuild empaqueta todo en un solo HTML que se abre con doble clic. El tipado compensa: son seis capas compartiendo el mismo estado durante ocho hitos.

## Carpetas

| Carpeta | Responsabilidad | Puede importar |
|---|---|---|
| `src/types/` | Forma de los datos. Cero lógica | nada |
| `src/config/` | `BALANCE_CONFIG`: todos los números ajustables | types |
| `src/engine/core/` | Azar con semilla, calendario, matemáticas | types, config |
| `src/engine/career/` | Evolución, valor, cláusulas, contratos, lesiones, sucesos, temporada, retiro | types, config |
| `src/engine/match/` | Balón, jugadores, IA, porteros, reglas | types, config |
| `src/persistence/` | Leer, migrar y serializar partidas (texto ↔ estado) | types, config, engine |
| `src/data/` | Clubes, competiciones, nombres, textos de eventos | types, config |
| `src/app/` | Coordina: recibe órdenes, llama al motor, guarda y publica vistas listas para pintar | todo menos ui, render y platform |
| `src/platform/` | Navegador: `localStorage`, reloj, teclado, mando, archivos | types, config |
| `src/render/` | Dibuja `MatchState` en canvas | types, config |
| `src/ui/` | Menús y HUD en DOM | types, app |
| `src/main/` | Único sitio que conecta todas las capas | todas |
| `reference/` | Prototipo v5 intacto | — |

[tests/architecture.test.ts](../tests/architecture.test.ts) hace cumplir la tabla: falla si el motor menciona `document`, `window`, `localStorage`, `Date` o `Math.random`, si una capa importa otra no permitida, o si un archivo de `src` pasa de 400 líneas.

## Flujo

```
teclado / mando / clic ──► app ──► engine (estado, orden) → estado nuevo
                            │
                            ├──► persistence → platform (guardar)
                            └──► vista preparada ──► ui / render
```

La UI no calcula nada: si un botón debe estar apagado, `app` le da `{ activo: false, motivo }`. Así la regla vive en un sitio y se prueba sin navegador.

## Decisiones

1. **Partido a paso fijo.** 120 pasos por segundo de simulación. `platform` acumula tiempo real y pide pasos enteros. La velocidad ya no depende de los FPS, como pasaba en v5.
2. **Metros y segundos**, con origen en el centro del campo. Cambiar el tamaño del canvas no afecta a la física.
3. **La entrada es un dato.** El motor solo recibe `MatchInput`. Guardar semilla + entradas basta para una repetición.
4. **Azar por flujos.** Carrera, partido, mercado, médico y drama sortean por separado: mirar ofertas no cambia el próximo partido. En v5, semillas distintas podían repetir la misma secuencia (2026 en el paso 1 = 9945 en el paso 0).
5. **OVR y edad se calculan, no se guardan.** Salen de atributos y fecha, así que no pueden contradecirse.
6. **Dinero en euros enteros.** v5 usaba miles.
7. **Estado = JSON puro.** `MatchState` apunta al dueño del balón por id. Se puede guardar a mitad de partido y mover el motor a un worker.
8. **Migraciones encadenadas.** v5 → v6; la siguiente versión añade un paso. Si un save no se entiende se rechaza con motivo; v5 arrancaba una partida nueva y el siguiente guardado borraba la anterior. `app` guarda copia del original antes de sobrescribir.
9. **Marcas en paquetes de identidad.** Nombre, escudo y equipación viven en `ClubIdentity`. Cambiar de clubes reales a ficticios será cambiar un archivo de `data`, sin tocar reglas ni partidas.
10. **Límites del campo configurables.** `muros` (el balón rebota) para barrio y callejero; `lineas` (sale y hay saque) para partidos oficiales.

## Datos principales

| Tipo | Archivo | Clave |
|---|---|---|
| `Player` | [player.ts](../src/types/player.ts) | 11 atributos en tres grupos (físico, técnico, oficio) que envejecen a ritmo distinto |
| `Club` | [club.ts](../src/types/club.ts) | Identidad separada de estado deportivo y económico |
| `MatchState` | [match.ts](../src/types/match.ts) | Autosuficiente, con semilla y tick propios |
| `Contract` | [contract.ts](../src/types/contract.ts) | Club dueño ≠ club donde juegas, para cesiones |
| `Injury` | [injury.ts](../src/types/injury.ts) | Recuerda si volviste antes del alta |
| `RetirementSummary` | [retirement.ts](../src/types/retirement.ts) | Desglose por club, totales y legado |
| `CareerState` | [save.ts](../src/types/save.ts) | Raíz del guardado, `schemaVersion: 6` |

## Problemas de v5 que el diseño evita

- Entrenar (−22 energía, a veces +1 OVR) y descansar (+30) no avanzaban la jornada: OVR 99 en minutos. Ahora hay `energy.actionsPerWeek`.
- Bajar la cláusula daba 15k siempre, incluso en el mínimo: dinero infinito. Ahora se negocia una vez por temporada y cambia el sueldo, no la caja.
- Jugar en vivo solo sumaba partido a dos clubes; la tabla quedaba descompensada.
- El bonus de patrocinio subía con cada fichaje y nunca bajaba.
