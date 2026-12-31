import { parentPort, workerData } from 'node:worker_threads';
import { season } from './league.ts';

const { games, delta, first } = workerData as { games: number; delta: number; first: number };
parentPort!.postMessage(season(games, delta, 'equilibrio', first));
