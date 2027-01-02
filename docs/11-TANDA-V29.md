# Tanda v29: arreglos de la auditoría (1-1-2027)

| | Qué cambió | Dónde |
|---|---|---|
| A1 | El sueldo del jugador se calcula como en su plenitud, con rebaja suave de veterano; el valor de traspaso sigue cayendo. Solo en contratos nuevos. El sueldo de la plantilla del DT no cambia | `career/market.ts` `payValue` |
| A2 | La directiva juzga con el nivel que tenía el club al llegar, aunque la plantilla caiga; quedar entre los dos últimos sin que fuera lo pedido resta confianza y fama | `manager/core.ts` `standing` |
| A3 | Si falla el objetivo de la liga, los otros objetivos no dan fama | `manager/season.ts` |
| A4 | Cada seleccionado es el mismo que en su club; los retirados ceden el sitio al mejor de su país. En partidas viejas se nota desde el próximo verano | `career/nations.ts` |
| A5 | Nombres por país (49 países): el 85 % de la cantera es de casa y nunca se mezclan nombre y apellido de dos sitios. Nadie nuevo repite nombre | `config/localnames.ts`, `career/locals.ts` |
| A9 | Techo de 700 millones de seguidores, y cuesta más cuanto más cerca | `career/social.ts` |
| A10 | Los resultados de las decisiones ya no enseñan huecos `{…}` | `career/drama.ts` |
| C1 | Versión en la portada, en Ajustes y en la app | `config/version.ts` |
| C2 | Si algo se rompe sale «Algo falló», con copiar, seguir o reabrir | `main/crash.ts` |
| C8 | Peinado, campo de práctica con el estilo nuevo, y nombre de tu país si no escribes ninguno | `ui/` |
| C9 | Carreras enteras automáticas en cada batería de pruebas | `tests/careers.test.ts`, `tests/careers-dt.test.ts`, `tests/sanity.test.ts` |

Antes de cada entrega: subir `VERSION` en `src/config/version.ts`.

## Después de la tanda
- El orden de los rivales de cada liga se baraja por temporada y por carrera: antes todos seguían la misma rueda y la segunda vuelta calcaba la primera (`career/calendar.ts`, `tests/calendar.test.ts`). El orden de las fechas (liga, copa, Europa) no cambia.
