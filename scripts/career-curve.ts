/** Imprime la curva de carrera de cada arquetipo para calibrar BALANCE_CONFIG. Uso: npm run curve [semilla] */
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { ageOneSeason } from '../src/engine/career/aging.ts';
import { marketValue, releaseClause } from '../src/engine/career/market.ts';
import { attributesForOverall, overall } from '../src/engine/career/rating.ts';
import { stageFor } from '../src/engine/core/calendar.ts';
import { streamRng } from '../src/engine/core/rng.ts';
import type { Archetype } from '../src/types/index.ts';

const seed = Number(process.argv[2] ?? 2026);
const potential = 91;
for (const archetype of Object.keys(BALANCE_CONFIG.rating.weights) as Archetype[]) {
  let attributes = attributesForOverall(archetype, 54);
  const rows = [];
  for (let age = 15; age <= 40; age++) {
    const ovr = overall(attributes, archetype);
    const value = marketValue({ ovr, potential, age, contractYearsLeft: 3, form: 0 });
    rows.push({
      edad: age, etapa: stageFor(age, false), ovr,
      ritmo: Math.round(attributes.pace), pase: Math.round(attributes.passing), faltas: Math.round(attributes.setPieces),
      'valor M€': +(value / 1e6).toFixed(2), 'cláusula M€': +(releaseClause(value, 'estandar') / 1e6).toFixed(2),
    });
    attributes = ageOneSeason({ attributes, archetype, potential, age, minutesShare: 0.75, physicalCare: 60 }, streamRng(seed, 'career', age));
  }
  console.log(`\n${archetype} · potencial ${potential} · semilla ${seed}`);
  console.table(rows);
}
