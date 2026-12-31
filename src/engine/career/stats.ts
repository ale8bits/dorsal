import type { StatLine } from '../../types/index.ts';
import { addDeeds } from './roles.ts';
import { emptyStats } from './world.ts';

export function sumStats(lines: readonly StatLine[]): StatLine {
  const total = emptyStats();
  let ratings = 0;
  for (const l of lines) {
    for (const key of ['appearances', 'minutes', 'goals', 'assists', 'cleanSheets', 'yellowCards', 'redCards'] as const) total[key] += l[key];
    addDeeds(total, l.deeds);
    ratings += (l.averageRating ?? 0) * l.appearances;
  }
  total.averageRating = total.appearances > 0 ? ratings / total.appearances : null;
  return total;
}
